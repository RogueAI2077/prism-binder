<div align="center">

# PrismBinder

**Turn Any Flat Visual into a 2.5D / 3D WebGL HDR Spatial Collectible & Personal Vault**

*Collectible Cards · Brand & VIP Service Passes · Exhibition Posters · Album Covers · Photo Prints*

[![License: MIT](https://img.shields.io/badge/License-MIT-e5b952.svg)](./LICENSE)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Gyroscope%20Ready-4cc9e0.svg)](https://rogueai2077.github.io/prism-binder/)
[![WebGL HDR](https://img.shields.io/badge/WebGL%20HDR-24%20Physical%20Finishes-c89d3c.svg)](#24-physical--cross-domain-webgl-finishes)
[![Zero Build](https://img.shields.io/badge/Zero%20Build-Pure%20Static%20Web-2f855a.svg)](#quick-start)
[![Agent Skill](https://img.shields.io/badge/Multi--Model%20Skill-Local%20ONNX%20%7C%20OpenAI%20%7C%20Gemini%20%7C%20FLUX-8b7355.svg)](#universal-agent-skill--zero-api-workflows)

**English** · [简体中文](./README.zh-CN.md)

<br />

<img src="./docs/demo-loop.gif" alt="PrismBinder 2.5D/3D WebGL HDR Spatial Collectible Showcase" width="420" />

</div>

---

**PrismBinder** turns any flat visual or multi-layer transparent artwork into a museum-grade **60fps WebGL HDR 2.5D/3D interactive showcase and local personal vault** — with **zero AI vendor lock-in**.

Built with **zero frontend build tools, zero frameworks, and zero backend servers**: drop a single image right in the browser for instant 24-finish previews, run our **100% free offline pure-ONNX decomposer** (`BiRefNet + LaMa`) locally with zero API keys, or pair the **Universal Agent Skill** with **Gemini Nano Banana 3**, **OpenAI `gpt-image-1`**, or **FLUX / custom endpoints** for 4–7 layer semantic breakout.

### Dark Obsidian & Light Museum Gallery Modes

<table>
  <tr>
    <td width="50%"><img src="./docs/hero-showcase.jpg" alt="PrismBinder Dark Obsidian Museum Gallery Mode" width="100%" /></td>
    <td width="50%"><img src="./docs/hero-light.jpg" alt="PrismBinder Light Alabaster Plinth Mode" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Dark Obsidian Studio</b> · Brand VIP Pass + Brushed Titanium + 3D Crystal Block</sub></td>
    <td align="center"><sub><b>Light Alabaster Gallery</b> · Sports Card + Cracked Ice + 3D Crystal Block</sub></td>
  </tr>
</table>

---

## 24 Physical & Cross-Domain WebGL Finishes

Driven by custom WebGL shaders + **dual-scale RGBM HDR Bloom** and true **3–6 plane perspective projection (`projectPlane`)** with live directional cast shadows:

<div align="center">
  <img src="./docs/finishes-strip.jpg" alt="PrismBinder 6 signature cross-domain finishes comparison" width="100%" />
</div>

| Collection | Finishes Included (24 Total) |
| --- | --- |
| **Cards & TCG (8)** | `Cosmos Swirl` · `Sketch Spot-UV` · `Kaboom Burst` · `SAR Etched` · `Master Ball` · `Crystal Prism` · `Cracked Ice` · `Manga Foil` |
| **Luxury Metals & Refractors (8)** | `Liquid Chrome` · `Brushed Titanium` · `Silver Prizm` · `Superfractor 1/1` · `Liquid Gold` · `Mojo Wave` · `Disco Scales` · `HDR Contour` |
| **Art, Posters & Cross-Domain (8)** | `Mother of Pearl` · `Aurora Silk` · `Stained Glass` · `Cyber Scanline` · `Cotton Letterpress` · `Oil Impasto` · `Water Caustics` · `Clean Studio` |

---

## Key Capabilities

- **Dark & Light Museum Themes**: Instant `Dark / Light` switch adapting surfaces, 3D acrylic reflections, and exported video backdrops.
- **4 Volumetric 3D Casings**: Switch seamlessly between **Frameless Breakout**, **3D Crystal Acrylic Display Block** (zero grading labels — tailored for posters, VIP passes & art prints), **Obsidian Gold Slab**, and **Classic Graded Slab**.
- **Multi-Aspect 60fps C² Video Recorder**: Export smooth, zero-stall natural-cubic-spline 60fps MP4/WebM reels directly in the browser across **`1080×1920` (9:16)**, **`1080×1440` (3:4)**, **`1080×1080` (1:1)**, and **`1920×1080` (16:9)** at `7s / 11s / 15s`, with optional 180° back flip and dark/light backdrop.
- **100% Local Personal Vault (`IndexedDB` + JSON Backup)**: Click **`+ Import`** to try **Quick Single-Image Mode (0-API, 3 seconds)** or **Multi-Layer Pro Mode** (3–7 transparent PNGs + custom back + copy). Zero cloud uploads; export/restore your entire collection as JSON anytime.
- **RGB Spot-Foil Twinkle Channel**: Optional card-surface `sparkle` mask drives live angle-reactive 24K gold & platinum-steel starlight glints strictly on signatures, emblems, or foil titles without washing out the artwork.
- **Phone Gyroscope & 3D Explode View**: Full iOS Safari gesture-gated gyroscope support + desktop mouse tilt + 3D layer explosion inspection.

---

## Quick Start

### 1. Zero-Install Browser Vault (Works With Any Single Image)
Visit the [Live Demo](https://rogueai2077.github.io/prism-binder/) → click **`+ Import`** → drop **any single image** (Quick 0-API mode) or your separated transparent PNG layers (Multi-Layer Pro mode). Everything stays strictly inside your local browser.

### 2. Local Self-Hosting (5 Seconds, Zero Build)
```sh
git clone https://github.com/RogueAI2077/prism-binder.git
cd prism-binder
python3 -m http.server 8788
# Open http://127.0.0.1:8788/
```

---

## Universal Agent Skill & Zero-API Workflows

Install [`skill/prism-binder/`](./skill/prism-binder/SKILL.md) into **Antigravity**, **Claude Code**, **Codex**, or **Gemini CLI**. Choose whichever backend matches your setup — **never locked to a single AI provider**:

| Mode | Command / Backend | Cost & Best Fit |
| --- | --- | --- |
| **Option A · Zero-API Local Offline** | `--provider local` (`BiRefNet-general` + Color Defringe + `LaMa-ONNX`, pure ONNX, no PyTorch) | **100% Free & Offline** — Ideal for sports cards, posters, VIP passes, portraits & single-subject art |
| **Option B · Multi-Model Semantic AI** | `--provider gemini` (Nano Banana 3) · `--provider openai` (`gpt-image-1` transparent PNG) · `--provider custom` (FLUX / Qwen / compatible API) | **BYOK / Free Web Tier** — Best for complex full-art TCG or hand-drawn cards needing 4–7 semantic layers & text separation |

```sh
# Option A: 100% Free Local Offline (zero API keys, pure ONNX via uv)
python3 skill/prism-binder/scripts/decompose.py --provider local \
  --source ./my-artwork.png --slug local-demo --finish cracked_ice --register

# Option B: Auto-detect Gemini / OpenAI / Custom API (or pass --provider openai | gemini | custom)
python3 skill/prism-binder/scripts/decompose.py --provider auto \
  --source ./my-artwork.png --slug local-art --finish brushed_titanium --register
```

Private works registered via `--register` are written exclusively to git-ignored `assets/local-cards.json` so personal collections never enter public version control.

---

## Compliance & Intellectual Property Notice

This open-source repository contains **exclusively 100% original demonstration artwork** and open-source MIT-licensed rendering code. It includes **no third-party copyrighted trading card scans, official card backs, or real grading-company trademarks/holders**. All personal artwork imported by users stays strictly on the user's own local device.

## License

[MIT](./LICENSE)
