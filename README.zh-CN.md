<div align="center">

# PrismBinder

**面向 Gemini Nano Banana 3 原生拆层时代的 WebGL HDR 全息电子卡册与实体卡牌渲染工作台**

[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8.svg)](./LICENSE)
[![在线体验](https://img.shields.io/badge/在线体验-手机陀螺仪直连-0ea5e9.svg)](https://rogueai2077.github.io/prism-binder/)
[![WebGL](https://img.shields.io/badge/Renderer-WebGL%20HDR%20Bloom-4f46e5.svg)](#9-种实体卡牌物理渲染工艺)
[![Zero Build](https://img.shields.io/badge/Setup-零构建%20%C2%B7%20纯静态网页-10b981.svg)](#快速上手)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-Antigravity%20%7C%20Codex%20%7C%20Claude%20Code-f59e0b.svg)](#跨平台-agent-skill)

[English](./README.md) · **简体中文**

<br />

<img src="./docs/demo-loop.gif" alt="PrismBinder WebGL HDR 全息卡片与 3D 四层炸开演示" width="440" />

</div>

---

**PrismBinder** 可以把多层透明卡牌素材（例如 **Gemini Nano Banana 3** 一键拆出的原生 RGBA 透明图层），直接渲染成丝滑 **60fps 的 WebGL HDR 全息电子卡册**——全品类覆盖 **球星卡、漫画高罕卡与 TCG 卡牌**，内置 **9 种实体收藏级卡牌物理工艺**（含 *Cracked Ice 碎冰折*、*Superfractor 1/1 螺旋金折*、*漫画银金浮雕*）、**正负双向破框 3D 视差**、**红白/黑金双款评级亚克力壳**、**浏览器本地 `IndexedDB` 持久化保存**、**手机陀螺仪沉浸把玩**、**3D 炸开 4 图层检视**，以及 **一键录制 60fps 竖屏（`1080×1920`）展示样片**。

**零前端构建依赖、零第三方 JS 框架**：拉下仓库 5 秒就能本地运行，或直接部署到 Cloudflare Pages / GitHub Pages，用手机打开即可开启陀螺仪拿在手里晃。

<div align="center">
  <img src="./docs/hero-showcase.jpg" alt="PrismBinder WebGL HDR 工作台界面与电子卡册展示" width="100%" />
</div>

---

## 9 种实体卡牌物理渲染工艺

告别千篇一律的廉价彩虹斜杠激光，PrismBinder 全部基于原生 WebGL 与 **双尺度 RGBM HDR 高斯泛光（Bloom）** 实时渲染 **9 套覆盖球星卡 / 漫画卡 / TCG 的实体卡牌工艺**：

<div align="center">
  <img src="./docs/finishes-strip.jpg" alt="PrismBinder v1.1 四种核心工艺对比：Cracked Ice 碎冰折、Superfractor 1/1 螺旋金折、漫画银金浮雕、SAR 同心压纹" width="100%" />
</div>

| 工艺预设 | 视觉质感特征 | 适用场景 |
| --- | --- | --- |
| **碎冰折** (`cracked_ice`) | 双层高反差金属 Voronoi 碎玻璃折光切面 + 清脆冰晶描边 | 篮球 / 足球球星卡、新秀卡与低编折（`/10`、`/25`） |
| **螺旋金折** (`superfractor`) | 标志性黑胶唱片级同心圆金螺旋纹 + 扫射星芒金折射 | 球星卡顶级 `1 OF 1` 孤品金折、大签折射 |
| **漫画银金** (`manga`) | 冷银色漫画网点金属扫光 + 角色主体暖金浮雕描边 | 黑白分镜背景漫画高罕卡、日系 SEC 珍稀卡 |
| **星云闪** (`cosmos`) | 双层错位视差星点光斑 + 经典复古漩涡环，严格只闪在主体背后 | 经典复古闪卡、星空主题卡 |
| **SAR 压纹** (`sar`) | 全卡同心圆指纹等高线蚀刻纹路 + 各向异性金属拉丝扫光 | 现代全图高罕卡、压纹美术卡 |
| **水晶碎钻** (`crystal`) | GPU 实时 2D Voronoi 多边形冰晶切面，每块切面随倾角独立闪耀 | 水晶、棱镜、冰系与几何风格卡 |
| **鎏金浮雕** (`gold`) | 零彩虹干扰，拉丝香槟金反光 + 暖金色 HDR 轮廓自发光 | 烫金 SP 异画、奢华金边典藏卡 |
| **轮廓流光** (`contour`) | 炫彩 HDR 自发光沿自动提取的结构轮廓线流动 + 背景微晶星芒 | 高张力插画、角色高光特写 |
| **棚拍实卡** (`studio`) | 零人造滤镜，纯双灯柔光箱反射 + 立体悬空阴影 | 展馆级写实鉴赏、无滤镜原画预览 |

---

## 核心功能亮点

- **双向 3D 景深（`-2.5×` ~ `+2.5×`）与 1.48× Overscan 破框**：负值呈经典凹陷光栅卡盒效果；正值让主体角色突破圆角卡框**向前悬浮冲出**，并由 GPU 实时向下方卡面投射方向阴影。
- **互动式电子卡册 & 双款评级展示壳**：网格陈列多张收藏卡、实时切换 **中/英双语界面**、点击卡片 180° 翻转赏析原创金属星盘卡背、任意 5:7 卡一键三态切换评级壳（`关` → `经典红白标` → `奢华黑金标`）。
- **手机陀螺仪 & 沉浸全屏**：完整适配 iOS Safari 手势内授权（`DeviceOrientationEvent.requestPermission()`）、重力加速度计自动兜底、横竖屏方向补偿与沉浸全屏按钮。
- **浏览器拖图导入 + `IndexedDB` 本地持久化（零云端上传）**：点击顶部 **「+ 导入我的图层」**，把 AI Studio 拆好的 `L0 背景`、`L1 透明角色`、`L2 透明卡框/文字` 直接拖进来立刻预览，前端自动 Sobel 提取 `L3 轮廓线稿`，并自动持久化保存在你当前设备的浏览器 `IndexedDB` 中（刷新不丢、支持一键移除、绝不上传任何服务器）。
- **一键录制 60fps 竖屏样片**：自动执行 6 秒电影级运镜（8 字晃卡 → 扫光 → 3D 炸开 4 图层 → 平滑回正），导出 `1080×1920` `.webm` 竖屏视频，方便二次剪辑或分享。
- **版权与隐私优先设计**：用本地脚本 `pack_card.py --register` 入库的私有卡默认写入被 `.gitignore` 忽略的 `assets/local-cards.json`，防止误将私人或第三方受版权保护的图片推送到公开仓库。

---

## 快速上手

### 1. 本地零依赖启动

```bash
git clone https://github.com/RogueAI2077/prism-binder.git
cd prism-binder
python3 -m http.server 8788 --bind 127.0.0.1
```

浏览器打开 `http://127.0.0.1:8788/` 即可交互体验。

### 2. 配合 Google AI Studio 网页版 0 元导入图层

1. 打开 [Google AI Studio — Nano Banana 3](https://aistudio.google.com/prompts/new_chat?model=gemini-nano-banana-3)（设置 `2K`、`Background: Transparent`、`Thinking: High`）。
2. 上传你有权处理的原创或合法素材，提示它拆分成 3 张像素严格对齐的图层：
   - `Layer 0`：去掉主体和文字并无痕补全的背景底图；
   - `Layer 1`：原生透明 RGBA 背景的主体角色；
   - `Layer 2`：合并卡框、标题与文字元素的原生透明 RGBA 层。
3. 直接点网页右上角 **「+ 导入我的图层」** 拖入即可预览，或者用本地脚本持久化写入你的本地卡册：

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

### 3. 可选：Nano Banana 3 API 全自动命令行工作流

如果你已经配置了付费档 Gemini API Key（存放在本机私有路径 `~/.config/gemini-nano-banana/.env`）：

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

### 4. 部署到手机开陀螺仪（需 HTTPS）

iOS Safari 要求在 HTTPS 页面下才能请求陀螺仪权限。可直接一条命令发布到 Cloudflare Pages，或在仓库设置中开启 GitHub Pages（选择 `main` 分支根目录 `/`）：

```bash
npx wrangler pages deploy . --project-name prism-binder
```

### 5. 将录制的 `.webm` 转为 `1080×1920 60fps MP4`

```bash
ffmpeg -i astral-leviathan-crystal-60fps.webm \
  -c:v libx264 -pix_fmt yuv420p -crf 18 -r 60 \
  astral-leviathan-crystal-60fps.mp4
```

---

## 跨平台 Agent Skill

仓库内置了跨平台 Agent Skill（[`skill/prism-binder/SKILL.md`](./skill/prism-binder/SKILL.md)），同时适配 **Google Antigravity**、**OpenAI Codex**、**Claude Code** 与 **Gemini CLI**，可把分层素材自动清洗、生成 Sobel HDR 轮廓线稿并入库到电子卡册。

---

## 验证与测试

```bash
python3 -m unittest discover -s tests -p "verify_*.py"
```

---

## 致谢、开源协议与合规声明

- **MIT 开源协议**：本仓库所有代码、WebGL 着色器、脚本、界面，以及内置的 6 张演示卡（*超能暴扣 #09*、*黄金倒钩 1/1*、*星海船长 SEC*、*赤月九尾*、*星界幻龙*、*鎏金圣刃*）与金属星盘卡背均为 100% 原创作品，采用 [MIT License](./LICENSE) 开源。
- **社区灵感致谢**：本项目为独立编写实现，创作灵感致谢小红书 / B 站创作者 **@乌托邦的香蕉**、**Simey 的 `pokemon-cards-css`**，以及 **@LerSentAI（`LerSent001/holo-card`）**；致谢仅代表对社区创意的认可，不构成隶属或背书关系。
- **非关联与版权合规声明**：PrismBinder 为独立的开源可视化渲染工具，与任何集换式卡牌发行商、评级机构或 AI 模型厂商均无隶属或合作关系。本公开仓库不包含任何受第三方版权保护的卡牌扫描件；请确保你仅处理和公开自己拥有合法权利的图像素材。
