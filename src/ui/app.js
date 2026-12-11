import { BUILTIN_CARDS, CARD_BACK_DEFAULT } from '../data/cards.js?v=2.1';
import { createHoloRenderer, FINISH_MODES } from '../engine/webgl-holo.js?v=2.10';
import { createMotionController } from '../engine/binder-motion.js?v=1.4';
import { recordShowcaseReel, VIDEO_PRESETS } from '../engine/recorder.js?v=2.1';
import {
  loadSavedLocalCards,
  saveLocalCard,
  deleteLocalCard,
  exportLocalVaultJson,
  importLocalVaultJson,
} from './storage.js?v=2.1';

const CURATED_FINISH_IDS = [
  'cosmos',
  'hyper_burst',
  'snowflake_holo',
  'cross_star',
  'big_sequin',
  'cat_eye',
  'frost_lattice',
  'starburst',
  'galaxy_holo',
  'sar',
  'cracked_ice',
  'refractor_x',
];

const MIXER_LAYERS = [
  { key: 'burst',  zh: '满屏爆闪',   en: 'Hyper Burst',  sizeZh: '大小', sizeEn: 'Size',  orb: 'radial-gradient(circle, #ffffff, #38bdf8, #f472b6)', defInt: 0.85, defScl: 1.0 },
  { key: 'snow',   zh: '雪花晶闪',   en: 'Snowflakes',   sizeZh: '大小', sizeEn: 'Size',  orb: 'linear-gradient(135deg, #e0f2fe, #7dd3fc, #ffffff)', defInt: 0.80, defScl: 1.0 },
  { key: 'cross',  zh: '细针十字星', en: 'Cross-Stars',  sizeZh: '大小', sizeEn: 'Size',  orb: 'linear-gradient(135deg, #ffffff, #38bdf8, #f472b6)', defInt: 0.80, defScl: 1.0 },
  { key: 'cosmos', zh: '星云光斑',   en: 'Cosmos Orbs',  sizeZh: '大小', sizeEn: 'Size',  orb: 'linear-gradient(135deg, #38bdf8, #a78bfa, #fde047)', defInt: 0.75, defScl: 1.0 },
  { key: 'sequin', zh: '镜面大亮片', en: 'Sequins',      sizeZh: '大小', sizeEn: 'Size',  orb: 'conic-gradient(#fde047, #67e8f9, #f472b6, #ffffff, #fde047)', defInt: 0.75, defScl: 0.85 },
  { key: 'catEye', zh: '丝绒猫眼',   en: 'Velvet Cat',   sizeZh: '宽窄', sizeEn: 'Width', orb: 'linear-gradient(135deg, #1e293b, #e5b952, #f8fafc, #0f172a)', defInt: 0.70, defScl: 1.0 },
];

const FINISH_ORBS = {
  cosmos: 'linear-gradient(135deg, #38bdf8, #a78bfa, #fde047)',
  hyper_burst: 'radial-gradient(circle, #ffffff, #38bdf8, #f472b6)',
  snowflake_holo: 'linear-gradient(135deg, #e0f2fe, #7dd3fc, #ffffff)',
  frost_lattice: 'linear-gradient(135deg, #bae6fd, #e0f2fe, #818cf8)',
  cross_star: 'linear-gradient(135deg, #ffffff, #38bdf8, #f472b6)',
  cat_eye: 'linear-gradient(135deg, #1e293b, #e5b952, #f8fafc, #0f172a)',
  big_sequin: 'conic-gradient(#fde047, #67e8f9, #f472b6, #ffffff, #fde047)',
  galaxy_holo: 'linear-gradient(135deg, #22d3ee, #c084fc, #facc15)',
  refractor_x: 'repeating-linear-gradient(45deg, #e2e8f0 0 4px, #64748b 4px 8px)',
  gold_shimmer: 'linear-gradient(135deg, #f59e0b, #fef08a, #b45309)',
  cherry_blossom: 'linear-gradient(135deg, #fbcfe8, #f472b6, #fff1f2)',
  sketch_uv: 'linear-gradient(135deg, #f6f1e3, #c4b596)',
  starburst: 'linear-gradient(135deg, #38bdf8, #f472b6, #fde047)',
  sar: 'linear-gradient(135deg, #cbd5e1, #94a3b8, #f8fafc)',
  masterball: 'linear-gradient(135deg, #c084fc, #38bdf8)',
  crystal: 'linear-gradient(135deg, #67e8f9, #e0f2fe, #a5b4fc)',
  cracked_ice: 'linear-gradient(135deg, #f8fafc, #7dd3fc, #cbd5e1)',
  manga: 'linear-gradient(135deg, #e2e8f0 48%, #f59e0b 52%)',
  liquid_chrome: 'linear-gradient(135deg, #ffffff, #64748b, #f1f5f9)',
  brushed_titanium: 'linear-gradient(135deg, #d6d3cb, #8a877f, #efeadd)',
  prizm_silver: 'linear-gradient(135deg, #e2e8f0, #93c5fd, #fbcfe8)',
  superfractor: 'radial-gradient(circle, #fef08a, #d97706, #78350f)',
  gold: 'linear-gradient(135deg, #fef08a, #ca8a04)',
  wave_shimmer: 'linear-gradient(135deg, #38bdf8, #818cf8)',
  dragon_scale: 'linear-gradient(135deg, #34d399, #38bdf8, #a78bfa)',
  contour: 'linear-gradient(135deg, #22d3ee, #f472b6)',
  mother_of_pearl: 'linear-gradient(135deg, #fbcfe8, #a7f3d0, #fef08a, #ddd6fe)',
  aurora_silk: 'linear-gradient(135deg, #2dd4bf, #818cf8, #f9a8d4)',
  stained_glass: 'conic-gradient(#ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ef4444)',
  cyber_scan: 'linear-gradient(135deg, #06b6d4, #0f172a, #f59e0b)',
  velvet_letterpress: 'linear-gradient(135deg, #f5f0e4, #d6cbb8)',
  oil_impasto: 'linear-gradient(135deg, #f59e0b, #dc2626, #2563eb)',
  prism_caustics: 'linear-gradient(135deg, #67e8f9, #0284c7, #e0f2fe)',
  studio: 'linear-gradient(135deg, #f8fafc, #94a3b8)',
};

const I18N = {
  zh: {
    subtitle: '2.5D / 3D 空间藏品展馆与私人卡册',
    importBtn: '+ 导入作品',
    showcaseBtn: '空间大屏 ↗',
    deployBtn: '部署 & Skill',
    themeDark: '黑底',
    themeLight: '白底',
    gyroOff: '陀螺仪',
    gyroOn: '关陀螺仪',
    immersiveEnter: '全屏',
    immersiveExit: '退出全屏',
    tabVault: '卡册选卡',
    tabFinishes: '材质工艺',
    tabFraming: '装裱景深',
    tabExport: '导出视频',
    depthModeLabel: '景深边界模式',
    modeGlassTitle: '卡框内景深（防溢出）',
    modeGlassSub: '全图卡推荐 · 严密裁切卡边',
    modePopTitle: '破框立体浮出',
    modePopSub: '手绘/异形主体破出边框',
    fcatCurated: '精选 12',
    fcatAll: '全部 34',
    fcatTcg: '卡艺',
    fcatMetal: '金属',
    fcatArt: '跨界',
    casingLabel: '立体装裱外壳',
    casingNone: '无框浮雕',
    casingCrystal: '高透亚克力砖',
    casingRed: '经典红白盒',
    casingGold: '黑金典藏盒',
    casingCustom: '定制双面实拍盒',
    ratioLabel: '输出画幅与分辨率（60fps）',
    durLabel: '时长',
    dur7: '7s',
    dur11: '11s 推荐',
    dur15: '15s',
    recBgLabel: '视频底色',
    recBgDark: '暗黑',
    recBgLight: '画廊白',
    recFlipLbl: '包含 180° 翻看背面',
    recMarkLbl: '底部画廊署名',
    exportNote: '采用 C² 连续自然样条运镜，零停顿帧；浏览器本地直出 MP4 / WebM。',
    playPause: '暂停',
    playStart: '自动晃动',
    explodeOn: '3D 炸开',
    explodeOff: '合并图层',
    flipBtn: '翻面',
    resetBtn: '回正',
    recordBtn: '录制 60fps 丝滑样片 (MP4)',
    recording: '正在录制 60fps…',
    depthLabel: '立体景深（负值凹陷 / 正值破框）',
    glowLabel: 'HDR 轮廓流光',
    foilLabel: '工艺反光强度',
    layerOpTitle: '抠出图层透明度',
    layerOpResetBtn: '重置',
    opCharLabel: '主体层（>100% 加实）',
    opMidLabel: '中景 / 云环层',
    opAccLabel: '前景光效 / 签名',
    binderTitle: '收藏室与私人卡册',
    searchPh: '搜索作品或工艺…',
    exportVaultBtn: '导出备份',
    importVaultLbl: '恢复备份',
    vcatAll: '全部',
    vcatBrand: '品牌服务卡',
    vcatPoster: '海报艺术',
    vcatCards: '卡牌收藏',
    vcatLocal: '本地私藏',
    localTag: '本地私藏',
    vaultEmpty: '当前筛选下暂无作品 — 点右上角「+ 导入作品」把你的分层图加入本地卡册。',
    stageHint: '悬停或拖动转卡 · 点击翻看背面 · 手机打开支持陀螺仪',
    importTitle: '导入作品到私人卡册',
    importDesc: '所有图片 100% 存储在你当前浏览器的本地 IndexedDB，绝不上传服务器，刷新不丢失且可随时导出 JSON 备份。',
    modeSingle: '单图极速体验（零拆层）',
    modeLayered: '多层专业导入（破框 3D）',
    hintSingle: '拖进任意单图即可立刻体验 34 种光学工艺、3D 亚克力砖与 60fps 导出；想做破框 3D 炸开可切「多层专业导入」。',
    hintLayered: '上传由本地 ONNX 脚本、OpenAI gpt-image-1、Nano Banana 3 或 FLUX 拆出的透明图层，解锁完整破框视差与 3D 炸开。',
    importSingle: '作品原图 (必选 · 支持 PNG / JPG / WebP)',
    importName: '作品名称',
    importSub: '副标题 / 服务文案',
    importCat: '作品分类',
    importBadge: '角标 / 编号',
    importCase: '默认装裱外壳',
    importBg: 'L0 背景底图 (必选)',
    importChar: 'L1 透明主体层 (必选)',
    importUi: 'L2 透明文字/边框 (必选)',
    importBack: '自定义背面图 (可选)',
    importStruct: 'L3 轮廓流光线稿 (可选·留空自动提取)',
    importCancel: '取消',
    importSubmit: '保存到本地卡册并预览',
    deployTitle: '本地部署 & 多模型通用 Skill 指南',
    deployDesc: '不绑死单一 AI！100% 纯静态前端 + 多引擎 Agent Skill：支持零 API 本地离线精抠补底，也支持 OpenAI、Gemini 及任意兼容图像编辑模型。',
    doneDeployBtn: '知道了',
    gyroHttps: '陀螺仪需要 HTTPS 页面（手机打开 GitHub Pages 链接即可启用）',
    gyroUnavailable: '当前桌面设备无陀螺仪，直接拖动鼠标即可旋转',
    gyroDenied: '未获得手机陀螺仪权限，请在 Safari 设置中允许动作与方向访问',
    gyroActive: '陀螺仪已启用 · 倾斜手机把玩藏品',
    gyroNoData: '未收到传感器数据，桌面端请直接拖动或悬停体验',
    savedLocal: '已保存到本地浏览器卡册（仅存本机，刷新不丢失）',
    copied: '已复制到剪贴板',
    vaultEmptyExport: '当前浏览器还没有手动导入的本地作品可导出',
    vaultExported: '已导出本地卡册 JSON 备份',
    legend: ['← L0 补全背景', 'L2 边框文案', 'L1 破框主体', 'L3 HDR 轮廓线 →'],
  },
  en: {
    subtitle: '2.5D / 3D Spatial Collectible Gallery & Vault',
    importBtn: '+ Import',
    showcaseBtn: 'Showcase ↗',
    deployBtn: 'Deploy & Skill',
    themeDark: 'Dark',
    themeLight: 'Light',
    gyroOff: 'Gyro',
    gyroOn: 'Gyro On',
    immersiveEnter: 'Fullscreen',
    immersiveExit: 'Exit',
    tabVault: 'Vault',
    tabFinishes: 'Finishes',
    tabFraming: 'Casing & Depth',
    tabExport: 'Export',
    depthModeLabel: 'Parallax Boundary',
    modeGlassTitle: 'Inside Frame (No Overflow)',
    modeGlassSub: 'Full-art glass box · crisp edges',
    modePopTitle: 'Pop-Out Breakout',
    modePopSub: 'Custom art breaks card edge',
    fcatCurated: 'Curated 12',
    fcatAll: 'All 34',
    fcatTcg: 'Cards',
    fcatMetal: 'Metals',
    fcatArt: 'Art',
    casingLabel: '3D Optical Casing',
    casingNone: 'Frameless',
    casingCrystal: 'Crystal Block',
    casingRed: 'Classic Slab',
    casingGold: 'Obsidian Slab',
    casingCustom: 'Custom 2K Case',
    ratioLabel: 'Aspect Ratio & Resolution (60fps)',
    durLabel: 'Duration',
    dur7: '7s',
    dur11: '11s Ideal',
    dur15: '15s',
    recBgLabel: 'Backdrop',
    recBgDark: 'Obsidian',
    recBgLight: 'Gallery White',
    recFlipLbl: 'Include 180° Back Flip',
    recMarkLbl: 'Gallery Footer',
    exportNote: 'Unified C²-continuous natural spline motion (zero stalls) exported directly as MP4 / WebM.',
    playPause: 'Pause',
    playStart: 'Auto Sway',
    explodeOn: '3D Explode',
    explodeOff: 'Merge',
    flipBtn: 'Flip',
    resetBtn: 'Reset',
    recordBtn: 'Record 60fps Silky Reel (MP4)',
    recording: 'Recording 60fps…',
    depthLabel: 'Signed Depth (-Recessed / +Pop-Out)',
    glowLabel: 'HDR Contour Glow',
    foilLabel: 'Foil Reflectance',
    layerOpTitle: 'Cutout Layer Opacity',
    layerOpResetBtn: 'Reset',
    opCharLabel: 'Subject (>100% Solidify)',
    opMidLabel: 'Mid / Clouds & Rings',
    opAccLabel: 'Front Accents / Sig',
    binderTitle: 'Spatial Gallery & Personal Vault',
    searchPh: 'Search works or finishes…',
    exportVaultBtn: 'Export JSON',
    importVaultLbl: 'Restore JSON',
    vcatAll: 'All',
    vcatBrand: 'Brand & VIP',
    vcatPoster: 'Posters',
    vcatCards: 'Cards',
    vcatLocal: 'Local Vault',
    localTag: 'LOCAL',
    vaultEmpty: 'No matching works — click "+ Import Work" to add your layered artwork locally.',
    stageHint: 'Hover or drag to tilt · Click to flip · Phone gyroscope ready',
    importTitle: 'Import Work to Local Vault',
    importDesc: 'All files stay 100% inside your local browser IndexedDB — never uploaded, persisted across reloads, exportable as JSON.',
    modeSingle: 'Quick Single Image (0-API)',
    modeLayered: 'Multi-Layer Pro (3D Breakout)',
    hintSingle: 'Drop any single image to try all 34 WebGL finishes, 3D Crystal Block & 60fps video instantly; switch to Multi-Layer for pop-out breakout.',
    hintLayered: 'Upload transparent RGBA layers from our zero-API Local ONNX CLI, OpenAI gpt-image-1, Nano Banana 3, or FLUX for true pop-out parallax.',
    importSingle: 'Source Artwork (Required · PNG / JPG / WebP)',
    importName: 'Title',
    importSub: 'Subtitle / Service Copy',
    importCat: 'Category',
    importBadge: 'Badge / Edition',
    importCase: 'Default Casing',
    importBg: 'L0 Background (Required)',
    importChar: 'L1 Transparent Subject (Required)',
    importUi: 'L2 Transparent Frame/Copy (Required)',
    importBack: 'Custom Back Image (Optional)',
    importStruct: 'L3 Structure Contour (Optional)',
    importCancel: 'Cancel',
    importSubmit: 'Save to Local Vault',
    deployTitle: 'Local Deploy & Universal Multi-Model Skill',
    deployDesc: 'Zero vendor lock-in: 100% static WebGL vault + model-agnostic Agent Skill supporting Zero-API Local ONNX, OpenAI gpt-image-1, Gemini Nano Banana 3 & custom APIs.',
    doneDeployBtn: 'Got it',
    gyroHttps: 'Phone gyroscope requires HTTPS (open the GitHub Pages URL on your phone).',
    gyroUnavailable: 'No orientation sensor on this device — drag or hover to tilt.',
    gyroDenied: 'Motion permission denied. Allow Motion & Orientation in Safari settings.',
    gyroActive: 'Gyroscope active · Tilt your phone to inspect',
    gyroNoData: 'No sensor stream detected; drag or hover to tilt.',
    savedLocal: 'Saved locally in your browser vault (zero cloud upload)',
    copied: 'Copied to clipboard',
    vaultEmptyExport: 'No browser-imported local works to export yet',
    vaultExported: 'Exported local vault JSON backup',
    legend: ['← L0 Background', 'L2 Frame & Copy', 'L1 Breakout Subject', 'L3 HDR Contour →'],
  },
};

let lang = 'zh';
let importMode = 'single';
let cards = [];
let activeCard = null;
let renderer = null;
let motion = null;

const CARD_PREFS_STORAGE_KEY = 'prism-binder-card-prefs-v1';

function createDefaultMix() {
  return {
    burst:  { on: false, intensity: 0.85, scale: 1.0 },
    snow:   { on: false, intensity: 0.80, scale: 1.0 },
    cross:  { on: false, intensity: 0.80, scale: 1.0 },
    cosmos: { on: false, intensity: 0.75, scale: 1.0 },
    sequin: { on: false, intensity: 0.75, scale: 0.85 },
    catEye: { on: false, intensity: 0.70, scale: 1.0 },
  };
}

function cloneMix(src) {
  const base = createDefaultMix();
  if (!src || typeof src !== 'object') return base;
  for (const key of Object.keys(base)) {
    const it = src[key];
    if (it && typeof it === 'object') {
      base[key] = {
        on: Boolean(it.on),
        intensity: Number.isFinite(Number(it.intensity)) ? Number(it.intensity) : base[key].intensity,
        scale: Number.isFinite(Number(it.scale)) ? Number(it.scale) : base[key].scale,
      };
    }
  }
  return base;
}

function getDefaultCardState(card) {
  let slabMode = 'none';
  if (typeof card?.defaultSlab === 'string') slabMode = card.defaultSlab;
  else if (card?.defaultSlab) slabMode = 'red';
  return {
    finishId: card?.defaultFinish || 'cosmos',
    depth: card?.defaultDepth ?? 1.35,
    glow: card?.defaultGlow ?? 0.65,
    foil: card?.defaultFoil ?? 1.0,
    slabMode,
    sigPos: card?.artistSig ? (card.defaultSigPos || 'off') : 'off',
    mix: createDefaultMix(),
    layerAlpha: { char: 1.0, mid: 1.0, accent: 1.0 },
  };
}

const cardPrefsMap = new Map();

function loadAllCardPrefs() {
  try {
    const raw = localStorage.getItem(CARD_PREFS_STORAGE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== 'object') return;
    for (const [id, pref] of Object.entries(obj)) {
      if (pref && typeof pref === 'object') cardPrefsMap.set(id, pref);
    }
  } catch {
    // Ignore malformed or blocked storage
  }
}

let persistTimer = null;
function flushCardPrefsToStorage() {
  try {
    const out = {};
    for (const [id, pref] of cardPrefsMap.entries()) out[id] = pref;
    localStorage.setItem(CARD_PREFS_STORAGE_KEY, JSON.stringify(out));
  } catch {
    // Ignore storage quota errors
  }
}

function saveActiveCardPrefs(immediate = false) {
  if (!activeCard) return;
  const snapshot = {
    finishId: settings.finishId,
    depth: Number(settings.depth),
    glow: Number(settings.glow),
    foil: Number(settings.foil),
    slabMode: settings.slabMode,
    sigPos: settings.sigPos,
    mix: cloneMix(settings.mix),
    layerAlpha: {
      char: Number(settings.layerAlpha.char),
      mid: Number(settings.layerAlpha.mid),
      accent: Number(settings.layerAlpha.accent),
    },
  };
  const wasSaved = cardPrefsMap.has(activeCard.id);
  cardPrefsMap.set(activeCard.id, snapshot);
  updateCardPrefUi();
  if (!wasSaved) renderBinderGrid();
  if (immediate) {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    flushCardPrefsToStorage();
  } else {
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
      persistTimer = null;
      flushCardPrefsToStorage();
    }, 120);
  }
}

function updateCardPrefUi() {
  const hasSaved = Boolean(activeCard && cardPrefsMap.has(activeCard.id));
  if (dom.cardPrefStatus) {
    dom.cardPrefStatus.dataset.saved = String(hasSaved);
    dom.cardPrefStatus.textContent = hasSaved
      ? (lang === 'zh' ? '✓ 已独立保存' : '✓ Saved')
      : (lang === 'zh' ? '每卡独立保存' : 'Per-card save');
  }
  if (dom.cardPrefResetBtn) {
    dom.cardPrefResetBtn.hidden = !hasSaved;
    dom.cardPrefResetBtn.textContent = lang === 'zh' ? '恢复默认' : 'Reset';
  }
}

const settings = {
  theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  finishId: 'brushed_titanium',
  finishCat: 'curated',
  vaultCat: 'all',
  vaultQuery: '',
  depth: 1.35,
  glow: 0.45,
  foil: 1.0,
  slabMode: 'crystal',
  sigPos: 'off',
  explodeTarget: 0,
  explodeCurrent: 0,
  recPreset: '9:16',
  recDuration: 11,
  recBg: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  recording: false,
  mix: createDefaultMix(),
  layerAlpha: { char: 1.0, mid: 1.0, accent: 1.0 },
};

const dom = {
  shell: document.getElementById('appShell'),
  subtitle: document.getElementById('brandSub'),
  langBtn: document.getElementById('langBtn'),
  importBtn: document.getElementById('importBtn'),
  showcaseBtn: document.getElementById('showcaseBtn'),
  deployBtn: document.getElementById('deployBtn'),
  themeDarkBtn: document.getElementById('themeDarkBtn'),
  themeLightBtn: document.getElementById('themeLightBtn'),
  stage: document.getElementById('stageCard'),
  cardRig: document.getElementById('cardRig'),
  customSlab3d: document.getElementById('customSlab3d'),
  customSlabImg: document.getElementById('customSlabImg'),
  customSlabBackImg: document.getElementById('customSlabBackImg'),
  sigPosBtn: document.getElementById('sigPosBtn'),
  artistSigOverlay: document.getElementById('artistSigOverlay'),
  artistSigImg: document.getElementById('artistSigImg'),
  artistSigName: document.getElementById('artistSigName'),
  artistSigSub: document.getElementById('artistSigSub'),
  slabBackGrade: document.getElementById('slabBackGrade'),
  slabBackCert: document.getElementById('slabBackCert'),
  canvas: document.getElementById('holoCanvas'),
  backImg: document.getElementById('backImg'),
  stageHint: document.getElementById('stageHint'),
  stagePill: document.getElementById('stagePill'),
  explodeLegend: document.getElementById('explodeLegend'),
  gyroBtn: document.getElementById('gyroBtn'),
  immersiveBtn: document.getElementById('immersiveBtn'),
  slabTopLeft: document.getElementById('slabTopLeft'),
  slabSubLeft: document.getElementById('slabSubLeft'),
  slabTopRight: document.getElementById('slabTopRight'),
  slabGrade: document.getElementById('slabGrade'),
  slabCert: document.getElementById('slabCert'),
  cardName: document.getElementById('cardName'),
  cardSet: document.getElementById('cardSet'),
  cardRarity: document.getElementById('cardRarity'),
  cardPrefStatus: document.getElementById('cardPrefStatus'),
  cardPrefResetBtn: document.getElementById('cardPrefResetBtn'),
  inspectorTablist: document.getElementById('inspectorTablist'),
  tabVault: document.getElementById('tabVault'),
  tabFinishes: document.getElementById('tabFinishes'),
  tabFraming: document.getElementById('tabFraming'),
  tabExport: document.getElementById('tabExport'),
  depthModeLabel: document.getElementById('depthModeLabel'),
  depthModeRow: document.getElementById('depthModeRow'),
  modeGlassBtn: document.getElementById('modeGlassBtn'),
  modePopBtn: document.getElementById('modePopBtn'),
  modeGlassTitle: document.getElementById('modeGlassTitle'),
  modeGlassSub: document.getElementById('modeGlassSub'),
  modePopTitle: document.getElementById('modePopTitle'),
  modePopSub: document.getElementById('modePopSub'),
  finishCatRow: document.getElementById('finishCatRow'),
  finishGrid: document.getElementById('finishGrid'),
  mixTitle: document.getElementById('mixTitle'),
  mixBadge: document.getElementById('mixBadge'),
  mixHint: document.getElementById('mixHint'),
  mixPureBtn: document.getElementById('mixPureBtn'),
  mixRandomBtn: document.getElementById('mixRandomBtn'),
  mixClearBtn: document.getElementById('mixClearBtn'),
  foilMixerList: document.getElementById('foilMixerList'),
  casingLabel: document.getElementById('casingLabel'),
  casingGrid: document.getElementById('casingGrid'),
  ratioLabel: document.getElementById('ratioLabel'),
  ratioGrid: document.getElementById('ratioGrid'),
  durLabel: document.getElementById('durLabel'),
  durRow: document.getElementById('durRow'),
  recBgLabel: document.getElementById('recBgLabel'),
  recBgRow: document.getElementById('recBgRow'),
  recFlipChk: document.getElementById('recFlipChk'),
  recMarkChk: document.getElementById('recMarkChk'),
  recFlipLbl: document.getElementById('recFlipLbl'),
  recMarkLbl: document.getElementById('recMarkLbl'),
  exportNote: document.getElementById('exportNote'),
  playBtn: document.getElementById('playBtn'),
  explodeBtn: document.getElementById('explodeBtn'),
  flipBtn: document.getElementById('flipBtn'),
  resetBtn: document.getElementById('resetBtn'),
  recordBtn: document.getElementById('recordBtn'),
  depthLabel: document.getElementById('depthLabel'),
  glowLabel: document.getElementById('glowLabel'),
  foilLabel: document.getElementById('foilLabel'),
  depthSlider: document.getElementById('depthSlider'),
  glowSlider: document.getElementById('glowSlider'),
  foilSlider: document.getElementById('foilSlider'),
  depthOut: document.getElementById('depthOut'),
  glowOut: document.getElementById('glowOut'),
  foilOut: document.getElementById('foilOut'),
  layerOpTitle: document.getElementById('layerOpTitle'),
  layerOpResetBtn: document.getElementById('layerOpResetBtn'),
  opCharRow: document.getElementById('opCharRow'),
  opMidRow: document.getElementById('opMidRow'),
  opAccRow: document.getElementById('opAccRow'),
  opCharLabel: document.getElementById('opCharLabel'),
  opMidLabel: document.getElementById('opMidLabel'),
  opAccLabel: document.getElementById('opAccLabel'),
  opCharSlider: document.getElementById('opCharSlider'),
  opMidSlider: document.getElementById('opMidSlider'),
  opAccSlider: document.getElementById('opAccSlider'),
  opCharOut: document.getElementById('opCharOut'),
  opMidOut: document.getElementById('opMidOut'),
  opAccOut: document.getElementById('opAccOut'),
  binderTitle: document.getElementById('binderTitle'),
  vaultCount: document.getElementById('vaultCount'),
  vaultSearch: document.getElementById('vaultSearch'),
  vaultFilterRow: document.getElementById('vaultFilterRow'),
  exportVaultBtn: document.getElementById('exportVaultBtn'),
  importVaultLbl: document.getElementById('importVaultLbl'),
  importVaultFile: document.getElementById('importVaultFile'),
  binderGrid: document.getElementById('binderGrid'),
  statusToast: document.getElementById('statusToast'),
  importDialog: document.getElementById('importDialog'),
  importForm: document.getElementById('importForm'),
  closeImportBtn: document.getElementById('closeImportBtn'),
  cancelImportBtn: document.getElementById('cancelImportBtn'),
  importTitle: document.getElementById('importTitle'),
  importDesc: document.getElementById('importDesc'),
  importNameLabel: document.getElementById('importNameLabel'),
  importSubLabel: document.getElementById('importSubLabel'),
  importCatLabel: document.getElementById('importCatLabel'),
  importBadgeLabel: document.getElementById('importBadgeLabel'),
  importCaseLabel: document.getElementById('importCaseLabel'),
  importBgLabel: document.getElementById('importBgLabel'),
  importCharLabel: document.getElementById('importCharLabel'),
  importUiLabel: document.getElementById('importUiLabel'),
  importBackLabel: document.getElementById('importBackLabel'),
  importStructLabel: document.getElementById('importStructLabel'),
  importSubmitBtn: document.getElementById('importSubmitBtn'),
  deployDialog: document.getElementById('deployDialog'),
  deployTitle: document.getElementById('deployTitle'),
  deployDesc: document.getElementById('deployDesc'),
  closeDeployBtn: document.getElementById('closeDeployBtn'),
  doneDeployBtn: document.getElementById('doneDeployBtn'),
  deployVaultStats: document.getElementById('deployVaultStats'),
};

function t(key) {
  return I18N[lang][key] ?? key;
}

function getFinishIndex(id) {
  return FINISH_MODES.find((f) => f.id === id)?.index ?? 0;
}

function applySlabClasses() {
  const isCustom = settings.slabMode === 'custom' && Boolean(activeCard?.slabImage);
  const isCrystal = !isCustom && settings.slabMode === 'crystal';
  const isGraded = !isCustom && !isCrystal && settings.slabMode !== 'none';
  const isPoster = activeCard?.category === 'poster' || (typeof activeCard?.cornerRadius === 'number' && activeCard.cornerRadius < 0.01);
  dom.cardRig.classList.toggle('is-poster', isPoster);
  dom.cardRig.classList.toggle('has-custom-slab', isCustom);
  dom.cardRig.classList.toggle('has-crystal-block', isCrystal);
  dom.cardRig.classList.toggle('has-slab', isGraded);
  dom.cardRig.classList.toggle('slab-black-gold', isGraded && settings.slabMode === 'black-gold');
}

function applyTheme(nextTheme) {
  settings.theme = nextTheme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = settings.theme;
  try {
    localStorage.setItem('prism-binder-theme', settings.theme);
  } catch {}
  if (dom.themeDarkBtn) dom.themeDarkBtn.setAttribute('aria-pressed', String(settings.theme === 'dark'));
  if (dom.themeLightBtn) dom.themeLightBtn.setAttribute('aria-pressed', String(settings.theme === 'light'));
}

function renderFinishes() {
  let list;
  if (settings.finishCat === 'curated') {
    list = CURATED_FINISH_IDS.map((id) => FINISH_MODES.find((f) => f.id === id)).filter(Boolean);
    if (!list.some((f) => f.id === settings.finishId)) {
      const cur = FINISH_MODES.find((f) => f.id === settings.finishId);
      if (cur) list = [cur, ...list.slice(0, 7)];
    }
  } else if (settings.finishCat === 'all') {
    list = FINISH_MODES;
  } else {
    list = FINISH_MODES.filter((f) => f.cat === settings.finishCat);
  }

  dom.finishGrid.innerHTML = list
    .map(
      (f) =>
        `<button type="button" class="swatch-btn" data-finish="${f.id}" data-active="${
          settings.finishId === f.id
        }"><span class="swatch-orb" style="background:${FINISH_ORBS[f.id] || '#94a3b8'}" aria-hidden="true"></span><span class="swatch-label">${
          lang === 'zh' ? f.zh : f.en
        }</span></button>`
    )
    .join('');

  for (const btn of dom.finishCatRow.querySelectorAll('[data-fcat]')) {
    const c = btn.dataset.fcat;
    btn.dataset.active = String(settings.finishCat === c);
    const map = { curated: 'fcatCurated', all: 'fcatAll', tcg: 'fcatTcg', metal: 'fcatMetal', art: 'fcatArt' };
    btn.textContent = t(map[c]);
  }
}

function renderCasings() {
  const options = [
    { id: 'none', label: t('casingNone') },
    { id: 'crystal', label: t('casingCrystal') },
    { id: 'black-gold', label: t('casingGold') },
    { id: 'red', label: t('casingRed') },
  ];
  if (activeCard?.slabImage) {
    options.unshift({ id: 'custom', label: t('casingCustom') });
  }
  dom.casingGrid.innerHTML = options
    .map(
      (o) =>
        `<button type="button" class="btn btn-sm" data-casing="${o.id}" data-active="${
          settings.slabMode === o.id
        }">${o.label}</button>`
    )
    .join('');
}

function renderVideoPresets() {
  dom.ratioGrid.innerHTML = VIDEO_PRESETS.map((p) => {
    const label = lang === 'zh' ? p.zh : p.en;
    const [head, dim] = label.split(' · ');
    return `<button type="button" class="ratio-card" data-preset="${p.id}" data-active="${
      settings.recPreset === p.id
    }"><strong>${head}</strong><span>${dim}</span></button>`;
  }).join('');

  for (const btn of dom.durRow.querySelectorAll('[data-dur]')) {
    const d = Number(btn.dataset.dur);
    btn.dataset.active = String(settings.recDuration === d);
    btn.textContent = t(`dur${d}`);
  }
  if (dom.recBgRow) {
    for (const btn of dom.recBgRow.querySelectorAll('[data-recbg]')) {
      const v = btn.dataset.recbg;
      btn.dataset.active = String(settings.recBg === v);
      btn.textContent = v === 'light' ? t('recBgLight') : t('recBgDark');
    }
  }
}

function updateLabels() {
  dom.subtitle.textContent = t('subtitle');
  dom.importBtn.textContent = t('importBtn');
  if (dom.showcaseBtn) dom.showcaseBtn.textContent = t('showcaseBtn');
  dom.deployBtn.textContent = t('deployBtn');
  if (dom.themeDarkBtn) dom.themeDarkBtn.textContent = t('themeDark');
  if (dom.themeLightBtn) dom.themeLightBtn.textContent = t('themeLight');
  dom.langBtn.textContent = lang === 'zh' ? 'EN' : '中文';
  dom.gyroBtn.textContent = motion?.state.gyroEnabled ? t('gyroOn') : t('gyroOff');
  dom.immersiveBtn.textContent = document.body.classList.contains('is-immersive')
    ? t('immersiveExit')
    : t('immersiveEnter');

  if (dom.tabVault) dom.tabVault.textContent = t('tabVault');
  dom.tabFinishes.textContent = t('tabFinishes');
  dom.tabFraming.textContent = t('tabFraming');
  dom.tabExport.textContent = t('tabExport');
  if (dom.depthModeLabel) dom.depthModeLabel.textContent = t('depthModeLabel');
  if (dom.modeGlassTitle) dom.modeGlassTitle.textContent = t('modeGlassTitle');
  if (dom.modeGlassSub) dom.modeGlassSub.textContent = t('modeGlassSub');
  if (dom.modePopTitle) dom.modePopTitle.textContent = t('modePopTitle');
  if (dom.modePopSub) dom.modePopSub.textContent = t('modePopSub');
  dom.casingLabel.textContent = t('casingLabel');
  dom.ratioLabel.textContent = t('ratioLabel');
  dom.durLabel.textContent = t('durLabel');
  if (dom.recBgLabel) dom.recBgLabel.textContent = t('recBgLabel');
  dom.recFlipLbl.textContent = t('recFlipLbl');
  dom.recMarkLbl.textContent = t('recMarkLbl');
  dom.exportNote.textContent = t('exportNote');

  dom.playBtn.textContent = motion?.state.autoPlay ? t('playPause') : t('playStart');
  dom.explodeBtn.textContent = settings.explodeTarget > 0.5 ? t('explodeOff') : t('explodeOn');
  dom.flipBtn.textContent = t('flipBtn');
  dom.resetBtn.textContent = t('resetBtn');
  dom.recordBtn.textContent = settings.recording ? t('recording') : t('recordBtn');

  dom.depthLabel.textContent = t('depthLabel');
  dom.glowLabel.textContent = t('glowLabel');
  dom.foilLabel.textContent = t('foilLabel');
  if (dom.layerOpTitle) dom.layerOpTitle.textContent = t('layerOpTitle');
  if (dom.layerOpResetBtn) dom.layerOpResetBtn.textContent = t('layerOpResetBtn');
  if (dom.opCharLabel) dom.opCharLabel.textContent = t('opCharLabel');
  if (dom.opMidLabel) dom.opMidLabel.textContent = t('opMidLabel');
  if (dom.opAccLabel) dom.opAccLabel.textContent = t('opAccLabel');

  dom.binderTitle.textContent = t('binderTitle');
  dom.vaultSearch.placeholder = t('searchPh');
  dom.exportVaultBtn.textContent = t('exportVaultBtn');
  dom.importVaultLbl.textContent = t('importVaultLbl');

  for (const btn of dom.vaultFilterRow.querySelectorAll('[data-vcat]')) {
    const c = btn.dataset.vcat;
    btn.dataset.active = String(settings.vaultCat === c);
    const map = { all: 'vcatAll', brand: 'vcatBrand', poster: 'vcatPoster', cards: 'vcatCards', local: 'vcatLocal' };
    btn.textContent = t(map[c]);
  }

  dom.stageHint.textContent = t('stageHint');
  dom.importTitle.textContent = t('importTitle');
  dom.importDesc.textContent = t('importDesc');
  const mSingle = document.getElementById('modeSingleBtn');
  const mLayered = document.getElementById('modeLayeredBtn');
  const mHint = document.getElementById('importModeHint');
  const sLbl = document.getElementById('importSingleLabel');
  const bsLbl = document.getElementById('importBackSingleLabel');
  if (mSingle) mSingle.textContent = t('modeSingle');
  if (mLayered) mLayered.textContent = t('modeLayered');
  if (mHint) mHint.textContent = t(importMode === 'single' ? 'hintSingle' : 'hintLayered');
  if (sLbl) sLbl.textContent = t('importSingle');
  if (bsLbl) bsLbl.textContent = t('importBack');
  dom.importNameLabel.textContent = t('importName');
  dom.importSubLabel.textContent = t('importSub');
  dom.importCatLabel.textContent = t('importCat');
  dom.importBadgeLabel.textContent = t('importBadge');
  dom.importCaseLabel.textContent = t('importCase');
  dom.importBgLabel.textContent = t('importBg');
  dom.importCharLabel.textContent = t('importChar');
  dom.importUiLabel.textContent = t('importUi');
  dom.importBackLabel.textContent = t('importBack');
  dom.importStructLabel.textContent = t('importStruct');
  dom.cancelImportBtn.textContent = t('importCancel');
  dom.importSubmitBtn.textContent = t('importSubmit');
  dom.deployTitle.textContent = t('deployTitle');
  dom.deployDesc.textContent = t('deployDesc');
  dom.doneDeployBtn.textContent = t('doneDeployBtn');

  if (dom.sigPosBtn && activeCard?.artistSig) {
    const posText =
      lang === 'zh'
        ? { off: '画师签名：关', top: '画师签名：顶部', left: '画师签名：左上', right: '画师签名：右上' }[settings.sigPos]
        : { off: 'Sig: Off', top: 'Sig: Top', left: 'Sig: Top-L', right: 'Sig: Top-R' }[settings.sigPos];
    dom.sigPosBtn.textContent = posText;
  }

  dom.explodeLegend.innerHTML = t('legend')
    .map((chip) => `<span class="legend-tag">${chip}</span>`)
    .join('');

  renderFinishes();
  renderFoilMixer();
  renderCasings();
  renderVideoPresets();
  updateCardPrefUi();

  if (activeCard) {
    dom.cardName.textContent = lang === 'zh' ? activeCard.nameZh : activeCard.nameEn;
    dom.cardSet.textContent = lang === 'zh' ? activeCard.setZh : activeCard.setEn;
    dom.cardRarity.textContent = activeCard.rarity;
    const fObj = FINISH_MODES.find((f) => f.id === settings.finishId) || FINISH_MODES[0];
    const mixCount = Object.values(settings.mix).filter((m) => m.on && m.intensity > 0.01).length;
    const mixSuffix = mixCount > 0 ? (lang === 'zh' ? ` + ${mixCount}层混闪` : ` + ${mixCount} Mix`) : '';
    dom.stagePill.textContent = `${lang === 'zh' ? activeCard.nameZh : activeCard.nameEn} · ${
      lang === 'zh' ? fObj.zh : fObj.en
    }${mixSuffix}`;
  }
  renderBinderGrid();
}

function buildMixUniforms() {
  const m = settings.mix;
  return {
    burstInt:  m.burst.on  ? m.burst.intensity  : 0,
    snowInt:   m.snow.on   ? m.snow.intensity   : 0,
    crossInt:  m.cross.on  ? m.cross.intensity  : 0,
    cosmosInt: m.cosmos.on ? m.cosmos.intensity : 0,
    catEyeInt: m.catEye.on ? m.catEye.intensity : 0,
    sequinInt: m.sequin.on ? m.sequin.intensity : 0,
    burstScl:  m.burst.scale,
    snowScl:   m.snow.scale,
    crossScl:  m.cross.scale,
    cosmosScl: m.cosmos.scale,
    catEyeScl: m.catEye.scale,
    sequinScl: m.sequin.scale,
  };
}

function updateMixHeader() {
  const activeCount = Object.values(settings.mix).filter((m) => m.on && m.intensity > 0.01).length;
  if (dom.mixTitle) dom.mixTitle.textContent = lang === 'zh' ? '自由混闪叠加' : 'Custom Foil Stacker';
  if (dom.mixHint) {
    dom.mixHint.textContent =
      lang === 'zh'
        ? '勾选任意多层可自由叠加，并独立调每层的「强度」与「大小」'
        : 'Stack any layers & tune each Intensity and Scale independently';
  }
  if (dom.mixPureBtn) dom.mixPureBtn.textContent = lang === 'zh' ? '纯底叠加' : 'Pure Base';
  if (dom.mixRandomBtn) dom.mixRandomBtn.textContent = lang === 'zh' ? '随机混搭' : 'Random Mix';
  if (dom.mixClearBtn) dom.mixClearBtn.textContent = lang === 'zh' ? '清空' : 'Clear';
  if (dom.mixBadge) {
    dom.mixBadge.textContent = lang === 'zh' ? `叠加 ${activeCount} 层` : `${activeCount} Active`;
    dom.mixBadge.dataset.active = String(activeCount > 0);
  }
  if (activeCard && dom.stagePill) {
    const fObj = FINISH_MODES.find((f) => f.id === settings.finishId) || FINISH_MODES[0];
    const mixSuffix = activeCount > 0 ? (lang === 'zh' ? ` + ${activeCount}层混闪` : ` + ${activeCount} Mix`) : '';
    dom.stagePill.textContent = `${lang === 'zh' ? activeCard.nameZh : activeCard.nameEn} · ${
      lang === 'zh' ? fObj.zh : fObj.en
    }${mixSuffix}`;
  }
}

function renderFoilMixer() {
  if (!dom.foilMixerList) return;
  updateMixHeader();
  dom.foilMixerList.innerHTML = MIXER_LAYERS.map((layer) => {
    const st = settings.mix[layer.key];
    const lbl = lang === 'zh' ? layer.zh : layer.en;
    const intLbl = lang === 'zh' ? '强度' : 'Int';
    const sclLbl = lang === 'zh' ? layer.sizeZh : layer.sizeEn;
    const pct = Math.round(st.intensity * 100);
    const sclTxt = `${st.scale.toFixed(2)}×`;
    return `
      <div class="mixer-row" data-mix-key="${layer.key}" data-on="${st.on ? 'true' : 'false'}">
        <div class="mixer-row-head">
          <button type="button" class="mixer-toggle" data-mix-toggle="${layer.key}">
            <span class="mixer-check" aria-hidden="true">✓</span>
            <span class="mixer-orb" style="background:${layer.orb}" aria-hidden="true"></span>
            <span>${lbl}</span>
          </button>
          <span class="mixer-state-pill" data-mix-state="${layer.key}">${st.on ? `${pct}% · ${sclTxt}` : (lang === 'zh' ? '未开启' : 'Off')}</span>
        </div>
        <div class="mixer-sliders">
          <label class="mixer-mini">
            <div class="mixer-mini-head"><span>${intLbl}</span><output data-mix-int-out="${layer.key}">${pct}%</output></div>
            <input type="range" min="0" max="1.5" step="0.05" value="${st.intensity.toFixed(2)}" data-mix-int="${layer.key}" />
          </label>
          <label class="mixer-mini">
            <div class="mixer-mini-head"><span>${sclLbl}</span><output data-mix-scl-out="${layer.key}">${sclTxt}</output></div>
            <input type="range" min="0.4" max="2.2" step="0.05" value="${st.scale.toFixed(2)}" data-mix-scl="${layer.key}" />
          </label>
        </div>
      </div>`;
  }).join('');
}

function getFilteredCards() {
  const q = settings.vaultQuery.trim().toLowerCase();
  return cards.filter((c) => {
    const isLocal = Boolean(c.isUserSaved || c.isLocalDisk);
    const cat = c.category || (isLocal ? 'local' : 'cards');
    if (settings.vaultCat === 'local' && !isLocal) return false;
    if (settings.vaultCat !== 'all' && settings.vaultCat !== 'local' && cat !== settings.vaultCat) return false;
    if (!q) return true;
    const hay = `${c.nameZh} ${c.nameEn} ${c.setZh} ${c.setEn} ${c.rarity} ${c.defaultFinish || ''}`.toLowerCase();
    return hay.includes(q);
  });
}

function renderBinderGrid() {
  const visibleCards = getFilteredCards();
  const userCount = cards.filter((c) => c.isUserSaved).length;
  dom.vaultCount.textContent =
    lang === 'zh' ? `${visibleCards.length} / ${cards.length} 件藏品` : `${visibleCards.length} / ${cards.length} items`;
  if (dom.deployVaultStats) {
    dom.deployVaultStats.textContent =
      lang === 'zh'
        ? `当前浏览器本地藏品：${userCount} 件（支持随时导出 JSON 备份）`
        : `Browser IndexedDB vault: ${userCount} saved work(s) (JSON export ready)`;
  }

  if (!visibleCards.length) {
    dom.binderGrid.innerHTML = `<div class="vault-empty">${t('vaultEmpty')}</div>`;
    return;
  }

  dom.binderGrid.innerHTML = visibleCards
    .map(
      (c) => `
      <div class="binder-slot" role="button" tabindex="0" data-card-id="${c.id}" data-selected="${
        activeCard?.id === c.id
      }">
        ${
          c.isUserSaved
            ? `<button type="button" class="binder-slot-del" data-del-id="${c.id}" aria-label="Delete local item">✕</button>`
            : ''
        }
        <div class="binder-thumb">
          ${c.isUserSaved || c.isLocalDisk ? `<span class="binder-tag-local">${t('localTag')}</span>` : ''}
          ${cardPrefsMap.has(c.id) ? `<span class="binder-tag-tuned" title="${lang === 'zh' ? '已保存本卡专属工艺配置' : 'Custom per-card recipe saved'}" aria-hidden="true"></span>` : ''}
          <img src="${c.thumb}" alt="${lang === 'zh' ? c.nameZh : c.nameEn}" loading="lazy" />
        </div>
        <div class="binder-slot-meta">
          <strong>${lang === 'zh' ? c.nameZh : c.nameEn}</strong>
          <span>${c.rarity} · ${lang === 'zh' ? c.setZh : c.setEn}</span>
        </div>
      </div>`
    )
    .join('');
}

async function selectCard(card) {
  activeCard = card;
  const def = getDefaultCardState(card);
  const saved = cardPrefsMap.get(card.id);

  settings.finishId = saved?.finishId ?? def.finishId;
  settings.depth = Number.isFinite(Number(saved?.depth)) ? Number(saved.depth) : def.depth;
  settings.glow = Number.isFinite(Number(saved?.glow)) ? Number(saved.glow) : def.glow;
  settings.foil = Number.isFinite(Number(saved?.foil)) ? Number(saved.foil) : def.foil;
  settings.slabMode = typeof saved?.slabMode === 'string' ? saved.slabMode : def.slabMode;
  if (settings.slabMode === 'custom' && !card.slabImage) settings.slabMode = def.slabMode;
  settings.mix = saved?.mix ? cloneMix(saved.mix) : createDefaultMix();
  const savedAlpha = saved?.layerAlpha;
  settings.layerAlpha = savedAlpha
    ? {
        char: Number.isFinite(Number(savedAlpha.char)) ? Number(savedAlpha.char) : 1.0,
        mid: Number.isFinite(Number(savedAlpha.mid)) ? Number(savedAlpha.mid) : 1.0,
        accent: Number.isFinite(Number(savedAlpha.accent)) ? Number(savedAlpha.accent) : 1.0,
      }
    : { char: 1.0, mid: 1.0, accent: 1.0 };
  settings.explodeTarget = 0;
  settings.explodeCurrent = 0;

  dom.depthSlider.value = String(settings.depth);
  dom.glowSlider.value = String(settings.glow);
  dom.foilSlider.value = String(settings.foil);
  if (dom.opCharSlider) dom.opCharSlider.value = String(settings.layerAlpha.char);
  if (dom.opMidSlider) dom.opMidSlider.value = String(settings.layerAlpha.mid);
  if (dom.opAccSlider) dom.opAccSlider.value = String(settings.layerAlpha.accent);
  const ly = card.layers || {};
  if (dom.opMidRow) dom.opMidRow.hidden = !(ly.midBg || ly.foreBase);
  if (dom.opAccRow) dom.opAccRow.hidden = !ly.frontAccent;
  syncSliderReadouts();

  applySlabClasses();
  dom.cardRig.classList.remove('is-exploded');
  dom.explodeLegend.dataset.visible = 'false';

  const g = card.gradeLabel || {};
  dom.slabTopLeft.textContent = g.topLeft || '2026 PRISM BINDER';
  dom.slabSubLeft.textContent = g.subLeft || card.nameEn.toUpperCase();
  dom.slabTopRight.textContent = g.topRight || '#001';
  dom.slabGrade.textContent = g.grade || 'PRISM 10';
  dom.slabCert.textContent = g.cert || 'PB-CUSTOM';
  if (dom.slabBackGrade) dom.slabBackGrade.textContent = g.grade || 'PRISM 10';
  if (dom.slabBackCert) dom.slabBackCert.textContent = g.cert || 'PB-CUSTOM';
  dom.backImg.src = card.back || CARD_BACK_DEFAULT;

  if (card.slabImage && dom.customSlabImg) {
    const sg = card.slabGeom || { left: '-14.8148%', top: '-43.6508%', width: '129.6296%', height: '152.1164%' };
    if (dom.customSlab3d) Object.assign(dom.customSlab3d.style, sg);
    dom.customSlabImg.src = card.slabImage;
    if (dom.customSlabBackImg) {
      dom.customSlabBackImg.src = card.slabBackImage || card.slabImage;
    }
  } else {
    dom.customSlabImg?.removeAttribute('src');
    dom.customSlabBackImg?.removeAttribute('src');
  }

  if (card.artistSig && dom.sigPosBtn && dom.artistSigOverlay) {
    dom.sigPosBtn.style.display = 'inline-flex';
    dom.artistSigImg.src = card.artistSig;
    dom.artistSigName.textContent = card.artistName || 'Featured Artist';
    dom.artistSigSub.textContent = card.artistSub || 'Featured Artist';
    settings.sigPos = typeof saved?.sigPos === 'string' ? saved.sigPos : def.sigPos;
    dom.artistSigOverlay.dataset.pos = settings.sigPos;
  } else if (dom.sigPosBtn && dom.artistSigOverlay) {
    dom.sigPosBtn.style.display = 'none';
    settings.sigPos = 'off';
    dom.artistSigOverlay.dataset.pos = 'off';
  }

  updateLabels();
  await renderer.setLayers(card.layers);
  dirty = true;
  wake();
}

function syncSliderReadouts() {
  const d = Number(settings.depth);
  dom.depthOut.textContent = (d > 0 ? '+' : '') + d.toFixed(2) + '×';
  dom.glowOut.textContent = Number(settings.glow).toFixed(2) + '×';
  dom.foilOut.textContent = Math.round(Number(settings.foil) * 100) + '%';
  if (dom.opCharOut) dom.opCharOut.textContent = Math.round(settings.layerAlpha.char * 100) + '%';
  if (dom.opMidOut) dom.opMidOut.textContent = Math.round(settings.layerAlpha.mid * 100) + '%';
  if (dom.opAccOut) dom.opAccOut.textContent = Math.round(settings.layerAlpha.accent * 100) + '%';
  if (dom.layerOpResetBtn) {
    const mod =
      Math.abs(settings.layerAlpha.char - 1) > 0.01 ||
      Math.abs(settings.layerAlpha.mid - 1) > 0.01 ||
      Math.abs(settings.layerAlpha.accent - 1) > 0.01;
    dom.layerOpResetBtn.style.opacity = mod ? '1' : '0.45';
  }
  if (dom.modeGlassBtn && dom.modePopBtn) {
    const isGlass = d <= 0;
    dom.modeGlassBtn.dataset.active = String(isGlass);
    dom.modePopBtn.dataset.active = String(!isGlass);
  }
}

let rafId = null;
let visible = true;
let dirty = true;
let lastRx = 999;
let lastRy = 999;
let lastExp = -1;

function paint(rx, ry, frontVisible) {
  dom.cardRig.style.transform = `rotateX(${rx.toFixed(4)}deg) rotateY(${ry.toFixed(4)}deg)`;
  const backSheen = 50 + Math.sin(((ry - 180) * Math.PI) / 180) * 65;
  dom.cardRig.style.setProperty('--back-sheen', `${backSheen.toFixed(2)}%`);
  const edgeSheen = 50 + Math.sin(((rx * 2.1 + ry * 0.9) * Math.PI) / 180) * 38;
  dom.cardRig.style.setProperty('--slab-edge-sheen', `${edgeSheen.toFixed(2)}%`);
  dom.cardRig.classList.toggle('is-exploded', settings.explodeCurrent > 0.03);
  dom.explodeLegend.dataset.visible = settings.explodeCurrent > 0.25 ? 'true' : 'false';

  if (
    frontVisible &&
    (dirty ||
      Math.abs(rx - lastRx) > 0.001 ||
      Math.abs(ry - lastRy) > 0.001 ||
      Math.abs(settings.explodeCurrent - lastExp) > 0.0005)
  ) {
    renderer.render({
      rx,
      ry,
      depth: settings.depth,
      glow: settings.glow,
      foil: settings.foil,
      finishIndex: getFinishIndex(settings.finishId),
      explode: settings.explodeCurrent,
      midOverUi: Boolean(activeCard?.midOverUi),
      heroMetalOver: Boolean(activeCard?.heroMetalOver),
      cornerRadius: typeof activeCard?.cornerRadius === 'number'
        ? activeCard.cornerRadius
        : (activeCard?.category === 'poster' ? 0.001 : 0.044),
      mix: buildMixUniforms(),
      layerAlpha: [settings.layerAlpha.char, settings.layerAlpha.mid, settings.layerAlpha.accent],
    });
    dirty = false;
    lastRx = rx;
    lastRy = ry;
    lastExp = settings.explodeCurrent;
  }
}

function loop() {
  rafId = null;
  if (!visible) return;
  if (!settings.recording) {
    settings.explodeCurrent += (settings.explodeTarget - settings.explodeCurrent) * 0.14;
    if (Math.abs(settings.explodeTarget - settings.explodeCurrent) < 0.002) {
      settings.explodeCurrent = settings.explodeTarget;
    }
  }
  const keepMoving = motion.step() || Math.abs(settings.explodeTarget - settings.explodeCurrent) > 0.002 || dirty;
  if (keepMoving) rafId = requestAnimationFrame(loop);
}

function wake() {
  if (visible && !rafId) rafId = requestAnimationFrame(loop);
}

function bindLightDismissFallback(dialog) {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  const outside = (e) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (e) => {
    pressedOutside = outside(e);
  });
  dialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && outside(e)) dialog.close();
  });
}

function initTabs() {
  const tabs = Array.from(dom.inspectorTablist.querySelectorAll('[role="tab"]'));
  const panels = tabs.map((tab) => document.getElementById(tab.dataset.panel));

  function activateTab(targetTab, focusTab = false) {
    tabs.forEach((tab, idx) => {
      const active = tab === targetTab;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      const panel = panels[idx];
      if (active) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', 'until-found');
      }
    });
    targetTab.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
    if (focusTab) targetTab.focus();
  }

  tabs.forEach((tab, idx) => {
    tab.tabIndex = idx === 0 ? 0 : -1;
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', (e) => {
      let nextIdx = null;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      if (nextIdx !== null) {
        e.preventDefault();
        activateTab(tabs[nextIdx], true);
      }
    });
  });

  panels.forEach((panel, idx) => {
    panel.addEventListener('beforematch', () => activateTab(tabs[idx]));
  });
}

async function init() {
  renderer = await createHoloRenderer(dom.canvas);
  motion = createMotionController({
    cardEl: dom.cardRig,
    stageEl: dom.stage,
    onChange: ({ rx, ry, frontVisible }) => paint(rx, ry, frontVisible),
    onFlip: () => wake(),
  });

  initTabs();
  loadAllCardPrefs();
  applyTheme(settings.theme);

  dom.themeDarkBtn?.addEventListener('click', () => {
    applyTheme('dark');
    settings.recBg = 'dark';
    renderVideoPresets();
  });
  dom.themeLightBtn?.addEventListener('click', () => {
    applyTheme('light');
    settings.recBg = 'light';
    renderVideoPresets();
  });

  const savedLocal = await loadSavedLocalCards();
  let diskLocal = [];
  try {
    const res = await fetch(`./assets/local-cards.json?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json)) {
        diskLocal = json.map((item) => ({ ...item, isLocalDisk: true, category: item.category || 'cards' }));
      }
    }
  } catch {
    // Public deployments do not ship git-ignored local-cards.json
  }
  cards = [...savedLocal, ...diskLocal, ...BUILTIN_CARDS];

  // Default to the first public or local item
  await selectCard(cards[0]);

  dom.stage.addEventListener('pointerdown', wake);
  dom.stage.addEventListener('pointermove', wake);
  dom.cardRig.addEventListener('keydown', wake);

  dom.langBtn.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    updateLabels();
  });

  // Finish category filter
  dom.finishCatRow.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fcat]');
    if (!btn) return;
    settings.finishCat = btn.dataset.fcat;
    renderFinishes();
  });

  // Reset current card's saved per-card recipe back to factory defaults
  dom.cardPrefResetBtn?.addEventListener('click', async () => {
    if (!activeCard) return;
    cardPrefsMap.delete(activeCard.id);
    flushCardPrefsToStorage();
    await selectCard(activeCard);
    dom.statusToast.textContent =
      lang === 'zh' ? '已恢复当前卡片默认效果配置' : 'Restored default settings for this card';
  });

  // Finish selection
  dom.finishGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-finish]');
    if (!btn) return;
    settings.finishId = btn.dataset.finish;
    saveActiveCardPrefs(true);
    dirty = true;
    updateLabels();
    wake();
  });

  // Custom Free Stackable Foil Mixer interactions (Toggle + Live Intensity & Scale sliders!)
  dom.foilMixerList?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-mix-toggle]');
    if (!btn) return;
    const key = btn.dataset.mixToggle;
    const st = settings.mix[key];
    if (!st) return;
    st.on = !st.on;
    if (st.on && st.intensity < 0.05) st.intensity = 0.75;
    saveActiveCardPrefs(true);
    dirty = true;
    renderFoilMixer();
    wake();
  });

  dom.foilMixerList?.addEventListener('input', (e) => {
    const intKey = e.target.dataset?.mixInt;
    const sclKey = e.target.dataset?.mixScl;
    const key = intKey || sclKey;
    if (!key || !settings.mix[key]) return;
    const st = settings.mix[key];
    if (intKey) {
      st.intensity = Number(e.target.value);
      st.on = st.intensity > 0.01;
    } else if (sclKey) {
      st.scale = Number(e.target.value);
      if (!st.on) {
        st.on = true;
        if (st.intensity < 0.05) st.intensity = 0.75;
      }
    }
    const row = dom.foilMixerList.querySelector(`[data-mix-key="${key}"]`);
    if (row) row.dataset.on = st.on ? 'true' : 'false';
    const intOut = dom.foilMixerList.querySelector(`[data-mix-int-out="${key}"]`);
    const sclOut = dom.foilMixerList.querySelector(`[data-mix-scl-out="${key}"]`);
    const stOut = dom.foilMixerList.querySelector(`[data-mix-state="${key}"]`);
    const pct = Math.round(st.intensity * 100);
    const sclTxt = `${st.scale.toFixed(2)}×`;
    if (intOut) intOut.textContent = `${pct}%`;
    if (sclOut) sclOut.textContent = sclTxt;
    if (stOut) stOut.textContent = st.on ? `${pct}% · ${sclTxt}` : (lang === 'zh' ? '未开启' : 'Off');
    updateMixHeader();
    saveActiveCardPrefs(false);
    dirty = true;
    wake();
  });

  dom.mixPureBtn?.addEventListener('click', () => {
    settings.finishId = 'studio';
    const anyOn = Object.values(settings.mix).some((m) => m.on && m.intensity > 0.01);
    if (!anyOn) {
      settings.mix.burst.on = true;
      settings.mix.burst.intensity = 0.85;
      settings.mix.snow.on = true;
      settings.mix.snow.intensity = 0.75;
    }
    saveActiveCardPrefs(true);
    dirty = true;
    updateLabels();
    wake();
  });

  dom.mixRandomBtn?.addEventListener('click', () => {
    // Switch to clean pure base and randomly stack 2–3 harmonious collector layers with random intensity & size!
    settings.finishId = 'studio';
    const keys = MIXER_LAYERS.map((l) => l.key);
    keys.forEach((k) => { settings.mix[k].on = false; });
    const shuffled = [...keys].sort(() => Math.random() - 0.5);
    const pickCount = 2 + Math.floor(Math.random() * 2); // 2 or 3 layers
    shuffled.slice(0, pickCount).forEach((k) => {
      settings.mix[k].on = true;
      settings.mix[k].intensity = Math.round((0.55 + Math.random() * 0.65) * 20) / 20;
      settings.mix[k].scale = Math.round((0.65 + Math.random() * 0.85) * 20) / 20;
    });
    saveActiveCardPrefs(true);
    dirty = true;
    updateLabels();
    wake();
  });

  dom.mixClearBtn?.addEventListener('click', () => {
    Object.values(settings.mix).forEach((m) => { m.on = false; });
    saveActiveCardPrefs(true);
    dirty = true;
    renderFoilMixer();
    wake();
  });

  // Depth mode quick switch (Inside Frame Glass Box vs Pop-Out)
  dom.depthModeRow?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dmode]');
    if (!btn) return;
    const isGlass = btn.dataset.dmode === 'glass';
    const mag = Math.max(1.15, Math.min(2.0, Math.abs(Number(settings.depth)) || 1.55));
    settings.depth = isGlass ? -mag : mag;
    dom.depthSlider.value = String(settings.depth);
    syncSliderReadouts();
    saveActiveCardPrefs(true);
    dirty = true;
    wake();
  });

  // Casing selection
  dom.casingGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-casing]');
    if (!btn) return;
    settings.slabMode = btn.dataset.casing;
    applySlabClasses();
    renderCasings();
    saveActiveCardPrefs(true);
    wake();
  });

  // Video preset & duration selection
  dom.ratioGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-preset]');
    if (!btn) return;
    settings.recPreset = btn.dataset.preset;
    renderVideoPresets();
  });
  dom.durRow.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dur]');
    if (!btn) return;
    settings.recDuration = Number(btn.dataset.dur);
    renderVideoPresets();
  });
  dom.recBgRow?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-recbg]');
    if (!btn) return;
    settings.recBg = btn.dataset.recbg;
    renderVideoPresets();
  });

  // Binder grid selection & delete
  dom.binderGrid.addEventListener('click', async (e) => {
    const delBtn = e.target.closest('[data-del-id]');
    if (delBtn) {
      e.stopPropagation();
      const delId = delBtn.dataset.delId;
      await deleteLocalCard(delId);
      cards = cards.filter((c) => c.id !== delId);
      if (activeCard?.id === delId && cards.length) await selectCard(cards[0]);
      else renderBinderGrid();
      return;
    }
    const slot = e.target.closest('[data-card-id]');
    if (!slot) return;
    const found = cards.find((c) => c.id === slot.dataset.cardId);
    if (found) await selectCard(found);
  });
  dom.binderGrid.addEventListener('keydown', async (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const slot = e.target.closest('[data-card-id]');
    if (!slot) return;
    e.preventDefault();
    const found = cards.find((c) => c.id === slot.dataset.cardId);
    if (found) await selectCard(found);
  });

  // Vault filter & search
  dom.vaultFilterRow.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-vcat]');
    if (!btn) return;
    settings.vaultCat = btn.dataset.vcat;
    updateLabels();
  });
  dom.vaultSearch.addEventListener('input', () => {
    settings.vaultQuery = dom.vaultSearch.value;
    renderBinderGrid();
  });

  // Vault JSON export / restore
  dom.exportVaultBtn.addEventListener('click', async () => {
    const userCount = cards.filter((c) => c.isUserSaved).length;
    if (!userCount) {
      dom.statusToast.textContent = t('vaultEmptyExport');
      return;
    }
    const json = await exportLocalVaultJson();
    if (!json) return;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prism-binder-vault-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    dom.statusToast.textContent = t('vaultExported');
  });

  dom.importVaultFile.addEventListener('change', async () => {
    const file = dom.importVaultFile.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const count = await importLocalVaultJson(text);
      const freshSaved = await loadSavedLocalCards();
      const nonUser = cards.filter((c) => !c.isUserSaved);
      cards = [...freshSaved, ...nonUser];
      if (freshSaved.length) await selectCard(freshSaved[0]);
      else renderBinderGrid();
      dom.statusToast.textContent =
        lang === 'zh' ? `已从备份恢复 ${count} 件本地藏品` : `Restored ${count} local work(s) from backup`;
    } catch (err) {
      dom.statusToast.textContent = String(err.message || err);
    } finally {
      dom.importVaultFile.value = '';
    }
  });

  // Quick studio buttons
  dom.playBtn.addEventListener('click', () => {
    motion.setAutoPlay(!motion.state.autoPlay);
    updateLabels();
    wake();
  });

  dom.explodeBtn.addEventListener('click', () => {
    settings.explodeTarget = settings.explodeTarget > 0.5 ? 0 : 1;
    updateLabels();
    wake();
  });

  dom.flipBtn.addEventListener('click', () => {
    motion.flip();
    wake();
  });

  dom.resetBtn.addEventListener('click', () => {
    settings.explodeTarget = 0;
    motion.resetView();
    updateLabels();
    wake();
  });

  if (dom.sigPosBtn) {
    dom.sigPosBtn.addEventListener('click', () => {
      const cycle = ['off', 'top', 'left', 'right'];
      settings.sigPos = cycle[(cycle.indexOf(settings.sigPos) + 1) % cycle.length];
      if (dom.artistSigOverlay) dom.artistSigOverlay.dataset.pos = settings.sigPos;
      saveActiveCardPrefs(true);
      updateLabels();
    });
  }

  dom.gyroBtn.addEventListener('click', async () => {
    await motion.toggleGyro((code) => {
      const map = {
        gyro_https_required: t('gyroHttps'),
        gyro_unavailable: t('gyroUnavailable'),
        gyro_denied: t('gyroDenied'),
        gyro_active: t('gyroActive'),
        gyro_no_data: t('gyroNoData'),
        gyro_off: '',
      };
      dom.statusToast.textContent = map[code] || '';
    });
    updateLabels();
    wake();
  });

  dom.immersiveBtn.addEventListener('click', () => {
    document.body.classList.toggle('is-immersive');
    updateLabels();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('is-immersive')) {
      document.body.classList.remove('is-immersive');
      updateLabels();
    }
  });

  dom.depthSlider.addEventListener('input', () => {
    settings.depth = Number(dom.depthSlider.value);
    syncSliderReadouts();
    saveActiveCardPrefs(false);
    dirty = true;
    wake();
  });
  dom.glowSlider.addEventListener('input', () => {
    settings.glow = Number(dom.glowSlider.value);
    syncSliderReadouts();
    saveActiveCardPrefs(false);
    dirty = true;
    wake();
  });
  dom.foilSlider.addEventListener('input', () => {
    settings.foil = Number(dom.foilSlider.value);
    syncSliderReadouts();
    saveActiveCardPrefs(false);
    dirty = true;
    wake();
  });

  const bindLayerOp = (el, key) => {
    if (!el) return;
    el.addEventListener('input', () => {
      settings.layerAlpha[key] = Number(el.value);
      syncSliderReadouts();
      saveActiveCardPrefs(false);
      dirty = true;
      wake();
    });
  };
  bindLayerOp(dom.opCharSlider, 'char');
  bindLayerOp(dom.opMidSlider, 'mid');
  bindLayerOp(dom.opAccSlider, 'accent');
  dom.layerOpResetBtn?.addEventListener('click', () => {
    settings.layerAlpha = { char: 1.0, mid: 1.0, accent: 1.0 };
    if (dom.opCharSlider) dom.opCharSlider.value = '1';
    if (dom.opMidSlider) dom.opMidSlider.value = '1';
    if (dom.opAccSlider) dom.opAccSlider.value = '1';
    syncSliderReadouts();
    saveActiveCardPrefs(true);
    dirty = true;
    wake();
  });

  // Multi-Aspect 60fps C² Showcase Recorder
  dom.recordBtn.addEventListener('click', async () => {
    if (settings.recording) return;
    settings.recording = true;
    dom.recordBtn.dataset.recording = 'true';
    updateLabels();
    wake();
    try {
      const res = await recordShowcaseReel({
        sourceCanvas: dom.canvas,
        backImage: dom.backImg,
        motion,
        getSettings: () => ({ explode: settings.explodeTarget > 0.5 }),
        setExplode: (v) => {
          settings.explodeCurrent = v;
          dirty = true;
        },
        onProgress: (p) => {
          dom.statusToast.textContent = `${t('recording')} ${Math.round(p * 100)}%`;
        },
        presetId: settings.recPreset,
        durationSec: settings.recDuration,
        includeFlip: Boolean(dom.recFlipChk?.checked),
        showWatermark: Boolean(dom.recMarkChk?.checked),
        backdrop: settings.recBg,
        cardTitle: lang === 'zh' ? activeCard.nameEn || activeCard.nameZh : activeCard.nameEn,
        filename: `${activeCard.id}-${settings.finishId}.mp4`,
      });
      dom.statusToast.textContent =
        lang === 'zh'
          ? `60fps 样片已导出 (${res.width}×${res.height} · ${res.filename})`
          : `60fps reel exported (${res.width}×${res.height} · ${res.filename})`;
    } catch (err) {
      dom.statusToast.textContent = String(err.message || err);
    } finally {
      settings.recording = false;
      dom.recordBtn.dataset.recording = 'false';
      updateLabels();
      wake();
    }
  });

  // Native <dialog> modals
  bindLightDismissFallback(dom.importDialog);
  bindLightDismissFallback(dom.deployDialog);

  dom.importBtn.addEventListener('click', () => dom.importDialog.showModal());
  dom.closeImportBtn.addEventListener('click', () => dom.importDialog.close());
  dom.cancelImportBtn.addEventListener('click', () => dom.importDialog.close());

  dom.deployBtn.addEventListener('click', () => dom.deployDialog.showModal());
  dom.closeDeployBtn.addEventListener('click', () => dom.deployDialog.close());
  dom.doneDeployBtn.addEventListener('click', () => dom.deployDialog.close());

  // 1-click Copy buttons inside Local Deploy & Skill Hub
  dom.deployDialog.addEventListener('click', async (e) => {
    const btn = e.target.closest('.copy-btn');
    if (!btn) return;
    const text = btn.dataset.copy || '';
    try {
      await navigator.clipboard.writeText(text);
      const prev = btn.textContent;
      btn.textContent = lang === 'zh' ? '✓ 已复制' : '✓ Copied';
      dom.statusToast.textContent = t('copied');
      setTimeout(() => {
        btn.textContent = prev;
      }, 1600);
    } catch {
      dom.statusToast.textContent = text;
    }
  });

  // Import Mode Switcher (Quick Single-Image 0-API vs Multi-Layer Pro)
  const importModeRow = document.getElementById('importModeRow');
  const singleImportGrid = document.getElementById('singleImportGrid');
  const layeredImportGrid = document.getElementById('layeredImportGrid');
  const fileSingleInput = document.getElementById('fileSingle');
  const fileBgInput = document.getElementById('fileBg');
  const fileCharInput = document.getElementById('fileChar');
  const fileUiInput = document.getElementById('fileUi');

  function setImportMode(mode) {
    importMode = mode === 'layered' ? 'layered' : 'single';
    importModeRow?.querySelectorAll('[data-imode]').forEach((b) => {
      b.dataset.active = String(b.dataset.imode === importMode);
    });
    if (singleImportGrid) singleImportGrid.hidden = importMode !== 'single';
    if (layeredImportGrid) layeredImportGrid.hidden = importMode !== 'layered';
    if (fileSingleInput) fileSingleInput.required = importMode === 'single';
    if (fileBgInput) fileBgInput.required = importMode === 'layered';
    if (fileCharInput) fileCharInput.required = importMode === 'layered';
    if (fileUiInput) fileUiInput.required = importMode === 'layered';
    const mHint = document.getElementById('importModeHint');
    if (mHint) mHint.textContent = t(importMode === 'single' ? 'hintSingle' : 'hintLayered');
  }

  importModeRow?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-imode]');
    if (btn) setImportMode(btn.dataset.imode);
  });
  setImportMode('single');

  function makeEmptyPngBlob() {
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 2;
    return new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/png'));
  }

  async function deriveSingleStructureBlob(file) {
    const bmp = await createImageBitmap(file);
    const maxW = 640;
    const scale = Math.min(1, maxW / Math.max(1, bmp.width));
    const w = Math.max(2, Math.round(bmp.width * scale));
    const h = Math.max(2, Math.round(bmp.height * scale));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    const src = ctx.getImageData(0, 0, w, h).data;
    const out = ctx.createImageData(w, h);
    const d = out.data;
    const lum = (x, y) => {
      const i = (y * w + x) * 4;
      return (0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]) / 255;
    };
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const gx = lum(x + 1, y) - lum(x - 1, y);
        const gy = lum(x, y + 1) - lum(x, y - 1);
        const edge = Math.min(1, Math.max(0, (Math.hypot(gx, gy) - 0.16) * 2.4));
        const i = (y * w + x) * 4;
        d[i] = 255; d[i + 1] = 255; d[i + 2] = 255;
        d[i + 3] = Math.round(edge * 220);
      }
    }
    ctx.putImageData(out, 0, 0);
    return new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/png'));
  }

  dom.importForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    let bgFile, chFile, uiFile, backFile, stFile;
    const isSingleQuick = importMode === 'single';

    if (isSingleQuick) {
      const singleFile = fileSingleInput?.files[0];
      if (!singleFile) return;
      bgFile = singleFile;
      const emptyBlob = await makeEmptyPngBlob();
      chFile = emptyBlob;
      uiFile = emptyBlob;
      backFile = document.getElementById('fileBackSingle')?.files[0] || null;
      stFile = await deriveSingleStructureBlob(singleFile).catch(() => null);
    } else {
      bgFile = fileBgInput?.files[0];
      chFile = fileCharInput?.files[0];
      uiFile = fileUiInput?.files[0];
      backFile = document.getElementById('fileBack')?.files[0] || null;
      stFile = document.getElementById('fileStruct')?.files[0] || null;
      if (!bgFile || !chFile || !uiFile) return;
    }

    const title = document.getElementById('inputCardName').value.trim() || 'My Spatial Work';
    const subCopy =
      document.getElementById('inputCardSub').value.trim() ||
      (lang === 'zh'
        ? isSingleQuick ? '单图极速导入 · 100% 浏览器私藏' : '多层立体藏品 · 100% 浏览器私藏'
        : isSingleQuick ? 'Quick Single-Image Vault · 100% Local' : 'Layered Spatial Vault · 100% Local');
    const category = document.getElementById('inputCardCat').value || 'local';
    const rarity = document.getElementById('inputCardRarity').value.trim() || 'LOCAL';
    const defaultSlab = document.getElementById('inputCardSlab').value || 'crystal';

    const id = `local-${Date.now()}`;
    const meta = {
      id,
      category,
      nameZh: title,
      nameEn: title,
      setZh: subCopy,
      setEn: subCopy,
      rarity,
      gradeLabel: {
        topLeft: 'PERSONAL ARCHIVE',
        subLeft: title.toUpperCase(),
        topRight: rarity,
        grade: 'ARCHIVE',
        cert: id.slice(-6).toUpperCase(),
      },
      defaultFinish: settings.finishId,
      defaultDepth: isSingleQuick ? 0.0 : 1.35,
      defaultGlow: isSingleQuick ? 0.25 : 0.45,
      defaultSlab,
    };
    const blobs = {
      bg: bgFile,
      character: chFile,
      ui: uiFile,
      ...(stFile ? { structure: stFile } : {}),
      ...(backFile ? { back: backFile } : {}),
    };
    await saveLocalCard(meta, blobs);

    const bgUrl = URL.createObjectURL(bgFile);
    const chUrl = URL.createObjectURL(chFile);
    const uiUrl = URL.createObjectURL(uiFile);
    const stUrl = stFile ? URL.createObjectURL(stFile) : null;
    const backUrl = backFile ? URL.createObjectURL(backFile) : null;

    const customCard = {
      ...meta,
      isUserSaved: true,
      ...(backUrl ? { back: backUrl } : {}),
      layers: { bg: bgUrl, character: chUrl, ui: uiUrl, structure: stUrl },
      thumb: bgUrl,
    };
    cards.unshift(customCard);
    dom.importDialog.close();
    dom.importForm.reset();
    setImportMode('single');
    dom.statusToast.textContent = t('savedLocal');
    await selectCard(customCard);
  });

  function setVisible(v) {
    visible = v && !document.hidden;
    if (visible) wake();
    else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }
  document.addEventListener('visibilitychange', () => setVisible(!document.hidden));

  window.__prismSetPose = (rx, ry) => {
    dirty = true;
    motion.setExactPose({ rx, ry, autoPlay: false });
  };

  window.__prismQA = async ({ cardId, finish, depth, glow, slab, explode, theme, rx = 0, ry = 0 }) => {
    if (theme === 'light' || theme === 'dark') {
      applyTheme(theme);
    }
    if (cardId) {
      const c = cards.find((x) => x.id === cardId);
      if (c && activeCard?.id !== c.id) await selectCard(c);
    }
    if (finish) settings.finishId = finish;
    if (typeof depth === 'number') {
      settings.depth = depth;
      dom.depthSlider.value = String(depth);
    }
    if (typeof glow === 'number') {
      settings.glow = glow;
      dom.glowSlider.value = String(glow);
    }
    if (typeof slab === 'string') {
      settings.slabMode = slab;
      applySlabClasses();
    } else if (typeof slab === 'boolean') {
      settings.slabMode = slab ? 'red' : 'none';
      applySlabClasses();
    }
    if (typeof explode === 'number') {
      settings.explodeTarget = explode;
      settings.explodeCurrent = explode;
    }
    syncSliderReadouts();
    updateLabels();
    dirty = true;
    motion.setExactPose({ rx, ry, autoPlay: false });
  };

  wake();
}

init().catch((err) => {
  console.error(err);
  if (dom.statusToast) dom.statusToast.textContent = String(err.message || err);
});
