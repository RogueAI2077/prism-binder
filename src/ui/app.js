import { BUILTIN_CARDS, CARD_BACK_DEFAULT } from '../data/cards.js';
import { createHoloRenderer, FINISH_MODES } from '../engine/webgl-holo.js?v=1.6';
import { createMotionController } from '../engine/binder-motion.js?v=1.4';
import { recordShowcaseReel } from '../engine/recorder.js?v=1.4';
import { loadSavedLocalCards, saveLocalCard, deleteLocalCard } from './storage.js';

const I18N = {
  zh: {
    subtitle: 'WebGL HDR 全息电子卡册 · TCG / 漫画卡 / 球星卡 15 种实卡工艺（100% 本地渲染）',
    importBtn: '+ 导入我的图层',
    gyroOff: '开启陀螺仪',
    gyroOn: '关闭陀螺仪',
    immersiveEnter: '沉浸全屏',
    immersiveExit: '退出全屏',
    finishLabel: '实体卡牌 WebGL HDR 工艺（15 种 · 动漫/手绘/球星卡）',
    playPause: '暂停晃动',
    playStart: '自动晃动',
    explodeOn: '3D 炸开图层',
    explodeOff: '合并卡片',
    slabNone: '评级壳：裸卡',
    slabRed: '评级壳：红白标',
    slabGold: '评级壳：黑金标',
    slabCustom: '评级壳：原装实拍盒',
    flipBtn: '翻看卡背',
    resetBtn: '回正视角',
    recordBtn: '录制 60fps 竖屏样片',
    recording: '正在录制 60fps 运镜…',
    depthLabel: '立体景深（负值凹陷 / 正值破框）',
    glowLabel: 'HDR 轮廓流光强度',
    foilLabel: '工艺反光强度',
    binderTitle: '我的电子卡册（支持本地持久化保存 · 点开全屏把玩）',
    stageHint: '悬停或拖动转卡 · 点击翻看卡背 · 手机打开支持陀螺仪',
    importTitle: '导入你的 Nano Banana 3 分层素材（纯本地保存）',
    importDesc: '所有图片仅保存在你当前浏览器的本地 IndexedDB 中，绝不上传任何服务器，刷新页面也不会丢失；结构线稿层可留空自动提取。',
    importName: '卡片名称',
    importBg: 'L0 背景底图 (必选)',
    importChar: 'L1 透明角色/球星 (必选)',
    importUi: 'L2 透明卡框/文字 (必选)',
    importStruct: 'L3 轮廓线稿 (可选·自动提取)',
    importCancel: '取消',
    importSubmit: '保存到本地卡册并预览',
    gyroHttps: '陀螺仪需要 HTTPS 页面（手机直接打开 GitHub Pages 链接即可启用）',
    gyroUnavailable: '当前桌面设备无陀螺仪，直接拖动鼠标即可旋转',
    gyroDenied: '未获得手机陀螺仪权限，请在 Safari 设置中允许动作与方向访问',
    gyroActive: '陀螺仪已启用 · 倾斜手机把玩卡片',
    gyroNoData: '未收到传感器数据，桌面端请直接拖动或悬停体验',
    savedLocal: '已保存到本地浏览器卡册（仅存本机，刷新不丢失）',
    legend: ['← L0 补全背景', 'L2 卡框文字', 'L1 破框主体', 'L3 HDR 轮廓线 →'],
  },
  en: {
    subtitle: 'WebGL HDR Holographic Card Binder · 15 Physical TCG, Sketch & Sports Shaders (100% Client-Side)',
    importBtn: '+ Import Layers',
    gyroOff: 'Enable Gyro',
    gyroOn: 'Disable Gyro',
    immersiveEnter: 'Immersive',
    immersiveExit: 'Exit Fullscreen',
    finishLabel: 'Physical TCG, Sketch & Sports WebGL Finishes (15)',
    playPause: 'Pause Sway',
    playStart: 'Auto Sway',
    explodeOn: '3D Explode',
    explodeOff: 'Merge Layers',
    slabNone: 'Slab: Raw Card',
    slabRed: 'Slab: Classic Red',
    slabGold: 'Slab: Black-Gold',
    slabCustom: 'Slab: Authentic Case',
    flipBtn: 'Flip Card',
    resetBtn: 'Recenter',
    recordBtn: 'Record 60fps Vertical Reel',
    recording: 'Recording 60fps reel…',
    depthLabel: 'Signed Depth (-Recessed / +Pop-Out)',
    glowLabel: 'HDR Contour Glow',
    foilLabel: 'Foil Reflectance',
    binderTitle: 'Collector Card Binder (Local IndexedDB Persistence · Click to inspect)',
    stageHint: 'Hover or drag to tilt · Click to flip · Phone gyroscope ready',
    importTitle: 'Import Your Nano Banana 3 Layers (100% Local)',
    importDesc: 'Images stay strictly inside your local browser IndexedDB — never uploaded to any server, persisted across reloads. Structure contour map is auto-derived if omitted.',
    importName: 'Card Name',
    importBg: 'L0 Background (Required)',
    importChar: 'L1 Transparent Subject (Required)',
    importUi: 'L2 Transparent Frame/UI (Required)',
    importStruct: 'L3 Structure Contour (Optional)',
    importCancel: 'Cancel',
    importSubmit: 'Save to Local Binder',
    gyroHttps: 'Phone gyroscope requires HTTPS (open the GitHub Pages demo on your phone).',
    gyroUnavailable: 'No orientation sensor on this device — drag or hover to tilt.',
    gyroDenied: 'Motion permission denied. Allow Motion & Orientation in Safari settings.',
    gyroActive: 'Gyroscope active · Tilt your phone to inspect',
    gyroNoData: 'No sensor stream detected; drag or hover to tilt.',
    savedLocal: 'Saved locally in your browser binder (zero cloud upload)',
    legend: ['← L0 Background', 'L2 UI Frame', 'L1 Breakout Subject', 'L3 HDR Contour →'],
  },
};

const SLAB_MODES = ['none', 'red', 'black-gold'];

let lang = 'zh';
let cards = [];
let activeCard = null;
let renderer = null;
let motion = null;

const settings = {
  finishId: 'cracked_ice',
  depth: 1.5,
  glow: 1.15,
  foil: 1.0,
  slabMode: 'black-gold', // 'none' | 'red' | 'black-gold' | 'custom'
  sigPos: 'off',          // 'off' | 'left' | 'right'
  explodeTarget: 0,
  explodeCurrent: 0,
  recording: false,
};

const dom = {
  shell: document.getElementById('appShell'),
  subtitle: document.getElementById('brandSub'),
  langBtn: document.getElementById('langBtn'),
  importBtn: document.getElementById('importBtn'),
  stage: document.getElementById('stageCard'),
  cardRig: document.getElementById('cardRig'),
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
  finishLabel: document.getElementById('finishLabel'),
  finishGrid: document.getElementById('finishGrid'),
  playBtn: document.getElementById('playBtn'),
  explodeBtn: document.getElementById('explodeBtn'),
  slabBtn: document.getElementById('slabBtn'),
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
  binderTitle: document.getElementById('binderTitle'),
  binderGrid: document.getElementById('binderGrid'),
  statusToast: document.getElementById('statusToast'),
  importDialog: document.getElementById('importDialog'),
  importForm: document.getElementById('importForm'),
  closeImportBtn: document.getElementById('closeImportBtn'),
  cancelImportBtn: document.getElementById('cancelImportBtn'),
  importTitle: document.getElementById('importTitle'),
  importDesc: document.getElementById('importDesc'),
  importNameLabel: document.getElementById('importNameLabel'),
  importBgLabel: document.getElementById('importBgLabel'),
  importCharLabel: document.getElementById('importCharLabel'),
  importUiLabel: document.getElementById('importUiLabel'),
  importStructLabel: document.getElementById('importStructLabel'),
  importSubmitBtn: document.getElementById('importSubmitBtn'),
};

function t(key) {
  return I18N[lang][key] ?? key;
}

function getFinishIndex(id) {
  return FINISH_MODES.find((f) => f.id === id)?.index ?? 0;
}

function applySlabClasses() {
  const isCustom = settings.slabMode === 'custom' && Boolean(activeCard?.slabImage);
  dom.cardRig.classList.toggle('has-custom-slab', isCustom);
  dom.cardRig.classList.toggle('has-slab', !isCustom && settings.slabMode !== 'none');
  dom.cardRig.classList.toggle('slab-black-gold', !isCustom && settings.slabMode === 'black-gold');
}

function slabButtonLabel() {
  if (settings.slabMode === 'custom' && activeCard?.slabImage) return t('slabCustom');
  if (settings.slabMode === 'red') return t('slabRed');
  if (settings.slabMode === 'black-gold') return t('slabGold');
  return t('slabNone');
}

function updateLabels() {
  dom.subtitle.textContent = t('subtitle');
  dom.importBtn.textContent = t('importBtn');
  dom.langBtn.textContent = lang === 'zh' ? 'EN' : '中文';
  dom.gyroBtn.textContent = motion?.state.gyroEnabled ? t('gyroOn') : t('gyroOff');
  dom.immersiveBtn.textContent = document.body.classList.contains('is-immersive')
    ? t('immersiveExit')
    : t('immersiveEnter');
  dom.finishLabel.textContent = t('finishLabel');
  dom.playBtn.textContent = motion?.state.autoPlay ? t('playPause') : t('playStart');
  dom.explodeBtn.textContent = settings.explodeTarget > 0.5 ? t('explodeOff') : t('explodeOn');
  dom.slabBtn.textContent = slabButtonLabel();
  dom.flipBtn.textContent = t('flipBtn');
  dom.resetBtn.textContent = t('resetBtn');
  dom.recordBtn.textContent = settings.recording ? t('recording') : t('recordBtn');
  dom.depthLabel.textContent = t('depthLabel');
  dom.glowLabel.textContent = t('glowLabel');
  dom.foilLabel.textContent = t('foilLabel');
  dom.binderTitle.textContent = t('binderTitle');
  dom.stageHint.textContent = t('stageHint');
  dom.importTitle.textContent = t('importTitle');
  dom.importDesc.textContent = t('importDesc');
  dom.importNameLabel.textContent = t('importName');
  dom.importBgLabel.textContent = t('importBg');
  dom.importCharLabel.textContent = t('importChar');
  dom.importUiLabel.textContent = t('importUi');
  dom.importStructLabel.textContent = t('importStruct');
  dom.cancelImportBtn.textContent = t('importCancel');
  dom.importSubmitBtn.textContent = t('importSubmit');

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

  dom.finishGrid.innerHTML = FINISH_MODES.map(
    (f) =>
      `<button type="button" class="btn btn-sm" data-finish="${f.id}" data-active="${
        settings.finishId === f.id
      }">${lang === 'zh' ? f.zh : f.en}</button>`
  ).join('');

  if (activeCard) {
    dom.cardName.textContent = lang === 'zh' ? activeCard.nameZh : activeCard.nameEn;
    dom.cardSet.textContent = lang === 'zh' ? activeCard.setZh : activeCard.setEn;
    dom.cardRarity.textContent = activeCard.rarity;
    const fObj = FINISH_MODES.find((f) => f.id === settings.finishId) || FINISH_MODES[0];
    dom.stagePill.textContent = `${lang === 'zh' ? activeCard.nameZh : activeCard.nameEn} · ${
      lang === 'zh' ? fObj.zh : fObj.en
    }`;
  }
  renderBinderGrid();
}

function renderBinderGrid() {
  dom.binderGrid.innerHTML = cards
    .map(
      (c) => `
      <div class="binder-slot" role="button" tabindex="0" data-card-id="${c.id}" data-selected="${
        activeCard?.id === c.id
      }">
        ${
          c.isUserSaved
            ? `<button type="button" class="binder-slot-del" data-del-id="${c.id}" aria-label="Delete local card">✕</button>`
            : ''
        }
        <div class="binder-thumb">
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
  settings.finishId = card.defaultFinish || 'cosmos';
  settings.depth = card.defaultDepth ?? 1.45;
  settings.glow = card.defaultGlow ?? 0.95;
  if (typeof card.defaultSlab === 'string') settings.slabMode = card.defaultSlab;
  else settings.slabMode = card.defaultSlab ? 'red' : 'none';
  settings.explodeTarget = 0;
  settings.explodeCurrent = 0;

  dom.depthSlider.value = String(settings.depth);
  dom.glowSlider.value = String(settings.glow);
  dom.foilSlider.value = String(settings.foil);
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
    const sg = card.slabGeom || { left: '-15.76%', top: '-45.03%', width: '129.41%', height: '154.22%' };
    dom.customSlabImg.src = card.slabImage;
    Object.assign(dom.customSlabImg.style, sg);
    if (dom.customSlabBackImg) {
      dom.customSlabBackImg.src = card.slabBackImage || card.slabImage;
      Object.assign(dom.customSlabBackImg.style, sg);
    }
  } else {
    dom.customSlabImg?.removeAttribute('src');
    dom.customSlabBackImg?.removeAttribute('src');
  }
  if (card.artistSig && dom.sigPosBtn && dom.artistSigOverlay) {
    dom.sigPosBtn.style.display = 'inline-flex';
    dom.artistSigImg.src = card.artistSig;
    dom.artistSigName.textContent = card.artistName || 'NAN XUN';
    dom.artistSigSub.textContent = card.artistSub || 'CGC Signature Series Artist';
    settings.sigPos = card.defaultSigPos || 'off';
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
}

let rafId = null;
let visible = true;
let dirty = true;
let lastRx = 999;
let lastRy = 999;
let lastExp = -1;

function paint(rx, ry, frontVisible) {
  dom.cardRig.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  // Dynamic specular reflection sweep across the real card back when flipped
  const backSheen = 50 + Math.sin(((ry - 180) * Math.PI) / 180) * 65;
  dom.cardRig.style.setProperty('--back-sheen', `${backSheen.toFixed(1)}%`);
  dom.cardRig.classList.toggle('is-exploded', settings.explodeCurrent > 0.03);
  dom.explodeLegend.dataset.visible = settings.explodeCurrent > 0.25 ? 'true' : 'false';

  if (
    frontVisible &&
    (dirty ||
      Math.abs(rx - lastRx) > 0.015 ||
      Math.abs(ry - lastRy) > 0.015 ||
      Math.abs(settings.explodeCurrent - lastExp) > 0.002)
  ) {
    renderer.render({
      rx,
      ry,
      depth: settings.depth,
      glow: settings.glow,
      foil: settings.foil,
      finishIndex: getFinishIndex(settings.finishId),
      explode: settings.explodeCurrent,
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

  const motionActive = motion.step();
  const expActive = Math.abs(settings.explodeTarget - settings.explodeCurrent) > 0.002;
  if (motionActive || expActive || dirty || settings.recording) {
    rafId = requestAnimationFrame(loop);
  }
}

function wake() {
  if (!rafId && visible) rafId = requestAnimationFrame(loop);
}

async function resolveAvailableCards() {
  const savedLocal = await loadSavedLocalCards();
  let localJsonCards = [];
  const isLocal = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
  if (isLocal) {
    try {
      const res = await fetch(`./assets/local-cards.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) localJsonCards = data;
      }
    } catch {
      // Optional git-ignored local manifest not present
    }
  }
  return [...savedLocal, ...localJsonCards, ...BUILTIN_CARDS];
}

function bindLightDismissFallback(dialog) {
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    });
  }
}

async function init() {
  dom.backImg.src = CARD_BACK_DEFAULT;
  renderer = await createHoloRenderer(dom.canvas);
  motion = createMotionController({
    cardEl: dom.cardRig,
    stageEl: dom.stage,
    onChange: ({ rx, ry, frontVisible }) => paint(rx, ry, frontVisible),
  });

  cards = await resolveAvailableCards();
  await selectCard(cards[0]);

  dom.langBtn.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    updateLabels();
  });

  dom.finishGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-finish]');
    if (!btn) return;
    settings.finishId = btn.dataset.finish;
    dirty = true;
    updateLabels();
    wake();
  });

  dom.binderGrid.addEventListener('click', async (e) => {
    const delBtn = e.target.closest('button[data-del-id]');
    if (delBtn) {
      e.stopPropagation();
      const id = delBtn.dataset.delId;
      await deleteLocalCard(id);
      cards = cards.filter((c) => c.id !== id);
      if (activeCard?.id === id && cards[0]) await selectCard(cards[0]);
      else renderBinderGrid();
      return;
    }
    const slot = e.target.closest('[data-card-id]');
    if (!slot) return;
    const found = cards.find((c) => c.id === slot.dataset.cardId);
    if (found) selectCard(found);
  });

  dom.binderGrid.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const slot = e.target.closest('[data-card-id]');
    if (!slot) return;
    e.preventDefault();
    const found = cards.find((c) => c.id === slot.dataset.cardId);
    if (found) selectCard(found);
  });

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

  // Toggle optional promotional artist signature placement: off -> top -> left -> right -> off
  dom.sigPosBtn?.addEventListener('click', () => {
    const order = ['off', 'top', 'left', 'right'];
    settings.sigPos = order[(order.indexOf(settings.sigPos) + 1) % order.length];
    if (dom.artistSigOverlay) dom.artistSigOverlay.dataset.pos = settings.sigPos;
    updateLabels();
  });

  // Cycle slab modes (custom real slab cards toggle cleanly: custom <-> none)
  dom.slabBtn.addEventListener('click', () => {
    const modes = activeCard?.slabImage ? ['custom', 'none'] : SLAB_MODES;
    const idx = modes.indexOf(settings.slabMode);
    settings.slabMode = modes[(idx + 1) % modes.length];
    applySlabClasses();
    updateLabels();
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
    dirty = true;
    wake();
  });
  dom.glowSlider.addEventListener('input', () => {
    settings.glow = Number(dom.glowSlider.value);
    syncSliderReadouts();
    dirty = true;
    wake();
  });
  dom.foilSlider.addEventListener('input', () => {
    settings.foil = Number(dom.foilSlider.value);
    syncSliderReadouts();
    dirty = true;
    wake();
  });

  dom.recordBtn.addEventListener('click', async () => {
    if (settings.recording) return;
    settings.recording = true;
    dom.recordBtn.dataset.recording = 'true';
    updateLabels();
    wake();
    try {
      const res = await recordShowcaseReel({
        sourceCanvas: dom.canvas,
        motion,
        getSettings: () => ({ explode: settings.explodeTarget > 0.5 }),
        setExplode: (v) => {
          settings.explodeCurrent = v;
          dirty = true;
        },
        onProgress: (p) => {
          dom.statusToast.textContent = `${t('recording')} ${Math.round(p * 100)}%`;
        },
        filename: `${activeCard.id}-${settings.finishId}-60fps.mp4`,
      });
      dom.statusToast.textContent =
        lang === 'zh'
          ? `60fps 竖屏视频已导出 (${res.filename})`
          : `60fps vertical video exported (${res.filename})`;
    } catch (err) {
      dom.statusToast.textContent = String(err.message || err);
    } finally {
      settings.recording = false;
      dom.recordBtn.dataset.recording = 'false';
      updateLabels();
      wake();
    }
  });

  bindLightDismissFallback(dom.importDialog);
  dom.importBtn.addEventListener('click', () => dom.importDialog.showModal());
  dom.closeImportBtn.addEventListener('click', () => dom.importDialog.close());
  dom.cancelImportBtn.addEventListener('click', () => dom.importDialog.close());

  dom.importForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bgFile = document.getElementById('fileBg').files[0];
    const chFile = document.getElementById('fileChar').files[0];
    const uiFile = document.getElementById('fileUi').files[0];
    const stFile = document.getElementById('fileStruct').files[0];
    if (!bgFile || !chFile || !uiFile) return;

    const name = document.getElementById('inputCardName').value.trim() || 'Custom Card';
    const meta = {
      id: 'local-' + Date.now(),
      nameZh: name,
      nameEn: name,
      setZh: '本地卡册 · 100% 离线保存',
      setEn: 'Local Binder · Stored Offline',
      rarity: 'CUSTOM',
      defaultFinish: settings.finishId,
      defaultDepth: 1.45,
      defaultGlow: 0.95,
      defaultSlab: settings.slabMode,
    };

    await saveLocalCard(meta, {
      bg: bgFile,
      character: chFile,
      ui: uiFile,
      structure: stFile || null,
    });

    const bgUrl = URL.createObjectURL(bgFile);
    const chUrl = URL.createObjectURL(chFile);
    const uiUrl = URL.createObjectURL(uiFile);
    const stUrl = stFile ? URL.createObjectURL(stFile) : null;

    const customCard = {
      ...meta,
      isUserSaved: true,
      layers: { bg: bgUrl, character: chUrl, ui: uiUrl, structure: stUrl },
      thumb: bgUrl,
    };
    cards.unshift(customCard);
    dom.importDialog.close();
    dom.importForm.reset();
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
  dom.shell.addEventListener('contentvisibilityautostatechange', (e) => setVisible(!e.skipped));
  if (!('contentVisibility' in document.documentElement.style)) {
    new IntersectionObserver((entries) => entries.forEach((en) => setVisible(en.isIntersecting)), {
      rootMargin: '120px',
    }).observe(dom.shell);
  }
  document.addEventListener('visibilitychange', () => setVisible(!document.hidden));

  window.__prismQA = async ({ cardId, finish, depth, glow, slab, explode, rx = 0, ry = 0 }) => {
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
