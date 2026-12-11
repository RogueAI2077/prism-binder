/**
 * PrismBinder Spatial Motion Showcase Controller (MIT License)
 * -------------------------------------------------------------
 * Zero phone bezel · Zero top-left corner clutter · 100% WebGL 60fps
 * Combines:
 *   1) Scroll-Driven 3D Lenticular Card Tunnel (Brink-inspired corridor + live grating)
 *   2) Oracle-Grade Studio Silver-Grey Caustic Spotlight + Liquid Flowing Foil
 *   3) Outcome-Grade Dark Void Synthetic Pointer + Vertical Odometer Reel
 *   4) 12s Choreographed Auto Director Cut + deterministic `window.__showcaseFrame(t)` hook
 */
import { BUILTIN_CARDS } from '../data/cards.js';
import { createHoloRenderer, FINISH_MODES } from '../engine/webgl-holo.js';
import { createTunnelRenderer, createCausticBackdrop } from '../engine/showcase-tunnel.js';

const params = new URLSearchParams(window.location.search);
const isRecordMode = params.get('record') === '1';
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const FINISH_INDEX_BY_ID = new Map(FINISH_MODES.map((m) => [m.id, m.index]));

const dom = {
  html: document.documentElement,
  viewport: document.getElementById('scViewport'),
  causticCanvas: document.getElementById('causticCanvas'),
  tunnelCanvas: document.getElementById('tunnelCanvas'),
  sceneTunnel: document.getElementById('sceneTunnel'),
  sceneHero: document.getElementById('sceneHero'),
  tunnelCaption: document.getElementById('tunnelCaption'),
  heroStage: document.getElementById('heroStage'),
  cardRig: document.getElementById('scCardRig'),
  holoCanvas: document.getElementById('scHoloCanvas'),
  demoCursor: document.getElementById('scDemoCursor'),
  telemetry: document.getElementById('scTelemetry'),
  metaBadge: document.getElementById('metaBadge'),
  metaTitle: document.getElementById('metaTitle'),
  metaSub: document.getElementById('metaSub'),
  odoLayers: document.getElementById('odoLayers'),
  odoDepth: document.getElementById('odoDepth'),
  odoFps: document.getElementById('odoFps'),
  cardCounter: document.getElementById('cardCounter'),
  deckPublicBtn: document.getElementById('deckPublicBtn'),
  deckLocalBtn: document.getElementById('deckLocalBtn'),
  playPauseBtn: document.getElementById('playPauseBtn'),
  backdropBtn: document.getElementById('backdropBtn'),
  flowBtn: document.getElementById('flowBtn'),
  matBtn: document.getElementById('matBtn'),
  prevCardBtn: document.getElementById('prevCardBtn'),
  nextCardBtn: document.getElementById('nextCardBtn'),
  modeBtns: Array.from(document.querySelectorAll('[data-mode]')),
  aspectBtns: Array.from(document.querySelectorAll('[data-aspect]')),
};

if (isRecordMode) {
  dom.html.dataset.record = 'true';
}

const state = {
  mode: params.get('mode') || 'tunnel', // 'tunnel' | 'studio' | 'reel' | 'director'
  deckSource: params.get('deck') || 'auto', // 'public' | 'local'
  aspect: params.get('aspect') || 'full', // 'full' | '4:5' | '16:9'
  lightBackdrop: params.get('theme') === 'light',
  flowEnabled: false,
  matEnabled: false,
  paused: prefersReducedMotion && !isRecordMode,
  publicCards: [...BUILTIN_CARDS],
  localCards: [],
  activeDeck: [...BUILTIN_CARDS],
  heroIndex: 0,
  // Motion kinematics
  time: 0,
  tunnelScroll: 0.42,
  tunnelVel: 0,
  pointerX: 0,
  pointerY: 0,
  targetPointerX: 0,
  targetPointerY: 0,
  hoveredSlot: -1,
  draggingHero: false,
  heroRx: 4,
  heroRy: -10,
  // Reel choreography
  reelClock: 0,
  reelCardLoadedIdx: -1,
  odoAnimStart: 0,
  odoTargets: { layers: 4, depth: 1.5, fps: 60 },
  // Director deterministic override
  manualClock: null,
};

const causticBg = createCausticBackdrop(dom.causticCanvas);
const tunnelRenderer = createTunnelRenderer(dom.tunnelCanvas);
let holoRenderer = null;
let bootReadyResolve;
const bootReady = new Promise((r) => { bootReadyResolve = r; });

let activeHeroCard = null;
let heroLoadSeq = 0;

function countCardLayers(card) {
  const L = card?.layers || {};
  return ['bg', 'midBg', 'foreBase', 'character', 'heroMetal', 'frontAccent', 'ui'].filter((k) => Boolean(L[k])).length || 3;
}

function getCardPrefs(card) {
  try {
    const raw = localStorage.getItem('prism-binder-card-prefs-v1');
    if (raw) {
      const all = JSON.parse(raw);
      if (all && all[card.id]) return all[card.id];
    }
  } catch {}
  return null;
}

async function loadHeroCard(idx, { animateOdo = true } = {}) {
  if (!state.activeDeck.length) return;
  const safeIdx = ((idx % state.activeDeck.length) + state.activeDeck.length) % state.activeDeck.length;
  state.heroIndex = safeIdx;
  const card = state.activeDeck[safeIdx];
  const seq = ++heroLoadSeq;

  const isPoster = card.category === 'poster' || (typeof card.cornerRadius === 'number' && card.cornerRadius < 0.01);
  dom.cardRig.classList.toggle('is-poster', isPoster);
  dom.cardRig.classList.toggle('has-mat', state.matEnabled && !isPoster);

  dom.metaBadge.textContent = (card.rarity || 'SPATIAL 2K').toUpperCase();
  dom.metaTitle.textContent = card.nameZh || card.nameEn || card.id;
  dom.metaSub.textContent = card.setZh || card.setEn || '2.5D/3D WebGL Spatial Collectible';
  dom.cardCounter.textContent = `${String(safeIdx + 1).padStart(2, '0')} / ${String(state.activeDeck.length).padStart(2, '0')}`;

  const saved = getCardPrefs(card);
  const layers = countCardLayers(card);
  const depthAbs = Math.abs(saved?.depth ?? card.defaultDepth ?? 1.45);
  state.odoTargets = { layers, depth: depthAbs, fps: 60 };
  if (animateOdo) {
    state.odoAnimStart = performance.now();
  } else {
    renderOdometer(1.0);
  }

  if (!holoRenderer) return;
  await holoRenderer.setLayers(card.layers);
  if (seq !== heroLoadSeq) return;
  activeHeroCard = card;
}

function renderOdometer(progress) {
  const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, progress)), 3);
  const curLayers = Math.round(state.odoTargets.layers * ease);
  const curDepth = state.odoTargets.depth * ease;
  const curFps = Math.round(state.odoTargets.fps * (0.45 + 0.55 * ease));
  dom.odoLayers.textContent = String(curLayers).padStart(2, '0');
  dom.odoDepth.textContent = curDepth.toFixed(2);
  dom.odoFps.textContent = String(curFps);
}

function syncUI() {
  dom.html.dataset.mode = state.mode;
  dom.html.dataset.aspect = state.aspect;
  dom.html.dataset.stageTheme = state.lightBackdrop ? 'light' : 'dark';

  dom.deckPublicBtn.dataset.active = String(state.deckSource === 'public');
  dom.deckLocalBtn.dataset.active = String(state.deckSource === 'local');
  const deckSeg = dom.deckLocalBtn.closest('.sc-seg');
  if (deckSeg) deckSeg.style.display = state.localCards.length === 0 ? 'none' : '';
  dom.deckLocalBtn.disabled = state.localCards.length === 0;
  dom.deckLocalBtn.style.opacity = state.localCards.length === 0 ? '0.42' : '';

  dom.modeBtns.forEach((btn) => {
    const active = btn.dataset.mode === state.mode;
    btn.setAttribute('aria-selected', String(active));
  });
  dom.aspectBtns.forEach((btn) => {
    btn.dataset.active = String(btn.dataset.aspect === state.aspect);
  });

  // WCAG 2.2.2: When label toggles between Pause & Play, do NOT set aria-pressed!
  dom.playPauseBtn.textContent = state.paused ? '播放' : '暂停';
  dom.backdropBtn.textContent = state.lightBackdrop ? '暗房黑曜底' : '棚拍银灰底';
  dom.backdropBtn.dataset.on = String(state.lightBackdrop);
  dom.flowBtn.dataset.on = String(state.flowEnabled);
  dom.matBtn.dataset.on = String(state.matEnabled);

  const isPoster = activeHeroCard && (activeHeroCard.category === 'poster' || (typeof activeHeroCard.cornerRadius === 'number' && activeHeroCard.cornerRadius < 0.01));
  dom.cardRig.classList.toggle('has-mat', state.matEnabled && !isPoster);
}

function setMode(nextMode, { autoTheme = false } = {}) {
  state.mode = nextMode;
  if (autoTheme) {
    // Always keep our signature deep dark obsidian-navy background by default!
    state.lightBackdrop = false;
  }
  if (nextMode === 'reel') {
    state.reelClock = 0;
    state.odoAnimStart = performance.now();
  }
  syncUI();
}

function isStandardCard(card) {
  const id = String(card?.id || '').toLowerCase();
  const text = `${card?.nameZh || ''} ${card?.setZh || ''}`;
  // Exclude exhibition posters & non-standard slabs / sketch cards from the card wall
  if (card?.category === 'poster' || id.startsWith('local-poster-')) return false;
  if (card?.category === 'sketch' || card?.excludeFromWall) return false;
  if (text.includes('手绘') || text.includes('评级盒')) return false;
  return true;
}

function curateCardWallDeck(list) {
  const cardsOnly = list.filter(isStandardCard);
  const groupA = [];
  const groupB = [];
  const sports = [];
  for (const c of cardsOnly) {
    const id = String(c.id || '').toLowerCase();
    if (c.category === 'sports' || id.includes('-sp-')) sports.push(c);
    else if (c.category === 'manga' || id.includes('-op-')) groupB.push(c);
    else groupA.push(c);
  }
  // Balanced interleave across card collections
  const ordered = [];
  let ai = 0, bi = 0, si = 0;
  while (ai < groupA.length || bi < groupB.length || si < sports.length) {
    if (ai < groupA.length) ordered.push(groupA[ai++]);
    if (bi < groupB.length) ordered.push(groupB[bi++]);
    if (ai < groupA.length) ordered.push(groupA[ai++]);
    if (bi < groupB.length) ordered.push(groupB[bi++]);
    if (si < sports.length) ordered.push(sports[si++]);
  }
  return ordered;
}

async function applyDeck(source) {
  state.deckSource = source === 'local' && state.localCards.length > 0 ? 'local' : 'public';
  if (state.deckSource === 'local') {
    state.activeDeck = curateCardWallDeck(state.localCards);
  } else {
    // Exclude exhibition posters from the public card wall
    state.activeDeck = state.publicCards.filter((c) => c.category !== 'poster');
  }
  syncUI();
  await Promise.all([
    tunnelRenderer.setDeck(state.activeDeck),
    loadHeroCard(0, { animateOdo: true }),
  ]);
}

async function loadLocalDeckIfAvailable() {
  try {
    const res = await fetch('./assets/local-cards.json', { cache: 'no-store' });
    if (!res.ok) return;
    const list = await res.json();
    if (Array.isArray(list) && list.length > 0) {
      state.localCards = list;
    }
  } catch {}
}

// Evaluate effective visual scene (handling 'director' 12s choreographed cut seamlessly!)
function evaluateSceneAt(tSec) {
  if (state.mode !== 'director') {
    return {
      activeScene: state.mode === 'tunnel' ? 'tunnel' : 'hero',
      subMode: state.mode,
      lightTheme: state.lightBackdrop,
      localT: tSec,
      directorCardIdx: null,
      showCursor: state.mode === 'reel',
      showMat: state.matEnabled,
    };
  }
  const cycle = ((tSec % 12.0) + 12.0) % 12.0;
  if (cycle < 4.4) {
    // Beat 1 (0..4.4s): 3D Lenticular Scrolling Corridor (Dark Void)
    return {
      activeScene: 'tunnel',
      subMode: 'tunnel',
      lightTheme: false,
      localT: cycle,
      directorCardIdx: null,
      showCursor: false,
      showMat: false,
    };
  }
  if (cycle < 8.2) {
    // Beat 2 (4.4..8.2s): Deep Dark Obsidian Studio Spotlight
    return {
      activeScene: 'hero',
      subMode: 'studio',
      lightTheme: false,
      localT: cycle - 4.4,
      directorCardIdx: state.deckSource === 'public' ? 0 : 1, // 0: Pixel Senior 3D STARFORGER
      showCursor: false,
      showMat: false,
    };
  }
  // Beat 3 (8.2..12.0s): Deep Dark Obsidian Interactive Pointer Hero Cut
  const beatT = cycle - 8.2;
  return {
    activeScene: 'hero',
    subMode: 'reel',
    lightTheme: false,
    localT: beatT,
    directorCardIdx: state.deckSource === 'public' ? (beatT < 1.9 ? 1 : 2) : (beatT < 1.9 ? 2 : 3), // 1 -> 2: CURSOR -> MAGNET
    showCursor: true,
    showMat: false,
  };
}

function renderHeroPose(card, rx, ry, tSec, flowStrength) {
  if (!card || !holoRenderer) return;
  const saved = getCardPrefs(card);
  const finishId = saved?.finishId || card.defaultFinish || 'cosmos';
  const depth = saved?.depth ?? card.defaultDepth ?? 1.45;
  const glow = saved?.glow ?? card.defaultGlow ?? 0.25;
  const foil = saved?.foil ?? 1.0;
  const isPoster = card.category === 'poster' || (typeof card.cornerRadius === 'number' && card.cornerRadius < 0.01);
  const cornerRadius = typeof card.cornerRadius === 'number' ? card.cornerRadius : (isPoster ? 0.001 : 0.044);

  let mix = null;
  if (saved?.mix) {
    const m = saved.mix;
    mix = {
      burstInt: m.burst?.on ? m.burst.intensity : 0,
      snowInt: m.snow?.on ? m.snow.intensity : 0,
      crossInt: m.cross?.on ? m.cross.intensity : 0,
      cosmosInt: m.cosmos?.on ? m.cosmos.intensity : 0,
      catEyeInt: m.catEye?.on ? m.catEye.intensity : 0,
      sequinInt: m.sequin?.on ? m.sequin.intensity : 0,
      burstScl: m.burst?.scale ?? 1,
      snowScl: m.snow?.scale ?? 1,
      crossScl: m.cross?.scale ?? 1,
      cosmosScl: m.cosmos?.scale ?? 1,
      catEyeScl: m.catEye?.scale ?? 1,
      sequinScl: m.sequin?.scale ?? 1,
    };
  }
  const layerAlpha = saved?.layerAlpha
    ? [saved.layerAlpha.char ?? 1, saved.layerAlpha.mid ?? 1, saved.layerAlpha.accent ?? 1]
    : [1, 1, 1];

  dom.cardRig.style.transform = `rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;

  holoRenderer.render({
    rx,
    ry,
    depth,
    glow,
    foil,
    finishIndex: FINISH_INDEX_BY_ID.get(finishId) ?? 0,
    explode: 0,
    midOverUi: Boolean(card.midOverUi),
    heroMetalOver: Boolean(card.heroMetalOver),
    cornerRadius,
    mix,
    layerAlpha,
    time: tSec,
    flow: flowStrength,
  });
}

let lastTs = performance.now();

function renderStep(now) {
  const dt = Math.min(0.05, Math.max(0.0, (now - lastTs) / 1000));
  lastTs = now;

  if (state.manualClock !== null) {
    state.time = state.manualClock;
  } else if (!state.paused) {
    state.time += dt;
  }

  // Smooth pointer interpolation
  state.pointerX += (state.targetPointerX - state.pointerX) * 0.12;
  state.pointerY += (state.targetPointerY - state.pointerY) * 0.12;

  const evalScene = evaluateSceneAt(state.time);
  const inTunnel = evalScene.activeScene === 'tunnel';

  dom.sceneTunnel.dataset.visible = String(inTunnel);
  dom.sceneHero.dataset.visible = String(!inTunnel);
  if (state.mode === 'director') {
    dom.html.dataset.stageTheme = evalScene.lightTheme ? 'light' : 'dark';
  }

  let tiltNormX = 0;
  let tiltNormY = 0;

  if (inTunnel) {
    if (state.manualClock !== null) {
      state.tunnelScroll = 0.42 + evalScene.localT * 0.46;
    } else if (!state.paused) {
      state.tunnelScroll += dt * 0.34 + state.tunnelVel;
      state.tunnelVel *= 0.90;
    } else if (Math.abs(state.tunnelVel) > 0.0001) {
      state.tunnelScroll += state.tunnelVel;
      state.tunnelVel *= 0.88;
    }

    causticBg.render({
      time: state.time,
      lightTheme: evalScene.lightTheme,
      tiltX: state.pointerX * 0.5,
      tiltY: state.pointerY * 0.5,
      shadowAlpha: 0.0,
    });

    tunnelRenderer.render({
      scroll: state.tunnelScroll,
      time: state.time,
      pointerX: state.pointerX,
      pointerY: state.pointerY,
      grating: 1.15,
      flow: state.flowEnabled ? 0.95 : 0.0,
      lightTheme: evalScene.lightTheme,
      hoveredIndex: state.hoveredSlot,
      aspectMode: state.aspect,
    });
  } else {
    // Hero Spotlight or Outcome Reel
    if (evalScene.directorCardIdx !== null && evalScene.directorCardIdx !== state.heroIndex) {
      loadHeroCard(evalScene.directorCardIdx, { animateOdo: true });
    }

    if (evalScene.subMode === 'reel' && state.mode === 'reel' && !state.paused && state.manualClock === null) {
      state.reelClock += dt;
      if (state.reelClock >= 3.4) {
        state.reelClock = 0;
        dom.cardRig.style.opacity = '0';
        setTimeout(() => {
          loadHeroCard(state.heroIndex + 1, { animateOdo: true }).then(() => {
            dom.cardRig.style.opacity = '1';
          });
        }, 160);
      }
    }

    let rx = state.heroRx;
    let ry = state.heroRy;
    let cursorX = 0;
    let cursorY = 0;

    if (evalScene.showCursor) {
      // Outcome-style continuous smooth 3D pointer sweep (works identically for live playback & deterministic 60fps video export!)
      const reelT = state.manualClock !== null ? evalScene.localT : state.reelClock;
      const cycleDur = state.mode === 'director' ? 1.9 : 3.0;
      const localT = (reelT % cycleDur) / cycleDur;
      // Smooth figure-S / arc sweep from upper-left -> lower-right -> center-left so full 6-layer parallax & 24K foil gleam come alive!
      const theta = localT * Math.PI * 2.0;
      cursorX = Math.sin(theta - 0.65) * 168 + 18;
      cursorY = Math.sin(theta * 2.0) * 86 + 38;
      ry = Math.max(-21, Math.min(21, (cursorX / 155) * 18.5));
      rx = Math.max(-13, Math.min(13, -(cursorY / 135) * 11.5));
      dom.demoCursor.dataset.active = 'true';
      dom.demoCursor.style.transform = `translate3d(${cursorX.toFixed(1)}px, ${cursorY.toFixed(1)}px, 0) scale(0.95)`;
    } else {
      dom.demoCursor.dataset.active = 'false';
      if (!state.draggingHero) {
        if (state.paused && state.manualClock === null) {
          ry = -10 + state.pointerX * 14;
          rx = 5 - state.pointerY * 10;
        } else {
          // Heavy, unhurried Oracle gallery tilt (restrained +/-15 deg yaw, +/-8 deg pitch)
          const swayT = evalScene.localT;
          ry = Math.sin(swayT * 0.85) * 15.5 + state.pointerX * 12;
          rx = Math.cos(swayT * 0.62) * 8.5 - state.pointerY * 8;
        }
      }
    }

    tiltNormX = ry / 24;
    tiltNormY = rx / 16;

    const isPoster = activeHeroCard && (activeHeroCard.category === 'poster' || (typeof activeHeroCard.cornerRadius === 'number' && activeHeroCard.cornerRadius < 0.01));
    dom.cardRig.classList.toggle('has-mat', evalScene.showMat && !isPoster);

    causticBg.render({
      time: state.time,
      lightTheme: evalScene.lightTheme,
      tiltX: tiltNormX,
      tiltY: tiltNormY,
      shadowAlpha: 1.0,
    });

    renderHeroPose(activeHeroCard, rx, ry, state.time, state.flowEnabled ? 0.88 : 0.0);

    // Update odometer animation smoothly
    if (state.manualClock !== null) {
      const odoP = Math.min(1, (evalScene.localT % 1.9) / 0.72);
      renderOdometer(evalScene.subMode === 'reel' ? odoP : 1.0);
    } else {
      const odoElapsed = (now - state.odoAnimStart) / 680;
      if (odoElapsed <= 1.08) {
        renderOdometer(odoElapsed);
      }
    }
  }

  requestAnimationFrame(renderStep);
}

/* ==================== INTERACTIONS ==================== */
// Scroll wheel / trackpad scrubs the 3D Lenticular Tunnel directly with silky inertia!
dom.viewport.addEventListener(
  'wheel',
  (e) => {
    if (state.mode !== 'tunnel') return;
    e.preventDefault();
    state.tunnelVel += e.deltaY * 0.00055;
    state.tunnelVel = Math.max(-0.22, Math.min(0.22, state.tunnelVel));
  },
  { passive: false }
);

dom.viewport.addEventListener('pointermove', (e) => {
  const r = dom.viewport.getBoundingClientRect();
  state.targetPointerX = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
  state.targetPointerY = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;

  if (state.mode === 'tunnel') {
    const hit = tunnelRenderer.hitTest(e.clientX, e.clientY);
    state.hoveredSlot = hit ? hit.slotId : -1;
    dom.tunnelCanvas.dataset.hovering = String(Boolean(hit));
  } else if (state.draggingHero) {
    state.heroRy = state.targetPointerX * 26;
    state.heroRx = -state.targetPointerY * 18;
  }
});

dom.viewport.addEventListener('pointerdown', (e) => {
  if (state.mode === 'studio') {
    state.draggingHero = true;
    state.heroRy = state.targetPointerX * 26;
    state.heroRx = -state.targetPointerY * 18;
  }
});

window.addEventListener('pointerup', () => {
  state.draggingHero = false;
});

dom.tunnelCanvas.addEventListener('click', (e) => {
  if (state.mode !== 'tunnel') return;
  const hit = tunnelRenderer.hitTest(e.clientX, e.clientY);
  if (!hit) return;
  const idx = state.activeDeck.findIndex((c) => c.id === hit.card.id);
  if (idx >= 0) {
    loadHeroCard(idx, { animateOdo: true });
    setMode('studio', { autoTheme: true });
  }
});

// Dock & header controls
dom.modeBtns.forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.mode, { autoTheme: true }));
});
dom.aspectBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.aspect = btn.dataset.aspect;
    syncUI();
  });
});
dom.deckPublicBtn.addEventListener('click', () => applyDeck('public'));
dom.deckLocalBtn.addEventListener('click', () => applyDeck('local'));
dom.playPauseBtn.addEventListener('click', () => {
  state.paused = !state.paused;
  syncUI();
});
dom.backdropBtn.addEventListener('click', () => {
  state.lightBackdrop = !state.lightBackdrop;
  syncUI();
});
dom.flowBtn.addEventListener('click', () => {
  state.flowEnabled = !state.flowEnabled;
  syncUI();
});
dom.matBtn.addEventListener('click', () => {
  state.matEnabled = !state.matEnabled;
  syncUI();
});
dom.prevCardBtn.addEventListener('click', () => loadHeroCard(state.heroIndex - 1, { animateOdo: true }));
dom.nextCardBtn.addEventListener('click', () => loadHeroCard(state.heroIndex + 1, { animateOdo: true }));

window.addEventListener('keydown', (e) => {
  if (e.key === ' ') {
    e.preventDefault();
    state.paused = !state.paused;
    syncUI();
  } else if (e.key === 'ArrowRight' && state.mode !== 'tunnel') {
    loadHeroCard(state.heroIndex + 1, { animateOdo: true });
  } else if (e.key === 'ArrowLeft' && state.mode !== 'tunnel') {
    loadHeroCard(state.heroIndex - 1, { animateOdo: true });
  }
});

// Deterministic QA & 60fps Video Recorder Hook
window.__showcaseControl = async (opts = {}) => {
  await bootReady;
  if (opts.deck) await applyDeck(opts.deck);
  if (opts.mode) setMode(opts.mode, { autoTheme: opts.lightBackdrop === undefined });
  if (typeof opts.lightBackdrop === 'boolean') state.lightBackdrop = opts.lightBackdrop;
  if (typeof opts.flowEnabled === 'boolean') state.flowEnabled = opts.flowEnabled;
  if (typeof opts.matEnabled === 'boolean') state.matEnabled = opts.matEnabled;
  if (opts.aspect) state.aspect = opts.aspect;
  if (typeof opts.cardIndex === 'number') await loadHeroCard(opts.cardIndex, { animateOdo: false });
  if (typeof opts.t === 'number') {
    state.manualClock = opts.t;
    state.time = opts.t;
  } else if (opts.t === null) {
    state.manualClock = null;
  }
  syncUI();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return {
    mode: state.mode,
    deckSource: state.deckSource,
    deckCount: state.activeDeck.length,
    heroId: activeHeroCard?.id || null,
    lightBackdrop: state.lightBackdrop,
  };
};

// Boot
async function boot() {
  holoRenderer = await createHoloRenderer(dom.holoCanvas);
  await loadLocalDeckIfAvailable();
  const initialDeck =
    params.get('deck') === 'public'
      ? 'public'
      : params.get('deck') === 'local'
      ? 'local'
      : state.localCards.length > 0
      ? 'local'
      : 'public';
  await applyDeck(initialDeck);
  if (params.get('theme') === 'light') state.lightBackdrop = true;
  else state.lightBackdrop = false;
  syncUI();
  bootReadyResolve();
  requestAnimationFrame(renderStep);
}

boot();
