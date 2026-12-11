#!/usr/bin/env python3
"""
PrismBinder Nano Banana 3 API Decomposer (MIT License)
------------------------------------------------------
Optional paid-tier CLI that calls `gemini-nano-banana-3` via the official
`google-genai` SDK (v1beta Interactions API) to decompose any flat trading card
image into 3 pixel-registered RGBA layers in a single request, then packs them
into PrismBinder via `pack_card.py`.

Prerequisites (only needed for API mode; free AI Studio web mode needs none):
  pip install --upgrade google-genai Pillow numpy
  export GEMINI_API_KEY="..."   # or store in ~/.config/gemini-nano-banana/.env
"""

from __future__ import annotations
import argparse
import base64
import mimetypes
import os
import pathlib
import subprocess
import sys

DEFAULT_PROMPT = (
    "Decompose this trading card into 3 strictly pixel-registered full-canvas layers on the exact same "
    "aspect ratio and coordinate space so they can be re-composited for a 2.5D holographic card viewer:\n"
    "1. Layer 0 (Background): Remove the main character/subject and all text/UI overlays cleanly, and "
    "inpaint the hidden background scenery seamlessly across the full card.\n"
    "2. Layer 1 (Foreground Character): Isolate ONLY the main character/subject on a pure transparent "
    "RGBA PNG canvas at its exact original position and scale; remove any overlapping text and repair "
    "concealed artwork naturally.\n"
    "3. Layer 2 (Card Frame & Typography UI): Isolate all card borders, title text, HP/stats, attack "
    "descriptions, energy symbols, and decorative frames together on a pure transparent RGBA PNG canvas, "
    "preserving crisp original lettering and layout."
)


def load_api_key() -> str | None:
    if os.environ.get('GEMINI_API_KEY'):
        return os.environ['GEMINI_API_KEY'].strip()
    env_file = pathlib.Path.home() / '.config/gemini-nano-banana/.env'
    if env_file.exists():
        for line in env_file.read_text(encoding='utf-8').splitlines():
            line = line.strip()
            if line.startswith('GEMINI_API_KEY='):
                return line.split('=', 1)[1].strip().strip('"').strip("'")
    return None


def main() -> int:
    parser = argparse.ArgumentParser(description='Decompose a card via Gemini Nano Banana 3 API and pack into PrismBinder.')
    parser.add_argument('--source', required=True, type=pathlib.Path, help='Path to source card image')
    parser.add_argument('--slug', required=True, help='Card slug (e.g. obsidian-phoenix)')
    parser.add_argument('--name-zh', required=True)
    parser.add_argument('--name-en', required=True)
    parser.add_argument('--finish', default='cosmos', choices=[
        'cosmos', 'sketch_uv', 'starburst', 'sar', 'masterball', 'crystal', 'cracked_ice', 'manga',
        'liquid_chrome', 'brushed_titanium', 'prizm_silver', 'superfractor', 'gold', 'wave_shimmer',
        'dragon_scale', 'contour', 'mother_of_pearl', 'aurora_silk', 'stained_glass', 'cyber_scan',
        'velvet_letterpress', 'oil_impasto', 'prism_caustics', 'studio',
    ])
    parser.add_argument('--rarity', default='SAR')
    parser.add_argument('--size', default='2K', choices=['1K', '2K', '4K'])
    parser.add_argument('--register', action='store_true')
    args = parser.parse_args()

    api_key = load_api_key()
    if not api_key:
        print(
            'Error: GEMINI_API_KEY not found in environment or ~/.config/gemini-nano-banana/.env.\n'
            'Tip: You can also decompose for free in Google AI Studio Playground (Nano Banana 3) and run pack_card.py directly.',
            file=sys.stderr,
        )
        return 1

    try:
        from google import genai
        from google.genai import types
    except ImportError:
        print('Error: Install google-genai first: pip install --upgrade google-genai', file=sys.stderr)
        return 1

    mime, _ = mimetypes.guess_type(str(args.source))
    img_b64 = base64.b64encode(args.source.read_bytes()).decode('ascii')

    client = genai.Client(api_key=api_key, http_options={'api_version': 'v1beta'})
    print(f'Submitting {args.source.name} to gemini-nano-banana-3 ({args.size}, transparent RGBA)...')

    response = client.interactions.create(
        model='gemini-nano-banana-3',
        input=[
            {'type': 'text', 'text': DEFAULT_PROMPT},
            {'type': 'image', 'data': img_b64, 'mime_type': mime or 'image/png'},
        ],
        response_format=[
            types.TextResponseFormat(),
            types.ImageResponseFormat(
                background='transparent',
                image_size=args.size,
                mime_type='image/png',
            ),
        ],
    )

    raw_dir = pathlib.Path(__file__).resolve().parents[3] / 'raw_imports' / args.slug
    raw_dir.mkdir(parents=True, exist_ok=True)

    saved: list[pathlib.Path] = []
    for step in getattr(response, 'steps', []):
        for out in getattr(step, 'outputs', []) or []:
            data = getattr(out, 'data', None)
            if data:
                p = raw_dir / f'layer_{len(saved)}.png'
                p.write_bytes(base64.b64decode(data))
                saved.append(p)
                print(f'Saved raw layer {len(saved) - 1} -> {p}')

    if len(saved) < 3:
        print(f'Expected at least 3 layers from Nano Banana 3, got {len(saved)}. Inspect {raw_dir}.', file=sys.stderr)
        return 2

    pack_script = pathlib.Path(__file__).resolve().parent / 'pack_card.py'
    cmd = [
        sys.executable,
        str(pack_script),
        '--slug', args.slug,
        '--name-zh', args.name_zh,
        '--name-en', args.name_en,
        '--finish', args.finish,
        '--rarity', args.rarity,
        '--bg', str(saved[0]),
        '--character', str(saved[1]),
        '--ui', str(saved[2]),
    ]
    if args.register:
        cmd.append('--register')
    return subprocess.call(cmd)


if __name__ == '__main__':
    raise SystemExit(main())
