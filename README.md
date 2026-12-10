<div align="center">

# PrismBinder

**WebGL HDR Holographic Card Binder & Studio for the Nano Banana 3 Layer-Decomposition Era**

[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8.svg)](./LICENSE)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0ea5e9.svg)](https://rogueai2077.github.io/prism-binder/)
[![WebGL](https://img.shields.io/badge/Renderer-WebGL%20HDR%20Bloom-4f46e5.svg)](#9-physical-tcg--sports-card-finishes)
[![Zero Build](https://img.shields.io/badge/Setup-Zero%20Build%20%C2%B7%20Static%20HTML-10b981.svg)](#quick-start)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-Antigravity%20%7C%20Codex%20%7C%20Claude%20Code-f59e0b.svg)](#cross-platform-agent-skill)

**English** · [简体中文](./README.zh-CN.md)

<br />

<img src="./docs/demo-loop.gif" alt="PrismBinder WebGL HDR holographic card demo with 3D layer explode" width="440" />

</div>

---

**PrismBinder** turns multi-layer card artwork (such as native RGBA layers decomposed by **Gemini Nano Banana 3**) into an interactive **60fps WebGL HDR holographic card binder** — built for **Sports Cards, Manga Rares, and TCG** with **9 physical shader finishes** (including *Cracked Ice*, *1/1 Superfractor Gold*, and *Manga Foil*), **signed pop-out 3D parallax**, **dual Red / Black-Gold graded acrylic slabs**, **100% local `IndexedDB` binder persistence**, **phone gyroscope immersive mode**, **live 3D layer-explode inspection**, and **1-click 60fps vertical (`1080×1920`) video recording**.

Zero npm build pipeline. Zero frontend framework overhead. Clone and serve statically in 5 seconds, or drop directly onto Cloudflare Pages / GitHub Pages to tilt cards in your hand on iOS and Android.

<div align="center">
  <img src="./docs/hero-showcase.jpg" alt="PrismBinder WebGL HDR studio interface and collector card binder" width="100%" />
</div>

---

## 9 Physical TCG & Sports Card Finishes

Instead of one generic diagonal rainbow gradient, PrismBinder renders **9 switchable GPU shaders** covering **Sports Cards, Manga Rares, and TCG** backed by a dual-scale separable Gaussian **RGBM HDR Bloom** pipeline:

<div align="center">
  <img src="./docs/finishes-strip.jpg" alt="Four PrismBinder v1.1 WebGL finishes: Cracked Ice Sports, 1/1 Superfractor Gold, Manga Foil, and SAR Etched Relief" width="100%" />
</div>

| Finish | Visual Character | Best For |
| --- | --- | --- |
| **Cracked Ice** (`cracked_ice`) | Dual-layer high-contrast metallic Voronoi shattered-glass refractor + crisp ice rim | Basketball / football rookie cards & numbered sports inserts (`/10`, `/25`) |
| **Superfractor 1/1** (`superfractor`) | Iconic tight concentric golden vinyl spiral grooves + sweeping radial starburst | 1-of-1 flagship sports pulls & gold refractor grails |
| **Manga Foil** (`manga`) | Cool silver comic halftone metallic sweep across monochrome panels + warm gold hero contour | High-rarity manga-panel chase cards & anime SEC editions |
| **Cosmos Swirl** (`cosmos`) | Dual-layer counter-parallax bokeh orbs + vintage spiral swirl strictly behind the subject | Classic holographic collector cards & space art |
| **SAR Etched Relief** (`sar`) | Concentric guilloché fingerprint relief lines with anisotropic metallic sweep across card + UI | Modern full-art secret rare cards & embossed prints |
| **Voronoi Crystal Prism** (`crystal`) | Real-time 2D Voronoi cellular crystal shards flashing independently by view normal | Crystal, ice, diamond, and geometric showcase cards |
| **Liquid Gold SP** (`gold`) | Brushed champagne-gold reflection + warm gold HDR contour glow (zero rainbow neon) | Luxury gold-stamped special rares & emblem cards |
| **HDR Contour Glow** (`contour`) | Chromatic HDR emission + dual-scale bloom racing along auto-extracted character contours + starlight glints | High-impact hero showcases & anime/illustration art |
| **Studio Acrylic** (`studio`) | Zero artificial foil tint — pure dual-softbox reflections and realistic directional cast shadows | Clean gallery inspection & uncolored print previews |

---

## Key Features

- **Signed 3D Depth (`-2.5×` to `+2.5×`) + 1.48× Overscan Breakout**: Slide negative for a classic recessed shadowbox clipped inside the card border; slide positive to make the character leap **outward** past the card frame with a GPU-computed directional cast shadow.
- **Interactive Collector Card Binder & Dual Graded Slabs**: Browse decks in a visual binder grid, switch bilingual **EN / 中文** UI live, click any card to flip 180° to the metallic astrolabe card back, and cycle **3 slab modes** (`Off` → `Classic Red` → `Luxury Black-Gold`) on any 5:7 card.
- **Phone Gyroscope & Immersive Fullscreen**: Full iOS Safari `DeviceOrientationEvent.requestPermission()` support inside user gestures, gravity-sensor fallback, screen-orientation compensation, and a distraction-free fullscreen mode for handheld viewing.
- **In-Browser Layer Importer + `IndexedDB` Persistence (Zero Cloud Upload)**: Click **`+ Import Layers`** to drop your `L0 Background`, `L1 Subject`, and `L2 UI Frame` PNG/WebP files straight into the browser — PrismBinder automatically extracts the `L3 Structure Contour` map via client-side Sobel edge detection and persists your personal collection strictly inside your browser's local `IndexedDB` (with 1-click remove, zero server uploads).
- **1-Click 60fps Vertical Showcase Recorder**: Automatically performs a 6-second choreographed 3D showcase reel (figure-8 tilt → foil sweep → 3D 4-layer explode → smooth recenter) exported at `1080×1920` `.webm` for short-video sharing.
- **Privacy & Copyright First**: Local custom cards packed with `pack_card.py --register` are saved into git-ignored `assets/local-cards.json`, preventing accidental commits of private or third-party artwork.

---

## Quick Start

### 1. Run Locally (Zero Dependencies)

```bash
git clone https://github.com/RogueAI2077/prism-binder.git
cd prism-binder
python3 -m http.server 8788 --bind 127.0.0.1
```

Open `http://127.0.0.1:8788/` in Chrome, Safari, or Firefox.

### 2. Import Layers from Google AI Studio (Free Web Workflow)

1. Open [Google AI Studio — Nano Banana 3](https://aistudio.google.com/prompts/new_chat?model=gemini-nano-banana-3) (`2K`, `Background: Transparent`, `Thinking: High`).
2. Upload your artwork (use original art or material you have rights to process) and ask it to decompose the scene into 3 pixel-registered layers:
   - `Layer 0`: Clean background plate with the subject and text removed & seamlessly inpainted.
   - `Layer 1`: Isolated subject on a transparent RGBA PNG canvas.
   - `Layer 2`: Combined card border, typography, and UI elements on a transparent RGBA PNG canvas.
3. Either drag the 3 files straight into **`+ Import Layers`** in the web UI, or persist them to your local binder via CLI:

```bash
pip install Pillow numpy
python3 skill/prism-binder/scripts/pack_card.py \
  --slug obsidian-phoenix \
  --name-zh "黑曜凤凰" \
  --name-en "Obsidian Phoenix" \
  --bg ~/Downloads/layer_0.png \
  --character ~/Downloads/layer_1.png \
  --ui ~/Downloads/layer_2.png \
  --finish sar \
  --register
```

`pack_card.py` cleans residual alpha dust, generates the Sobel HDR `structure.webp` contour map automatically, optimizes WebP textures, and registers the card into your git-ignored `assets/local-cards.json`.

### 3. Optional: Automated Nano Banana 3 API Workflow

If you prefer full CLI automation using a paid-tier Gemini API key stored privately in `~/.config/gemini-nano-banana/.env`:

```bash
pip install --upgrade google-genai Pillow numpy
python3 skill/prism-binder/scripts/nb3_decompose.py \
  --source /path/to/your-artwork.png \
  --slug obsidian-phoenix \
  --name-zh "黑曜凤凰" \
  --name-en "Obsidian Phoenix" \
  --finish crystal \
  --register
```

### 4. Mobile Gyroscope Preview (HTTPS Deploy)

Mobile browsers (especially iOS Safari) require HTTPS to grant gyroscope access. Deploy the static folder in one command:

```bash
# Cloudflare Pages
npx wrangler pages deploy . --project-name prism-binder
```

Or enable **GitHub Pages** directly from this repository's `main` branch (`/` root) — zero build action needed.

### 5. Convert Recorded `.webm` Reel to `1080×1920 60fps MP4`

```bash
ffmpeg -i astral-leviathan-crystal-60fps.webm \
  -c:v libx264 -pix_fmt yuv420p -crf 18 -r 60 \
  astral-leviathan-crystal-60fps.mp4
```

---

## Cross-Platform Agent Skill

PrismBinder ships with a ready-to-use Agent Skill at [`skill/prism-binder/SKILL.md`](./skill/prism-binder/SKILL.md), compatible with **Google Antigravity**, **OpenAI Codex**, **Claude Code**, and **Gemini CLI**. Copy `skill/prism-binder` into your agent's skills directory to turn layered artwork into verified PrismBinder cards automatically.

---

## Project Architecture

```text
prism-binder/
├── index.html                           # Zero-build static app shell
├── docs/                                # Original demo GIF & showcase screenshots
├── src/
│   ├── engine/
│   │   ├── webgl-holo.js                # WebGL HDR dual-scale Bloom + 9 physical TCG/Sports shaders
│   │   ├── binder-motion.js             # Spring physics, 180° flip, keyboard, iOS/Android gyro
│   │   └── recorder.js                  # 1-click 60fps 1080×1920 vertical reel recorder
│   ├── ui/
│   │   ├── app.js                       # Collector binder grid, EN/中文 toggle, dual slabs, importer
│   │   ├── storage.js                   # 100% client-side IndexedDB local card persistence
│   │   └── styles.css                   # Dark collector UI, Red/Black-Gold slabs, native <dialog>
│   └── data/cards.js                    # 6 DMCA-clean original Sports, Manga & TCG demo cards
├── assets/
│   ├── card-back-prism.webp             # Original metallic astrolabe card back
│   └── cards/                           # 4-layer RGBA WebP sets for original demo cards
├── skill/prism-binder/
│   ├── SKILL.md                         # Cross-platform agent instructions
│   └── scripts/
│       ├── pack_card.py                 # Local alpha cleaner + Sobel contour extractor
│       └── nb3_decompose.py             # Optional Gemini Nano Banana 3 API CLI
└── tests/verify_pack.py                 # Automated asset & packer test suite
```

## Verification

```bash
python3 -m unittest discover -s tests -p "verify_*.py"
```

---

## Attribution, License & Content Policy

- **MIT License**: All code, WebGL shaders, scripts, UI, and the 6 bundled demonstration cards (*Hyper Dunk #09*, *Golden Striker 1/1*, *Captain Nova SEC*, *Kitsune Eclipse*, *Astral Leviathan*, *Solaria Aegis*) plus the astrolabe card back are original works released under the [MIT License](./LICENSE).
- **Community Inspiration**: Independently built and inspired by the holographic card craft shared by **@乌托邦的香蕉** (Xiaohongshu / Bilibili), **Simey's `pokemon-cards-css`**, and **@LerSentAI (`LerSent001/holo-card`)**. Attribution acknowledges creative inspiration and does not imply affiliation or endorsement.
- **No Affiliation & Copyright Compliance**: This project is an independent open-source visualization tool and is not affiliated with, endorsed by, or associated with any trading card publisher, grading company, or AI model provider. No third-party copyrighted card artwork is included in this repository. Users are responsible for ensuring they hold the necessary rights to any images they import locally or publish.
