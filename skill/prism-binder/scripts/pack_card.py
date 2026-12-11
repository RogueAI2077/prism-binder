#!/usr/bin/env python3
"""
PrismBinder Local Card Packer (MIT License)
-------------------------------------------
Turns 3 or 4 separated card layers (e.g. from Google AI Studio Nano Banana 3
Playground or `nb3_decompose.py`) into WebGL-ready WebP textures + an
auto-extracted Sobel HDR structure contour map, and optionally registers the
card straight into `src/data/cards.js`.

Usage:
  python3 skill/prism-binder/scripts/pack_card.py \
    --slug obsidian-phoenix \
    --name-zh "黑曜凤凰 SAR" \
    --name-en "Obsidian Phoenix SAR" \
    --bg /path/layer_0_bg.png \
    --character /path/layer_1_char.png \
    --ui /path/layer_2_ui.png \
    --finish sar \
    --register
"""

from __future__ import annotations
import argparse
import json
import pathlib
import re
import sys
from PIL import Image, ImageFilter
import numpy as np

ALL_FINISHES = [
    'cosmos', 'sketch_uv', 'starburst', 'sar', 'masterball', 'crystal', 'cracked_ice', 'manga',
    'liquid_chrome', 'brushed_titanium', 'prizm_silver', 'superfractor', 'gold', 'wave_shimmer',
    'dragon_scale', 'contour', 'mother_of_pearl', 'aurora_silk', 'stained_glass', 'cyber_scan',
    'velvet_letterpress', 'oil_impasto', 'prism_caustics', 'studio',
]

CARD_W, CARD_H = 740, 1036


def clean_alpha_dust(img: Image.Image, threshold: int = 8) -> Image.Image:
    arr = np.array(img.convert('RGBA'))
    arr[arr[:, :, 3] < threshold, 3] = 0
    return Image.fromarray(arr, mode='RGBA')


def derive_structure_map(char_rgba: Image.Image, strength: float = 1.45) -> Image.Image:
    """Derive crisp white structural contour map (RGBA where alpha = contour intensity)."""
    arr = np.array(char_rgba.convert('RGBA')).astype(np.float32)
    alpha = arr[:, :, 3] / 255.0
    lum = (0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]) / 255.0

    def sobel(m: np.ndarray) -> np.ndarray:
        gx = (
            -1 * np.roll(np.roll(m, 1, 0), 1, 1) + 1 * np.roll(np.roll(m, 1, 0), -1, 1)
            - 2 * np.roll(m, 1, 1) + 2 * np.roll(m, -1, 1)
            - 1 * np.roll(np.roll(m, -1, 0), 1, 1) + 1 * np.roll(np.roll(m, -1, 0), -1, 1)
        )
        gy = (
            -1 * np.roll(np.roll(m, 1, 0), 1, 1) - 2 * np.roll(m, 1, 0) - 1 * np.roll(np.roll(m, 1, 0), -1, 1)
            + 1 * np.roll(np.roll(m, -1, 0), 1, 1) + 2 * np.roll(m, -1, 0) + 1 * np.roll(np.roll(m, -1, 0), -1, 1)
        )
        return np.hypot(gx, gy)

    # Prioritize outer silhouette rim so richly inked / photographic heroes stay sharp
    # instead of washing out their face/jersey under HDR bloom.
    rim = np.clip((sobel(alpha) * 1.35 - 0.14) * strength, 0.0, 1.0)
    interior = np.clip((sobel(lum * alpha) - 0.45) * (strength * 0.36), 0.0, 0.42)
    edges = np.maximum(rim, interior)
    mask = np.array(char_rgba.split()[3].filter(ImageFilter.MaxFilter(3))).astype(np.float32) / 255.0
    edges *= mask

    out = np.zeros((arr.shape[0], arr.shape[1], 4), dtype=np.uint8)
    out[:, :, :3] = 255
    out[:, :, 3] = np.clip(edges * 255.0, 0, 255).astype(np.uint8)
    return Image.fromarray(out, mode='RGBA')


def register_in_local_manifest(repo_root: pathlib.Path, entry: dict) -> None:
    """Register into git-ignored assets/local-cards.json so private scans are never committed publicly."""
    manifest = repo_root / 'assets/local-cards.json'
    items = []
    if manifest.exists():
        try:
            items = json.loads(manifest.read_text(encoding='utf-8'))
        except Exception:
            items = []
    items = [x for x in items if x.get('id') != entry['id']]
    items.insert(0, {
        'id': entry['id'],
        'nameZh': entry['nameZh'],
        'nameEn': entry['nameEn'],
        'setZh': entry['setZh'],
        'setEn': entry['setEn'],
        'rarity': entry['rarity'],
        'defaultFinish': entry['defaultFinish'],
        'defaultDepth': 1.45,
        'defaultGlow': 0.45,
        'defaultSlab': 'none',
        'layers': {
            'bg': f"./assets/cards/{entry['id']}/bg.webp",
            'character': f"./assets/cards/{entry['id']}/character.webp",
            'ui': f"./assets/cards/{entry['id']}/ui.webp",
            'structure': f"./assets/cards/{entry['id']}/structure.webp",
        },
        'thumb': f"./assets/cards/{entry['id']}/thumb.webp",
    })
    manifest.write_text(json.dumps(items, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f"Registered '{entry['id']}' into local manifest {manifest}")


def main() -> int:
    parser = argparse.ArgumentParser(description='Pack layered card images into PrismBinder assets.')
    parser.add_argument('--slug', required=True, help='URL-safe card folder slug (e.g. obsidian-phoenix)')
    parser.add_argument('--name-zh', required=True, help='Chinese card title')
    parser.add_argument('--name-en', required=True, help='English card title')
    parser.add_argument('--set-zh', default='PrismBinder 立体作品')
    parser.add_argument('--set-en', default='PrismBinder Spatial Piece')
    parser.add_argument('--rarity', default='SP')
    parser.add_argument('--finish', default='cosmos', choices=ALL_FINISHES)
    parser.add_argument('--bg', required=True, type=pathlib.Path)
    parser.add_argument('--character', required=True, type=pathlib.Path)
    parser.add_argument('--ui', required=True, type=pathlib.Path)
    parser.add_argument('--structure', type=pathlib.Path, default=None)
    parser.add_argument('--repo-root', type=pathlib.Path, default=pathlib.Path(__file__).resolve().parents[3])
    parser.add_argument('--register', action='store_true', help='Insert card into src/data/cards.js')
    args = parser.parse_args()

    if not re.match(r'^[a-z0-9][a-z0-9_-]{1,48}$', args.slug):
        print('Error: --slug must match ^[a-z0-9][a-z0-9_-]{1,48}$', file=sys.stderr)
        return 1

    out_dir = args.repo_root / 'assets/cards' / args.slug
    out_dir.mkdir(parents=True, exist_ok=True)

    bg = Image.open(args.bg).convert('RGBA').resize((CARD_W, CARD_H), Image.Resampling.LANCZOS)
    ch = clean_alpha_dust(Image.open(args.character)).resize((CARD_W, CARD_H), Image.Resampling.LANCZOS)
    ui = clean_alpha_dust(Image.open(args.ui)).resize((CARD_W, CARD_H), Image.Resampling.LANCZOS)
    st = (
        clean_alpha_dust(Image.open(args.structure)).resize((CARD_W, CARD_H), Image.Resampling.LANCZOS)
        if args.structure
        else derive_structure_map(ch)
    )

    bg.save(out_dir / 'bg.webp', 'WEBP', quality=90, method=6)
    ch.save(out_dir / 'character.webp', 'WEBP', quality=92, method=6)
    ui.save(out_dir / 'ui.webp', 'WEBP', quality=92, method=6)
    st.save(out_dir / 'structure.webp', 'WEBP', quality=90, method=6)

    thumb = Image.alpha_composite(Image.alpha_composite(bg, ch), ui)
    thumb.resize((370, 518), Image.Resampling.LANCZOS).convert('RGB').save(out_dir / 'thumb.webp', 'WEBP', quality=88, method=6)
    print(f'Packed 4 WebGL layers + thumbnail -> {out_dir}')

    if args.register:
        register_in_local_manifest(
            args.repo_root,
            {
                'id': args.slug,
                'nameZh': args.name_zh,
                'nameEn': args.name_en,
                'setZh': args.set_zh,
                'setEn': args.set_en,
                'rarity': args.rarity,
                'defaultFinish': args.finish,
            },
        )
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
