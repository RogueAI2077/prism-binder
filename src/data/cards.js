/**
 * PrismBinder Public Card Catalog (MIT License)
 * ---------------------------------------------
 * All cards listed here are 100% original, copyright-clean demonstration works
 * shipped with PrismBinder. Optional local private decks can be placed in
 * `assets/local-cards.json` (git-ignored) and are auto-loaded when present.
 */

export const CARD_BACK_DEFAULT = './assets/card-back-prism.webp';

export const BUILTIN_CARDS = [
  {
    id: 'kitsune-eclipse',
    nameZh: '赤月九尾 · 001',
    nameEn: 'Kitsune Eclipse',
    setZh: 'PrismBinder 原创演示卡 · SAR 压纹',
    setEn: 'PrismBinder Original · SAR Etched Relief',
    rarity: 'SAR',
    gradeLabel: {
      topLeft: '2026 PRISM BINDER',
      subLeft: 'KITSUNE ECLIPSE - ETCHED',
      topRight: '#001',
      grade: 'PRISM 10',
      cert: 'PB-2026-0001',
    },
    defaultFinish: 'sar',
    defaultDepth: 1.45,
    defaultGlow: 1.25,
    defaultSlab: false,
    layers: {
      bg: './assets/cards/kitsune-eclipse/bg.webp',
      character: './assets/cards/kitsune-eclipse/character.webp',
      ui: './assets/cards/kitsune-eclipse/ui.webp',
      structure: './assets/cards/kitsune-eclipse/structure.webp',
    },
    thumb: './assets/cards/kitsune-eclipse/thumb.webp',
  },
  {
    id: 'astral-leviathan',
    nameZh: '星界幻龙 · 002',
    nameEn: 'Astral Leviathan',
    setZh: 'PrismBinder 原创演示卡 · 水晶碎钻',
    setEn: 'PrismBinder Original · Voronoi Crystal',
    rarity: 'MYTHIC',
    gradeLabel: {
      topLeft: '2026 PRISM BINDER',
      subLeft: 'ASTRAL LEVIATHAN - CRYSTAL',
      topRight: '#002',
      grade: 'PRISM 10',
      cert: 'PB-2026-0002',
    },
    defaultFinish: 'crystal',
    defaultDepth: 1.55,
    defaultGlow: 1.15,
    defaultSlab: false,
    layers: {
      bg: './assets/cards/astral-leviathan/bg.webp',
      character: './assets/cards/astral-leviathan/character.webp',
      ui: './assets/cards/astral-leviathan/ui.webp',
      structure: './assets/cards/astral-leviathan/structure.webp',
    },
    thumb: './assets/cards/astral-leviathan/thumb.webp',
  },
  {
    id: 'solaria-aegis',
    nameZh: '鎏金圣刃 · 003',
    nameEn: 'Solaria Aegis',
    setZh: 'PrismBinder 原创演示卡 · SP 鎏金',
    setEn: 'PrismBinder Original · Liquid Gold SP',
    rarity: 'SP GOLD',
    gradeLabel: {
      topLeft: '2026 PRISM BINDER',
      subLeft: 'SOLARIA AEGIS - LIQUID GOLD',
      topRight: '#003',
      grade: 'PRISM 10',
      cert: 'PB-2026-0003',
    },
    defaultFinish: 'gold',
    defaultDepth: 1.5,
    defaultGlow: 1.35,
    defaultSlab: false,
    layers: {
      bg: './assets/cards/solaria-aegis/bg.webp',
      character: './assets/cards/solaria-aegis/character.webp',
      ui: './assets/cards/solaria-aegis/ui.webp',
      structure: './assets/cards/solaria-aegis/structure.webp',
    },
    thumb: './assets/cards/solaria-aegis/thumb.webp',
  },
];
