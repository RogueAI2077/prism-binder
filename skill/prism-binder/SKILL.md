---
name: prism-binder
description: Model-agnostic skill to turn any flat artwork—trading cards, sports cards, brand VIP service passes, exhibition posters, editorial covers, or photography—into an interactive 2.5D/3D WebGL HDR optical collectible & personal vault with 24 physical finishes, spot-foil twinkle masks, 3D acrylic casings, phone gyroscope, and multi-ratio (9:16, 3:4, 1:1, 16:9) 60fps C²-smooth video export. Supports zero-API local offline ONNX (BiRefNet + LaMa), Gemini Nano Banana 3, OpenAI gpt-image-1, and custom OpenAI-compatible image edit endpoints.
---

# PrismBinder Skill (Universal · Model-Agnostic)

Turn any flat artwork into a museum-grade **2.5D/3D WebGL HDR optical collectible & local personal vault** without locking users to any single AI vendor.

Works with **Antigravity**, **Claude Code**, **Codex**, and **Gemini CLI**. Covers **collectible/sports cards, brand/VIP service passes, digital business cards, exhibition posters, album covers, and photography**.

## Universal Multi-Engine Workflows (Pick What You Have)

| Option | Engine | Cost / Requirement | Best For |
| --- | --- | --- | --- |
| **Option A · Local Offline** | `BiRefNet-general` + Color Defringe + `LaMa-ONNX` (auto `Depth-Anything-V2` fallback) | **100% Free · Zero API · Zero PyTorch** (`uv run`) | Sports cards, posters, VIP passes, portraits, clean single-subject illustrations |
| **Option B1 · Gemini** | Google `gemini-nano-banana-3` (Web AI Studio or `GEMINI_API_KEY`) | Free AI Studio web tier or BYOK | Complex full-art TCG cards & hand-drawn cards needing 4–7 layers + semantic inpainting/outpainting |
| **Option B2 · OpenAI** | OpenAI `gpt-image-1` (`OPENAI_API_KEY`, native `background=transparent`) | BYOK | Semantic 3-layer separation + edge completion when using OpenAI |
| **Option B3 · Custom API** | Any OpenAI-compatible `/images/edits` endpoint (`FLUX Kontext`, `Qwen-Image-Edit`, proxies) | BYOK / Self-hosted | Teams running open-weight or regional image-edit models |
| **Zero-Install Browser** | Built-in **`+ Import` → Quick Single Image** mode | Browser only | Instant 3-second preview of 24 optical finishes, 3D Crystal Block & 60fps video |

---

### 1. Option A — Zero-API Local Offline Decomposition (Free Pure-ONNX)
No API keys required. Automatically performs soft-alpha subject matting, foreground edge color decontamination (zero halos), stray border cleanup, and seamless `LaMa-ONNX` background inpainting:

```sh
python3 skill/prism-binder/scripts/decompose.py \
  --provider local \
  --source /path/to/artwork.png \
  --slug local-my-piece \
  --name-zh "球星卡演示" \
  --name-en "Sports Card Demo" \
  --finish cracked_ice \
  --register
```

### 2. Option B — Multi-Model Semantic AI Decomposition (3–7 Layers)
Use `--provider auto` (checks `GEMINI_API_KEY` → `OPENAI_API_KEY` → `PRISM_IMAGE_API_KEY` → falls back to `local`) or choose explicitly:

```sh
# OpenAI gpt-image-1 (native transparent PNG)
export OPENAI_API_KEY="sk-..."
python3 skill/prism-binder/scripts/decompose.py --provider openai \
  --source /path/to/card.png --slug local-card --finish cosmos --register

# Gemini Nano Banana 3 API
export GEMINI_API_KEY="..."
python3 skill/prism-binder/scripts/decompose.py --provider gemini \
  --source /path/to/card.png --slug local-card --finish cosmos --register

# Any OpenAI-compatible image-edit endpoint (FLUX / Qwen / proxy)
export PRISM_IMAGE_API_BASE="https://your-endpoint/v1"
export PRISM_IMAGE_API_KEY="..."
python3 skill/prism-binder/scripts/decompose.py --provider custom \
  --model flux-kontext --source /path/to/card.png --slug local-card --register
```

### 3. Manual / Zero-Cost Web Playground Packing
Already decomposed 3–6 RGBA layers manually (e.g., Google AI Studio, Photoshop, or ComfyUI)? Drag them into **`+ Import` → Multi-Layer Pro** in the web studio, or pack via CLI:

```sh
python3 skill/prism-binder/scripts/pack_card.py \
  --slug local-my-piece \
  --name-zh "品牌私享卡" \
  --name-en "Brand VIP Pass" \
  --bg ~/Downloads/layer_0.png \
  --character ~/Downloads/layer_1.png \
  --ui ~/Downloads/layer_2.png \
  --finish brushed_titanium \
  --register
```

## 24 Physical & Cross-Domain WebGL Finishes + Spot-Foil Twinkle
- **Cards & TCG (8)**: `cosmos`, `sketch_uv`, `starburst`, `sar`, `masterball`, `crystal`, `cracked_ice`, `manga`
- **Luxury Metals & Refractors (8)**: `liquid_chrome`, `brushed_titanium`, `prizm_silver`, `superfractor`, `gold`, `wave_shimmer`, `dragon_scale`, `contour`
- **Art, Editorial & Cross-Domain (8)**: `mother_of_pearl`, `aurora_silk`, `stained_glass`, `cyber_scan`, `velvet_letterpress`, `oil_impasto`, `prism_caustics`, `studio`
- **Optional 6-Plane & Spot-Sparkle Extensions**: Cards can additionally pass `midBg`, `foreBase`, `frontAccent`, `midOverUi: true`, and an RGB `sparkle` mask (`R` = 24K gold twinkle, `B` = platinum-steel emblem twinkle, `G` = metallic header sheen).

## Mandatory QA & Compliance Gates
1. Serve locally (`python3 -m http.server 8788 --bind 127.0.0.1`) and visually inspect tilted front/back frames (`±28°`), 3D explode, Dark/Light themes, and mobile layout (`390×844`) with zero console/WebGL errors.
2. Verify clean subject edges and zero occluded holes before delivering videos or public assets.
3. **Zero copyrighted third-party cards, official card backs, or real grading-company slabs in public repositories** — `--register` always writes to git-ignored `assets/local-cards.json`.
