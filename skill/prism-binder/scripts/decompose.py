#!/usr/bin/env python3
"""
PrismBinder Universal Multi-Provider Decomposer (MIT License)
-------------------------------------------------------------
Model-agnostic CLI that turns ANY single flat artwork (trading cards, sports cards,
brand VIP passes, posters, photography) into PrismBinder 2.5D/3D WebGL layers using
whichever backend the user has available — ZERO vendor lock-in:

  --provider auto    Auto-detects available key (gemini -> openai -> custom -> local)
  --provider local   100% Free Offline Pure-ONNX (BiRefNet + Depth-V2 + LaMa-ONNX)
  --provider gemini  Google Nano Banana 3 (native multi-layer RGBA + complex inpaint)
  --provider openai  OpenAI gpt-image-1 (native transparent PNG + semantic editing)
  --provider custom  Any OpenAI-compatible /images/edits endpoint (FLUX, Qwen, proxies)

Examples:
  # 100% Free Local Offline (zero API key!)
  python3 skill/prism-binder/scripts/decompose.py --provider local \\
    --source photo.png --slug my-card --name-zh "我的藏品" --name-en "My Piece" --register

  # OpenAI gpt-image-1 (uses OPENAI_API_KEY)
  python3 skill/prism-binder/scripts/decompose.py --provider openai \\
    --source card.png --slug my-card --name-zh "我的藏品" --name-en "My Piece" --register

  # Gemini Nano Banana 3 (uses GEMINI_API_KEY)
  python3 skill/prism-binder/scripts/decompose.py --provider gemini \\
    --source card.png --slug my-card --name-zh "我的藏品" --name-en "My Piece" --register
"""

from __future__ import annotations

import argparse
import base64
import json
import mimetypes
import os
import pathlib
import shutil
import subprocess
import sys
import urllib.error
import urllib.request
import uuid

SCRIPT_DIR = pathlib.Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[2]

ALL_FINISHES = [
    "cosmos", "sketch_uv", "starburst", "sar", "masterball", "crystal", "cracked_ice", "manga",
    "liquid_chrome", "brushed_titanium", "prizm_silver", "superfractor", "gold", "wave_shimmer",
    "dragon_scale", "contour", "mother_of_pearl", "aurora_silk", "stained_glass", "cyber_scan",
    "velvet_letterpress", "oil_impasto", "prism_caustics", "studio",
]

LAYER_PROMPTS = {
    "bg": (
        "Edit this artwork to produce Layer 0 (Clean Background Plate) on the exact same canvas alignment and aspect ratio. "
        "Completely remove the central foreground subject/character and any floating typography/icons, and seamlessly inpaint "
        "the occluded background scenery, lighting, and texture across the full canvas with zero ghosts or holes."
    ),
    "character": (
        "Edit this artwork to produce Layer 1 (Isolated Foreground Hero) on a pure transparent RGBA background at the exact "
        "same scale, position, and coordinate space. Keep ONLY the main foreground subject/character cleanly isolated with "
        "crisp natural edges; remove background scenery and overlapping card text, naturally completing any occluded edge details."
    ),
    "ui": (
        "Edit this artwork to produce Layer 2 (Frame & Typography UI Overlay) on a pure transparent RGBA background at the "
        "exact same coordinate alignment. Keep ONLY the outer border frame, title typography, icons, badges, and text overlays "
        "crisp and legible, leaving the inner art window and subject region completely transparent."
    ),
}


def detect_provider(requested: str) -> str:
    if requested != "auto":
        return requested
    if os.environ.get("GEMINI_API_KEY") or (pathlib.Path.home() / ".config/gemini-nano-banana/.env").exists():
        return "gemini"
    if os.environ.get("OPENAI_API_KEY"):
        return "openai"
    if os.environ.get("PRISM_IMAGE_API_KEY") and os.environ.get("PRISM_IMAGE_API_BASE"):
        return "custom"
    return "local"


def build_multipart(fields: dict[str, str], files: list[tuple[str, str, bytes, str]]) -> tuple[bytes, str]:
    boundary = f"----PrismBinder{uuid.uuid4().hex}"
    chunks: list[bytes] = []
    for k, v in fields.items():
        chunks.append(f"--{boundary}\r\n".encode())
        chunks.append(f'Content-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    for field_name, filename, data, ctype in files:
        chunks.append(f"--{boundary}\r\n".encode())
        chunks.append(
            f'Content-Disposition: form-data; name="{field_name}"; filename="{filename}"\r\n'
            f"Content-Type: {ctype}\r\n\r\n".encode()
        )
        chunks.append(data)
        chunks.append(b"\r\n")
    chunks.append(f"--{boundary}--\r\n".encode())
    return b"".join(chunks), f"multipart/form-data; boundary={boundary}"


def call_openai_compat_edit(
    api_base: str,
    api_key: str,
    model: str,
    source_path: pathlib.Path,
    prompt: str,
    transparent: bool,
    size: str = "1024x1536",
) -> bytes:
    url = api_base.rstrip("/") + "/images/edits"
    mime, _ = mimetypes.guess_type(str(source_path))
    fields = {
        "model": model,
        "prompt": prompt,
        "size": size,
        "output_format": "png",
    }
    if transparent:
        fields["background"] = "transparent"

    body, content_type = build_multipart(
        fields=fields,
        files=[("image", source_path.name, source_path.read_bytes(), mime or "image/png")],
    )
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": content_type,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=180) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="replace")[:600]
        raise RuntimeError(f"Image Edit API HTTP {e.code} from {url}: {detail}") from e

    item = (payload.get("data") or [{}])[0]
    if item.get("b64_json"):
        return base64.b64decode(item["b64_json"])
    if item.get("url"):
        with urllib.request.urlopen(item["url"], timeout=60) as r:
            return r.read()
    raise RuntimeError(f"Unexpected API response (missing b64_json/url): {str(payload)[:300]}")


def run_pack(args: argparse.Namespace, bg: pathlib.Path, char: pathlib.Path, ui: pathlib.Path, mid_bg: pathlib.Path | None = None) -> int:
    cmd = [
        sys.executable,
        str(SCRIPT_DIR / "pack_card.py"),
        "--slug", args.slug,
        "--name-zh", args.name_zh,
        "--name-en", args.name_en,
        "--bg", str(bg),
        "--character", str(char),
        "--ui", str(ui),
        "--finish", args.finish,
        "--rarity", args.rarity,
    ]
    if args.register:
        cmd.append("--register")
    rc = subprocess.call(cmd)
    if rc == 0 and mid_bg and mid_bg.exists():
        dst = REPO_ROOT / "assets" / "cards" / args.slug / "mid_bg.webp"
        if dst.parent.exists() and mid_bg.resolve() != dst.resolve():
            shutil.copy2(mid_bg, dst)
    return rc


def main() -> int:
    ap = argparse.ArgumentParser(description="PrismBinder Universal Multi-Provider Layer Decomposer (Local ONNX / Gemini / OpenAI / Custom)")
    ap.add_argument("--provider", choices=("auto", "local", "gemini", "openai", "custom"), default="auto")
    ap.add_argument("--source", required=True, type=pathlib.Path, help="Path to flat input image")
    ap.add_argument("--slug", required=True, help="Output asset slug (e.g. local-my-card)")
    ap.add_argument("--name-zh", default="我的空间藏品")
    ap.add_argument("--name-en", default="My Spatial Collectible")
    ap.add_argument("--finish", default="cosmos", choices=ALL_FINISHES)
    ap.add_argument("--rarity", default="SP")
    ap.add_argument("--local-mode", choices=("auto", "matte", "depth"), default="auto", help="Mode for --provider local")
    ap.add_argument("--api-base", default=os.environ.get("PRISM_IMAGE_API_BASE", "https://api.openai.com/v1"))
    ap.add_argument("--model", default=os.environ.get("PRISM_IMAGE_MODEL", "gpt-image-1"))
    ap.add_argument("--size", default="1024x1536", help="Output size for OpenAI/custom edits (or 2K for Gemini)")
    ap.add_argument("--register", action="store_true", help="Register packed asset into git-ignored assets/local-cards.json")
    args = ap.parse_args()

    if not args.source.exists():
        print(f"Error: source image not found: {args.source}", file=sys.stderr)
        return 1

    provider = detect_provider(args.provider)
    print(f"[PrismBinder] Provider={provider} | Source={args.source.name} | Slug={args.slug}", flush=True)

    if provider == "local":
        uv_bin = shutil.which("uv")
        out_dir = REPO_ROOT / "assets" / "cards" / args.slug
        local_script = SCRIPT_DIR / "local_decompose.py"
        if uv_bin:
            cmd = [uv_bin, "run", str(local_script), "--source", str(args.source), "--out-dir", str(out_dir), "--mode", args.local_mode]
        else:
            cmd = [sys.executable, str(local_script), "--source", str(args.source), "--out-dir", str(out_dir), "--mode", args.local_mode]
        rc = subprocess.call(cmd)
        if rc != 0:
            return rc
        if args.register:
            return run_pack(args, out_dir / "bg.webp", out_dir / "character.webp", out_dir / "ui.webp", out_dir / "mid_bg.webp")
        return 0

    if provider == "gemini":
        cmd = [
            sys.executable,
            str(SCRIPT_DIR / "nb3_decompose.py"),
            "--source", str(args.source),
            "--slug", args.slug,
            "--name-zh", args.name_zh,
            "--name-en", args.name_en,
            "--finish", args.finish,
            "--rarity", args.rarity,
            "--size", args.size if args.size in ("1K", "2K", "4K") else "2K",
        ]
        if args.register:
            cmd.append("--register")
        return subprocess.call(cmd)

    # OpenAI (`gpt-image-1`) or Custom OpenAI-compatible image edit API
    api_key = (
        os.environ.get("OPENAI_API_KEY", "").strip()
        if provider == "openai"
        else os.environ.get("PRISM_IMAGE_API_KEY", os.environ.get("OPENAI_API_KEY", "")).strip()
    )
    api_base = "https://api.openai.com/v1" if provider == "openai" else args.api_base
    if not api_key:
        env_hint = "OPENAI_API_KEY" if provider == "openai" else "PRISM_IMAGE_API_KEY"
        print(
            f"Error: {env_hint} is not set.\n"
            f"Tip: Set {env_hint} or run with `--provider local` for 100% free zero-API offline decomposition!",
            file=sys.stderr,
        )
        return 1

    raw_dir = REPO_ROOT / "raw_imports" / args.slug
    raw_dir.mkdir(parents=True, exist_ok=True)
    paths: dict[str, pathlib.Path] = {}
    for layer_key, transparent in (("bg", False), ("character", True), ("ui", True)):
        print(f"  [{provider}:{args.model}] Generating layer '{layer_key}' (transparent={transparent})...", flush=True)
        png_bytes = call_openai_compat_edit(
            api_base=api_base,
            api_key=api_key,
            model=args.model,
            source_path=args.source,
            prompt=LAYER_PROMPTS[layer_key],
            transparent=transparent,
            size=args.size,
        )
        p = raw_dir / f"layer_{layer_key}.png"
        p.write_bytes(png_bytes)
        paths[layer_key] = p
        print(f"  Saved {p} ({len(png_bytes) / 1024:.1f} KB)", flush=True)

    return run_pack(args, paths["bg"], paths["character"], paths["ui"])


if __name__ == "__main__":
    raise SystemExit(main())
