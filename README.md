<div align="center">

# PrismBinder

**Turn Any Flat Visual into a 2.5D / 3D WebGL HDR Spatial Collectible, Motion Wall & Personal Vault**

*Collectible Cards · 3D Pop-Out Vinyl Toys · Brand & VIP Service Passes · Exhibition Posters · Album Covers · Photo Prints*

[![License: MIT](https://img.shields.io/badge/License-MIT-e5b952.svg)](./LICENSE)
[![Live Studio](https://img.shields.io/badge/Live%20Studio-Gyroscope%20Ready-4cc9e0.svg)](https://rogueai2077.github.io/prism-binder/)
[![Spatial Showcase](https://img.shields.io/badge/Spatial%20Showcase-3D%20Card%20Wall-a78bfa.svg)](https://rogueai2077.github.io/prism-binder/showcase.html)
[![WebGL HDR](https://img.shields.io/badge/WebGL%20HDR-34%20Finishes%20%2B%20Mix--Foil-c89d3c.svg)](#34-physical--cross-domain-webgl-finishes--stackable-mix-foil)
[![Zero Build](https://img.shields.io/badge/Zero%20Build-Pure%20Static%20Web-2f855a.svg)](#quick-start)
[![Agent Skill](https://img.shields.io/badge/Multi--Model%20Skill-Local%20ONNX%20%7C%20OpenAI%20%7C%20Gemini%20%7C%20FLUX-8b7355.svg)](#universal-agent-skill--zero-api-workflows)

**English** · [简体中文](./README.zh-CN.md)

<br />

<img src="./docs/demo-loop.gif" alt="PrismBinder 3D Pop-Out Spatial Showcase & WebGL HDR Card Engine" width="380" />

</div>

---

**PrismBinder** turns any flat visual or multi-layer transparent artwork into a museum-grade **60fps WebGL HDR 2.5D/3D interactive studio, spatial motion card wall, and local personal vault** — with **zero AI vendor lock-in**.

Built with **zero frontend build tools, zero frameworks, and zero backend servers**: drop a single image right in the browser for instant **34-finish + stackable Mix-Foil** previews, run our **100% free offline pure-ONNX decomposer** (`BiRefNet + LaMa`) locally with zero API keys, or pair the **Universal Agent Skill** with **Gemini Nano Banana 3**, **OpenAI `gpt-image-1`**, or **FLUX / custom endpoints** for 4–7 layer semantic breakout.

---

## Spatial Motion Showcase & 6-Layer 3D Pop-Out Breakout

Open the standalone [**Spatial Showcase (`showcase.html`)**](https://rogueai2077.github.io/prism-binder/showcase.html) for a telephoto, distortion-free 3D scrolling card wall with **12% physical Pop-Out overscan**, darkroom studio spotlight, interactive cursor reel, and a 12-second choreographed director cut (plus `?record=1` clean frameless capture mode for 4:5 and 16:9 launch videos).

<div align="center">
  <img src="./docs/showcase-4col-wall.jpg" alt="PrismBinder Distortion-Free Darkroom 3D Spatial Card Wall" width="100%" />
  <br />
  <sub><b>Spatial Card Wall (`showcase.html`)</b> · Telephoto 30° FOV, scroll-driven 7-layer WebGL parallax & live 3D Pop-Out overhang across 100% original demo works</sub>
</div>

<br />

<div align="center">
  <img src="./docs/showcase-popout-trio.jpg" alt="PrismBinder 6-Layer Full-Body 3D Pop-Out Original Demo Series" width="100%" />
  <br />
  <sub><b>6-Layer Full-Body 3D Pop-Out Demo Series</b> · Physical border breakout (hoverboard, halo ring, hair & voxel arc) + GPU cast shadows onto cardstock + rigid-locked warm-gold / cold-chrome metallic gleam</sub>
</div>

---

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

## 34 Physical & Cross-Domain WebGL Finishes + Stackable Mix-Foil

Driven by custom WebGL shaders + **dual-scale RGBM HDR Bloom** and true **3–7 plane perspective projection (`projectPlane`)** with live directional cast shadows:

<div align="center">
  <img src="./docs/finishes-strip.jpg" alt="PrismBinder signature cross-domain finishes comparison" width="100%" />
</div>

| Collection | Finishes Included (34 Total) |
| --- | --- |
| **Cards & TCG (15)** | `Cosmos Swirl` · `Hyper Burst` · `Snowflake Foil` · `JP Cross-Star` · `Mirror Sequins` · `Velvet Cat-Eye` · `SV Star-Frost` · `Kaboom Burst` · `Vintage Galaxy` · `SAR Etched` · `Master Ball` · `Crystal Prism` · `Cracked Ice` · `Manga Foil` · `Sketch Spot-UV` |
| **Luxury Metals & Refractors (10)** | `X-Fractor` · `Gold Shimmer` · `Superfractor 1/1` · `Silver Prizm` · `Liquid Chrome` · `Brushed Titanium` · `Liquid Gold` · `Mojo Wave` · `Disco Scales` · `HDR Contour` |
| **Art, Posters & Cross-Domain (9)** | `Sakura Foil` · `Mother of Pearl` · `Aurora Silk` · `Stained Glass` · `Cyber Scanline` · `Cotton Letterpress` · `Oil Impasto` · `Water Caustics` · `Clean Studio` |
| **Custom Stackable Mix-Foil Builder** | Independently toggle, stack, and tune **intensity + scale** across 6 physical foil channels (`Hyper Burst`, `Snowflakes`, `Cross-Stars`, `Cosmos Orbs`, `Mirror Sequins`, `Velvet Cat-Eye`) on top of any base finish |

---

## Key Capabilities

- **Standalone Spatial Showcase (`showcase.html`)**: Telephoto 4/5-column 3D scrolling wall with bounded concurrent texture loading, scroll-driven 2.5D parallax, studio spotlight, interactive pointer reel, and 12s choreographed director cut.
- **Per-Card Persistent Recipes**: Every card automatically saves and restores its own finish, custom Mix-Foil stack, signed depth (`-2.5×` recessed glass box ↔ `+2.5×` Pop-Out breakout), glow, foil strength, cutout layer opacity, casing, and signature placement in `localStorage`.
- **Rigid-Locked Metallic Prop Layer (`uHeroMetal`)**: Optional dedicated layer sharing the exact subject Z-plane (`0.000px` drift) with automatic per-pixel **24K warm-gold vs. cold-chrome** specular detection for hoverboards, halos, blades, armor, and badges.
- **Sharp-Corner Posters & Fine Cutout Tuning**: Per-work corner radius (`uCornerRadius`) for sharp cinema/art posters (`0.001`) vs. rounded trading cards (`0.044`), plus independent opacity controls for Subject, Mid-Ground, and Front Accent layers.
- **Dark & Light Museum Themes & 4 Volumetric 3D Casings**: Switch seamlessly between **Frameless Breakout**, **3D Crystal Acrylic Display Block** (zero grading labels — tailored for posters, VIP passes & art prints), **Obsidian Gold Slab**, and **Classic Graded Slab**.
- **Multi-Aspect 60fps C² Video Recorder**: Export smooth, zero-stall natural-cubic-spline 60fps MP4/WebM reels directly in the browser across **`1080×1920` (9:16)**, **`1080×1440` (3:4)**, **`1080×1080` (1:1)**, and **`1920×1080` (16:9)** at `7s / 11s / 15s`, with optional 180° back flip and dark/light backdrop.
- **100% Local Personal Vault (`IndexedDB` + JSON Backup)**: Click **`+ Import`** to try **Quick Single-Image Mode (0-API, 3 seconds)** or **Multi-Layer Pro Mode** (3–7 transparent PNGs + custom back + copy). Zero cloud uploads; export/restore your entire collection as JSON anytime.
- **RGB Spot-Foil Twinkle & Phone Gyroscope**: Optional `sparkle` mask drives angle-reactive gold & platinum starlight glints strictly on signatures/emblems; full iOS Safari gyroscope support + 3D layer explode inspection.

---

## Quick Start

### 1. Zero-Install Browser Studio & Spatial Showcase
- Open the [**Live Studio**](https://rogueai2077.github.io/prism-binder/) → click **`+ Import`** → drop **any single image** (Quick 0-API mode) or your separated transparent PNG layers (Multi-Layer Pro mode). Everything stays strictly inside your local browser.
- Open the [**Spatial Showcase**](https://rogueai2077.github.io/prism-binder/showcase.html) to scroll the 3D Pop-Out card wall and click any card for an interactive studio spotlight.

### 2. Local Self-Hosting (5 Seconds, Zero Build)
```sh
git clone https://github.com/RogueAI2077/prism-binder.git
cd prism-binder
python3 -m http.server 8788
# Open http://127.0.0.1:8788/ (Studio) or http://127.0.0.1:8788/showcase.html (Spatial Wall)
```

---

## Universal Agent Skill & Zero-API Workflows

Install [`skill/prism-binder/`](./skill/prism-binder/SKILL.md) into **Antigravity**, **Claude Code**, **Codex**, or **Gemini CLI**. Choose whichever backend matches your setup — **never locked to a single AI provider**:

| Mode | Command / Backend | Cost & Best Fit |
| --- | --- | --- |
| **Option A · Zero-API Local Offline** | `--provider local` (`BiRefNet-general` + Color Defringe + `LaMa-ONNX`, pure ONNX, no PyTorch) | **100% Free & Offline** — Ideal for sports cards, posters, VIP passes, portraits & single-subject art |
| **Option B · Multi-Model Semantic AI** | `--provider gemini` (Nano Banana 3) · `--provider openai` (`gpt-image-1` transparent PNG) · `--provider custom` (FLUX / Qwen / compatible API) | **BYOK / Free Web Tier** — Best for complex full-art cards, 3D pop-out figurines, or hand-drawn art needing 4–7 semantic layers & text separation |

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
