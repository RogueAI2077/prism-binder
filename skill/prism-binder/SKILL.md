---
name: prism-binder
description: Turn layered trading card artwork (from Google AI Studio Nano Banana 3 Playground or the optional Nano Banana 3 API) into an interactive WebGL HDR holographic card binder with 6 physical TCG finishes, phone gyroscope, graded slab mode, and 60fps 9:16 video export.
---

# PrismBinder Skill

Build interactive, collector-grade **WebGL HDR holographic cards & mobile card binders** from flat card artwork using **Gemini Nano Banana 3** layer decomposition.

Works with **Antigravity**, **Codex**, **Claude Code**, and **Gemini CLI**.

## Two Supported Workflows

### Path A: Zero-Cost Web Workflow (Recommended First)
Use Google AI Studio Playground (`gemini-nano-banana-3`, `2K`, `Background: Transparent`, `Thinking: High`) to decompose your source card into 3 pixel-registered RGBA layers in a single prompt:
1. **Layer 0 (`bg`)**: Clean background plate with main subject and overlapping text removed & seamlessly inpainted.
2. **Layer 1 (`character`)**: Main subject/character isolated on transparent RGBA PNG (for vintage boxed cards, optionally outpaint cropped wings/tails so pop-out breakout is seamless).
3. **Layer 2 (`ui`)**: Card frame, title typography, stats, and icons combined on transparent RGBA PNG.

Then pack the downloaded layers directly into PrismBinder (auto-generates the Sobel **Layer 3 `structure.webp`** HDR contour map):

```sh
python3 skill/prism-binder/scripts/pack_card.py \
  --slug my-card \
  --name-zh "示例卡牌" \
  --name-en "Sample Card" \
  --bg ~/Downloads/layer_0.png \
  --character ~/Downloads/layer_1.png \
  --ui ~/Downloads/layer_2.png \
  --finish sar \
  --register
```

### Path B: Automated Nano Banana 3 API Workflow (Optional Paid Tier)
Once `GEMINI_API_KEY` is configured in `~/.config/gemini-nano-banana/.env` (never commit keys to git or paste into public artifacts):

```sh
python3 skill/prism-binder/scripts/nb3_decompose.py \
  --source /path/to/card.png \
  --slug my-card \
  --name-zh "示例卡牌" \
  --name-en "Sample Card" \
  --finish cosmos \
  --register
```

## Visual QA Gates (Mandatory Before Publishing)
1. Serve PrismBinder locally (`python3 -m http.server 8788 --bind 127.0.0.1`) and open `http://127.0.0.1:8788/`.
2. Check **signed depth**: test both negative (`-1.5×`, recessed shadowbox) and positive (`+1.5×`, pop-out breakout) while tilting left and right. Reject duplicate background ghosts or clipped breakout edges.
3. Inspect all **6 physical TCG finishes** (`cosmos`, `sar`, `crystal`, `gold`, `contour`, `studio`) with zero console/WebGL errors.
4. Inspect **3D Explode** view to verify clean registration across `L0 Background`, `L2 UI`, `L1 Character`, and `L3 Structure Contour`.
5. Never commit copyrighted third-party trading card scans into a public repository; keep private decks in `.gitignore`.
