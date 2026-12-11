<div align="center">

# PrismBinder

**将任意平面视觉化作 2.5D / 3D WebGL HDR 空间光学藏品、立体滚动展墙与私人收藏室**

*卡牌收藏 · 3D 破框潮玩卡 · 品牌服务卡 / VIP 名片 · 展览海报 · 唱片封面 · 艺术微喷*

[![License: MIT](https://img.shields.io/badge/License-MIT-e5b952.svg)](./LICENSE)
[![在线工作台](https://img.shields.io/badge/在线工作台-手机陀螺仪直连-4cc9e0.svg)](https://rogueai2077.github.io/prism-binder/)
[![空间大屏](https://img.shields.io/badge/空间大屏-3D%20破框滚动卡墙-a78bfa.svg)](https://rogueai2077.github.io/prism-binder/showcase.html)
[![WebGL HDR](https://img.shields.io/badge/WebGL%20HDR-34%20种工艺%20%2B%20自由叠闪-c89d3c.svg)](#34-种物理与跨界-webgl-渲染工艺--自由叠加混闪器)
[![Zero Build](https://img.shields.io/badge/零构建-纯静态网页-2f855a.svg)](#快速上手)
[![Agent Skill](https://img.shields.io/badge/多模型通用%20Skill-离线ONNX%20%7C%20OpenAI%20%7C%20Gemini%20%7C%20FLUX-8b7355.svg)](#多模型通用-agent-skill-与零-api-方案)

[English](./README.md) · **简体中文**

<br />

<img src="./docs/demo-loop.gif" alt="PrismBinder 3D 破框空间大屏与 WebGL HDR 渲染引擎演示" width="380" />

</div>

---

**PrismBinder** 可以把任意平面图或透明分层素材，直接渲染成展馆级 **60fps WebGL HDR 2.5D/3D 交互工作台、立体滚动大屏与本地私人收藏室**——**完全不绑死单一 AI 模型**。既能打造你的**卡牌与潮玩私人收藏室**，也同样适用于**品牌私享会员卡、服务文案卡、展览海报与个人摄影纪念砖**。

**零前端构建依赖、零第三方框架、零后端服务器费用**：网页端直接支持**单图 3 秒体验 34 种光学工艺与自由叠闪**；命令行内置 **100% 免费纯 ONNX 本地离线精抠补底**（`BiRefNet + LaMa`，零 API、零 PyTorch）；同时提供**多模型通用 Agent Skill**，无缝兼容 **Gemini Nano Banana 3、OpenAI `gpt-image-1`、FLUX / 通义千问及任意兼容修图接口**。

---

## 独立空间大屏（`showcase.html`）与 6 层 3D 全身破框演示

访问独立 [**空间大屏展示页（`showcase.html`）**](https://rogueai2077.github.io/prism-binder/showcase.html)，体验长焦零畸变 4/5 列暗房滚动卡墙：**12% 物理破框画幅扩展**、滚轮实时驱动 7 层 2.5D 视差、棚拍单卡特写、交互游标轮播以及 12 秒导演合辑（并支持 `?record=1` 纯净无 UI 录制模式，一键出 4:5 与 16:9 宣传样片）。

<div align="center">
  <img src="./docs/showcase-4col-wall.jpg" alt="PrismBinder 长焦零畸变暗房 3D 空间卡墙" width="100%" />
  <br />
  <sub><b>空间大屏卡墙（`showcase.html`）</b> · 30° 长焦零畸变视角，滚轮驱动 7 层 WebGL 视差与实时 3D 破框溢出，100% 原创演示卡组</sub>
</div>

<br />

<div align="center">
  <img src="./docs/showcase-popout-trio.jpg" alt="PrismBinder 6 层全身 3D 软陶破框原创演示系列" width="100%" />
  <br />
  <sub><b>6 层全身 3D 破框原创演示系列</b> · 滑板/星环/发梢与发光体素真实冲出白边卡框 + GPU 实时卡面投影 + 暖金/冷铬刚性金属反光</sub>
</div>

---

### 黑底暖曜石展馆 & 白底美术馆展台（一键切换）

<table>
  <tr>
    <td width="50%"><img src="./docs/hero-showcase.jpg" alt="PrismBinder 黑底暖曜石展馆模式" width="100%" /></td>
    <td width="50%"><img src="./docs/hero-light.jpg" alt="PrismBinder 白底美术馆展台模式" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>黑底曜石展馆</b> · 品牌服务卡 + 拉丝钛金 + 3D 高透亚克力砖</sub></td>
    <td align="center"><sub><b>白底美术馆画廊</b> · 球星卡演示 + 碎冰折 + 3D 高透亚克力砖</sub></td>
  </tr>
</table>

---

## 34 种物理与跨界 WebGL 渲染工艺 + 自由叠加混闪器

基于原生 WebGL 着色器 + **双尺度 RGBM HDR 高斯泛光** + **3–7 层真透视投影与实时投影阴影**，提供精选 12 联与全量 34 种工艺：

<div align="center">
  <img src="./docs/finishes-strip.jpg" alt="PrismBinder 跨界工艺实拍对比" width="100%" />
</div>

| 材质系列 | 内置工艺（共 34 种） |
| --- | --- |
| **经典卡艺（15）** | `经典星云闪` · `满屏爆闪` · `雪花晶闪` · `细针十字星` · `镜面大亮片` · `丝绒猫眼闪` · `冰晶星纹闪` · `射线爆裂闪` · `复古银河点` · `SAR压纹` · `大师球纹` · `水晶碎钻` · `碎冰折` · `漫画银金` · `手绘局光` |
| **奢华金属与折光（10）** | `X-折棋盘格` · `金沙流光` · `螺旋金折` · `银折Prizm` · `液态水银` · `拉丝钛金` · `鎏金浮雕` · `水波浪闪` · `龙鳞碎闪` · `轮廓流光` |
| **艺术、海报与跨界（9）** | `樱吹雪闪` · `螺钿贝母` · `极光丝绸` · `教堂彩窗` · `赛博扫描` · `绵纸压凹` · `厚涂油画` · `水波焦散` · `裸眼纯透` |
| **自由叠加混闪器（Mix-Foil）** | 可在任意基础工艺之上独立开关、自由叠加并调节 **强度 + 尺寸**：`满屏爆闪`、`雪花晶闪`、`细针十字星`、`星云光斑`、`镜面大亮片`、`丝绒猫眼` |

---

## 核心特性

- **独立空间大屏（`showcase.html`）**：支持 4/5 列长焦零畸变暗房滚动卡墙、并发队列控流与断线重试加载（即使用 `python3 -m http.server` 本地直起也绝不掉图）、点击任意卡片秒切单卡棚拍特写与 12 秒导演合辑。
- **每张卡独立保存工艺配方**：每张藏品的材质工艺、自由叠闪组合、正负景深（`-2.5×` 盒内凹陷 ↔ `+2.5×` 破框浮出）、轮廓流光、反光强度、抠出图层透明度、外壳与签名位置均自动按卡独立保存在浏览器本地。
- **刚性锁定金属道具层（`uHeroMetal`）**：专为滑板、星环、兵器、盔甲与徽章设计的同 Z 平面刚性层（`0.000px` 零漂移），着色器逐像素自动区分 **24K 暖金** 与 **冷钢铬镜** 反光质感。
- **锐角海报模式 & 图层微调**：支持按作品独立配置边角圆度（`uCornerRadius`，电影/展览海报零圆角锐边 vs. 卡牌圆角），并提供主体层（支持 >100% 加实防半透）、中景层、前景光效层独立透明度滑杆。
- **黑底 / 白底双主题展馆 & 4 种立体光学外壳**：支持 **无框浮雕**、**3D 高透亚克力砖**（无评级标纯透明玻璃砖，适合海报/会员卡/摄影）、**黑金典藏盒** 与 **经典红白盒**（本地私有藏品亦支持双面定制 2K 盒）。
- **多尺寸 60fps C² 丝滑录片**：内置网页录制器采用 **C² 连续自然三次样条**（零急刹停顿），任选 **`1080×1920`（9:16 抖音/视频号）**、**`1080×1440`（3:4 小红书）**、**`1080×1080`（1:1 朋友圈）**、**`1920×1080`（16:9 横屏）** 与 `7s / 11s / 15s` 时长，可选 180° 翻背展示与暗黑/画廊白底色。
- **100% 本地私人收藏室（`IndexedDB` + JSON 备份）**：点击 **「+ 导入作品」** 可选 **「单图极速体验（零拆层 3 秒上手）」** 或 **「多层专业导入（3–7 层破框 3D）」**，数据完全留在本机浏览器并可随时导出/恢复 JSON 备份。
- **RGB 局部微闪通道 & 手机陀螺仪**：可选 `sparkle` 遮罩层驱动金签/徽章独立微闪；完整兼容 iOS Safari 陀螺仪授权、桌面鼠标跟随与 3D 炸开结构查看。

---

## 快速上手

### 1. 零安装直接体验（工作台 + 空间大屏）
- 打开 [**在线工作台**](https://rogueai2077.github.io/prism-binder/) → 点右上角 **「+ 导入作品」** → 拖入**任意单张原图**即可 3 秒体验 34 种光学工艺、自由叠闪与 60fps 导出；已有透明图层可切 **「多层专业导入」** 解锁完整破框视差与 3D 炸开。
- 打开 [**空间大屏展示**](https://rogueai2077.github.io/prism-binder/showcase.html) 直接滚轮滑动体验 3D 破框立体卡墙，点击任意一张卡即可进入单卡棚拍特写。

### 2. 5 秒本地私有部署（零构建依赖）
```sh
git clone https://github.com/RogueAI2077/prism-binder.git
cd prism-binder
python3 -m http.server 8788
# 浏览器打开 http://127.0.0.1:8788/（工作台）或 http://127.0.0.1:8788/showcase.html（空间大屏）
```

---

## 多模型通用 Agent Skill 与零 API 方案

将仓库内的 [`skill/prism-binder/`](./skill/prism-binder/SKILL.md) 装入 **Antigravity / Claude Code / Codex / Gemini CLI**，按你手头资源自由切换，**不绑死任何一家厂商**：

| 路线 | 后端引擎 | 成本与最适用场景 |
| --- | --- | --- |
| **选项 A · 零 API 本地离线** | `--provider local`（纯 ONNX：`BiRefNet-general` 柔和抠图去溢色 + `LaMa-ONNX` 无缝补底，零 PyTorch） | **100% 免费离线** — 极适合球星卡、展览海报、品牌 VIP 卡、人像摄影、单主体插画（单卡约 20 秒） |
| **选项 B · 多模型语义 AI 精拆** | `--provider gemini`（Nano Banana 3）· `--provider openai`（`gpt-image-1` 原生透明底）· `--provider custom`（FLUX / Qwen / 任意兼容接口） | **BYOK / 免费网页额度** — 适合文字压在主体上的复杂全图卡、3D 破框潮玩卡与手绘签绘卡（可稳拆 4–7 层并补全残缺） |

```sh
# 选项 A：零 API 本地离线精抠补底（免费纯 ONNX，自动通过 uv 运行）
python3 skill/prism-binder/scripts/decompose.py --provider local \
  --source ./my-artwork.png --slug local-demo --finish cracked_ice --register

# 选项 B：自动识别本机 Gemini / OpenAI / 自定义接口（或手动指定 --provider openai | gemini | custom）
python3 skill/prism-binder/scripts/decompose.py --provider auto \
  --source ./my-artwork.png --slug local-art --finish brushed_titanium --register
```

通过 `--register` 入库的私有作品默认写入被 `.gitignore` 忽略的 `assets/local-cards.json`，彻底避免个人或受版权保护的图片误提交到公开仓库。

---

## 版权与合规说明

本开源仓库**仅包含 100% 原创演示作品与 MIT 开源渲染引擎**，不附带任何第三方版权卡牌扫描图、官方卡背或真实评级机构商标/壳体素材；用户通过网页或本地脚本导入的所有个人收藏均严格保存在用户本机。

## 开源协议

[MIT](./LICENSE)
