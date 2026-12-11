#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = [
#   "pillow>=10.0.0",
#   "numpy>=1.26.0",
#   "opencv-python-headless>=4.9.0",
#   "onnxruntime>=1.18.0",
#   "rembg>=2.0.60",
# ]
# ///
"""
PrismBinder Option A: 100% Local, Zero-API Natural Layer Decomposition
----------------------------------------------------------------------
Pure-ONNX offline pipeline (zero PyTorch, zero API keys, zero cloud cost):

  1. Transparent/dark rounded-corner bleed pre-clean (prevents sticker mis-detection)
  2. High-resolution soft-alpha subject matting via BiRefNet-general (ONNX)
     + tiny stray fragment removal + iterative foreground edge color decontamination
  3. Automatic Depth-Anything-V2-Small (ONNX) 3-plane depth slicing fallback when
     a complex full-art scene has no single isolated foreground subject
     (coverage > 68% or < 4%, or explicitly via `--mode depth`)
  4. Seamless neural background inpainting via LaMa-ONNX (preserves 100% native
     resolution on all unmasked pixels + smooth feathered patch blending)
  5. Automatic HDR contour glow map + direct PrismBinder WebP asset pack output

Usage:
  uv run skill/prism-binder/scripts/local_decompose.py \
    --source input.png \
    --out-dir assets/cards/local-demo
"""

from __future__ import annotations

import argparse
import pathlib
import time
import urllib.request
import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image

LAMA_URL = "https://huggingface.co/Carve/LaMa-ONNX/resolve/main/lama_fp32.onnx"
DEPTH_URL = "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model.onnx"
CACHE_DIR = pathlib.Path.home() / ".cache" / "prism-binder"


def ensure_cached_model(url: str, filename: str, min_bytes: int) -> pathlib.Path:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    model_path = CACHE_DIR / filename
    if model_path.exists() and model_path.stat().st_size >= min_bytes:
        return model_path
    tmp = model_path.with_suffix(".tmp")
    print(f"[Cache] Downloading {filename} once -> {model_path} ...", flush=True)
    urllib.request.urlretrieve(url, tmp)
    tmp.replace(model_path)
    print(f"[Cache] Cached {filename} ({model_path.stat().st_size / 1024 / 1024:.1f} MB) OK", flush=True)
    return model_path


def fill_transparent_corners(im: Image.Image) -> Image.Image:
    """If source PNG has transparent rounded corners, bleed edge RGB outward so matting models don't treat the whole card as a cutout."""
    if im.mode not in ("RGBA", "LA", "P"):
        return im.convert("RGB")
    rgba = np.asarray(im.convert("RGBA"))
    alpha = rgba[..., 3]
    if float((alpha < 240).mean()) < 0.001:
        return im.convert("RGB")
    rgb = rgba[..., :3].copy()
    hole = (alpha < 200).astype(np.uint8) * 255
    filled = cv2.inpaint(rgb, hole, 9, cv2.INPAINT_TELEA)
    return Image.fromarray(filled, "RGB")


def remove_stray_components(rgba: np.ndarray, min_area_ratio: float = 0.0045) -> np.ndarray:
    """Drop tiny disconnected border slivers/specks while keeping all real subject components."""
    h, w = rgba.shape[:2]
    total_px = h * w
    bin_m = (rgba[..., 3] > 28).astype(np.uint8)
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(bin_m, connectivity=8)
    if num_labels <= 2:
        return rgba
    out = rgba.copy()
    dropped = 0
    for lbl in range(1, num_labels):
        area = int(stats[lbl, cv2.CC_STAT_AREA])
        if area < total_px * min_area_ratio:
            out[labels == lbl, 3] = 0
            dropped += 1
    if dropped:
        print(f"  [Clean] Dropped {dropped} tiny stray border/dust fragment(s)", flush=True)
    return out


def run_lama_inpaint(src_rgb: np.ndarray, mask_u8: np.ndarray, sess: ort.InferenceSession) -> np.ndarray:
    h, w = src_rgb.shape[:2]
    in_info = sess.get_inputs()
    img_in_name = in_info[0].name
    msk_in_name = in_info[1].name
    shape = in_info[0].shape
    mh = int(shape[2]) if isinstance(shape[2], int) else 512
    mw = int(shape[3]) if isinstance(shape[3], int) else 512

    img_rs = cv2.resize(src_rgb, (mw, mh), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
    msk_rs = cv2.resize(mask_u8, (mw, mh), interpolation=cv2.INTER_NEAREST)
    msk_bin = (msk_rs > 127).astype(np.float32)

    img_t = np.transpose(img_rs, (2, 0, 1))[None, ...]
    msk_t = msk_bin[None, None, ...]

    out = sess.run(None, {img_in_name: img_t, msk_in_name: msk_t})[0]
    out_hwc = np.transpose(out[0], (1, 2, 0))
    if float(out_hwc.max()) <= 1.5:
        out_hwc = out_hwc * 255.0
    out_u8 = np.clip(out_hwc, 0, 255).astype(np.uint8)
    out_full = cv2.resize(out_u8, (w, h), interpolation=cv2.INTER_CUBIC)

    feather = cv2.GaussianBlur((mask_u8 > 127).astype(np.float32), (13, 13), 3.0)
    feather = np.maximum(feather, (mask_u8 > 200).astype(np.float32))
    comp = src_rgb.astype(np.float32) * (1.0 - feather[..., None]) + out_full.astype(np.float32) * feather[..., None]
    return np.clip(comp, 0, 255).astype(np.uint8)


def run_depth_map(src_rgb: np.ndarray) -> np.ndarray:
    """Compute crisp normalized depth map [0=far .. 1=near] via Depth-Anything-V2-Small ONNX."""
    h, w = src_rgb.shape[:2]
    dpath = ensure_cached_model(DEPTH_URL, "depth_anything_v2_small.onnx", 80_000_000)
    sess = ort.InferenceSession(str(dpath), providers=["CPUExecutionProvider"])
    in_name = sess.get_inputs()[0].name

    # Standard ImageNet normalization at 518x518 (ViT patch 14)
    inp = cv2.resize(src_rgb, (518, 518), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255.0
    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
    inp = (inp - mean) / std
    inp_t = np.transpose(inp, (2, 0, 1))[None, ...]

    raw = sess.run(None, {in_name: inp_t})[0]
    raw = np.squeeze(raw)
    d_full = cv2.resize(raw.astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    d_min, d_max = float(d_full.min()), float(d_full.max())
    return (d_full - d_min) / max(1e-6, d_max - d_min)


def defringe_rgba(rgba: np.ndarray, radius_iters: int = 10) -> np.ndarray:
    rgb = rgba[..., :3].astype(np.float32)
    alpha = rgba[..., 3].astype(np.float32) / 255.0
    known = alpha > 0.96
    if not np.any(known):
        return rgba

    fg_rgb = rgb.copy()
    mask = known.astype(np.float32)
    kernel = np.array([[0.5, 1.0, 0.5], [1.0, 0.0, 1.0], [0.5, 1.0, 0.5]], dtype=np.float32)
    for _ in range(radius_iters):
        w_sum = cv2.filter2D(mask, cv2.CV_32F, kernel, borderType=cv2.BORDER_REPLICATE)
        need = (mask < 0.5) & (w_sum > 1e-4)
        if not np.any(need):
            break
        for c in range(3):
            num = cv2.filter2D(fg_rgb[..., c] * mask, cv2.CV_32F, kernel, borderType=cv2.BORDER_REPLICATE)
            fg_rgb[..., c] = np.where(need, num / np.maximum(w_sum, 1e-4), fg_rgb[..., c])
        mask = np.where(need, 1.0, mask)

    fringe = np.clip((0.96 - alpha) / 0.90, 0.0, 1.0) * (alpha > 0.015)
    out_rgb = rgb * (1.0 - fringe[..., None]) + fg_rgb * fringe[..., None]
    out = np.empty_like(rgba)
    out[..., :3] = np.clip(out_rgb, 0, 255).astype(np.uint8)
    out[..., 3] = rgba[..., 3]
    return out


def build_structure_map(char_rgba: np.ndarray) -> Image.Image:
    h, w = char_rgba.shape[:2]
    a = char_rgba[..., 3].astype(np.float32) / 255.0
    lum = (
        0.299 * char_rgba[..., 0].astype(np.float32)
        + 0.587 * char_rgba[..., 1].astype(np.float32)
        + 0.114 * char_rgba[..., 2].astype(np.float32)
    ) / 255.0 * a
    gx_a = cv2.Sobel(a, cv2.CV_32F, 1, 0, ksize=3)
    gy_a = cv2.Sobel(a, cv2.CV_32F, 0, 1, ksize=3)
    edge_a = np.hypot(gx_a, gy_a) * 1.15
    gx_l = cv2.Sobel(lum, cv2.CV_32F, 1, 0, ksize=3)
    gy_l = cv2.Sobel(lum, cv2.CV_32F, 0, 1, ksize=3)
    edge_l = np.hypot(gx_l, gy_l) * 0.65
    edge = np.clip((np.maximum(edge_a, edge_l) - 0.14) * 1.8, 0.0, 1.0) * (a > 0.08)
    out = np.zeros((h, w, 4), dtype=np.uint8)
    out[..., :3] = 255
    out[..., 3] = (edge * 255.0).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def decompose_local(
    source_path: pathlib.Path,
    out_dir: pathlib.Path,
    mode: str = "auto",
    model_name: str = "birefnet-general",
    dilate_px: int = 16,
    max_width: int = 1400,
) -> dict:
    from rembg import new_session, remove

    t_start = time.time()
    out_dir.mkdir(parents=True, exist_ok=True)

    raw_im = Image.open(source_path)
    src_im = fill_transparent_corners(raw_im)
    w0, h0 = src_im.size
    if w0 > max_width:
        nh = int(round(h0 * (max_width / w0)))
        src_im = src_im.resize((max_width, nh), Image.Resampling.LANCZOS)
    w, h = src_im.size
    src_arr = np.asarray(src_im)
    print(f"[1/4] Loaded {source_path.name} -> {w}x{h} (mode={mode})", flush=True)

    lama_path = ensure_cached_model(LAMA_URL, "lama_fp32.onnx", 150_000_000)
    lama_sess = ort.InferenceSession(str(lama_path), providers=["CPUExecutionProvider"])

    used_strategy = "birefnet"
    mid_im = None

    if mode in ("auto", "matte"):
        t1 = time.time()
        rembg_sess = new_session(model_name)
        cut_im = remove(src_im, session=rembg_sess).convert("RGBA")
        cut_arr = np.asarray(cut_im).copy()
        cut_arr[cut_arr[..., 3] < 12, 3] = 0
        cut_arr = remove_stray_components(cut_arr, min_area_ratio=0.0045)
        cov = float((cut_arr[..., 3] > 28).mean() * 100.0)
        print(f"[2/4] BiRefNet ({model_name}) done in {time.time() - t1:.2f}s (coverage={cov:.1f}%)", flush=True)

        if mode == "auto" and (cov > 68.0 or cov < 4.0):
            print(f"  [Auto] Full-art multi-object scene detected (coverage={cov:.1f}%), switching to Depth-Anything-V2 3-plane slicing!", flush=True)
            used_strategy = "depth_slice"
        else:
            clean_char_arr = defringe_rgba(cut_arr, radius_iters=10)
            char_im = Image.fromarray(clean_char_arr, "RGBA")

            t2 = time.time()
            alpha_bin = (clean_char_arr[..., 3] > 28).astype(np.uint8) * 255
            k_size = max(3, dilate_px * 2 + 1)
            kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k_size, k_size))
            mask_dilated = cv2.dilate(alpha_bin, kernel, iterations=1)
            mask_dilated = cv2.morphologyEx(mask_dilated, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
            inpaint_arr = run_lama_inpaint(src_arr, mask_dilated, lama_sess)
            inpaint_im = Image.fromarray(inpaint_arr, "RGB")
            print(f"[3/4] LaMa-ONNX seamless background inpaint done in {time.time() - t2:.2f}s", flush=True)
    else:
        used_strategy = "depth_slice"

    if used_strategy == "depth_slice":
        t1 = time.time()
        depth = run_depth_map(src_arr)
        print(f"[2/4] Depth-Anything-V2-Small depth estimation done in {time.time() - t1:.2f}s", flush=True)

        # Save depth visualization for debugging
        Image.fromarray((depth * 255).astype(np.uint8), "L").save(out_dir / "depth_preview.webp", quality=88)

        # Smart quantile slicing into 3 clean spatial depth planes:
        #   L4 Near Hero: closest ~32% of scene (smooth edge transition)
        #   L1 Midground: middle ~30% of scene (slightly overlapped behind Near so zero gap!)
        #   L0 Far Background: seamlessly LaMa-inpainted behind Near + Mid planes!
        t_near = float(np.quantile(depth, 0.66))
        t_mid = float(np.quantile(depth, 0.36))

        near_soft = np.clip((depth - (t_near - 0.045)) / 0.09, 0.0, 1.0)
        near_soft = cv2.GaussianBlur(near_soft.astype(np.float32), (5, 5), 1.0)
        near_rgba = np.dstack([src_arr, (near_soft * 255.0).astype(np.uint8)])
        clean_char_arr = defringe_rgba(near_rgba, radius_iters=8)
        char_im = Image.fromarray(clean_char_arr, "RGBA")

        mid_soft = np.clip((depth - (t_mid - 0.045)) / 0.09, 0.0, 1.0)
        mid_soft = cv2.GaussianBlur(mid_soft.astype(np.float32), (7, 7), 1.4)
        # Inpaint ONLY the near subject hole out of the midground plane so midground sits cleanly behind near hero!
        t2 = time.time()
        near_hole = cv2.dilate((depth > t_near).astype(np.uint8) * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23)))
        mid_rgb = run_lama_inpaint(src_arr, near_hole, lama_sess)
        mid_rgba = np.dstack([mid_rgb, (mid_soft * 255.0).astype(np.uint8)])
        mid_im = Image.fromarray(defringe_rgba(mid_rgba, radius_iters=6), "RGBA")

        # Inpaint near+mid out of far background so deep parallax never shows double objects!
        far_hole = cv2.dilate((depth > t_mid).astype(np.uint8) * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (27, 27)))
        inpaint_arr = run_lama_inpaint(src_arr, far_hole, lama_sess)
        inpaint_im = Image.fromarray(inpaint_arr, "RGB")
        print(f"[3/4] LaMa-ONNX 3-plane depth inpainting done in {time.time() - t2:.2f}s", flush=True)
        cov = float((clean_char_arr[..., 3] > 28).mean() * 100.0)

    ui_im = Image.fromarray(np.zeros((h, w, 4), dtype=np.uint8), "RGBA")
    struct_im = build_structure_map(clean_char_arr)

    inpaint_im.save(out_dir / "bg.webp", quality=93)
    char_im.save(out_dir / "character.webp", quality=95)
    ui_im.save(out_dir / "ui.webp", quality=94)
    struct_im.save(out_dir / "structure.webp", quality=92)
    if mid_im is not None:
        mid_im.save(out_dir / "mid_bg.webp", quality=93)
    src_im.resize((420, int(round(420 * h / w))), Image.Resampling.LANCZOS).save(out_dir / "thumb.webp", quality=88)

    elapsed = time.time() - t_start
    print(f"[4/4] Saved ZERO-API pack [{used_strategy}] -> {out_dir} (hero={cov:.1f}%, total={elapsed:.2f}s)", flush=True)
    return {
        "strategy": used_strategy,
        "out_dir": str(out_dir),
        "size": [w, h],
        "hero_pct": round(cov, 1),
        "elapsed_sec": round(elapsed, 2),
    }


def main():
    ap = argparse.ArgumentParser(description="PrismBinder Zero-API Local Natural Decomposition (BiRefNet + Depth-Anything-V2 + LaMa ONNX)")
    ap.add_argument("--source", required=True, help="Path to single flat source artwork (PNG/JPG/WebP)")
    ap.add_argument("--out-dir", required=True, help="Output asset directory for bg/character/ui/structure.webp")
    ap.add_argument("--mode", choices=("auto", "matte", "depth"), default="auto", help="auto = BiRefNet matte with automatic Depth-V2 3-plane fallback")
    ap.add_argument("--model", default="birefnet-general", help="ONNX matting model (birefnet-general, isnet-general-use)")
    ap.add_argument("--dilate", type=int, default=16, help="Mask dilation px before LaMa background inpainting")
    ap.add_argument("--max-width", type=int, default=1400, help="Maximum working width in px")
    args = ap.parse_args()
    decompose_local(
        pathlib.Path(args.source),
        pathlib.Path(args.out_dir),
        mode=args.mode,
        model_name=args.model,
        dilate_px=args.dilate,
        max_width=args.max_width,
    )


if __name__ == "__main__":
    main()
