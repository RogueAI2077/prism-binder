/**
 * PrismBinder WebGL HDR Holographic Card Renderer v1.1 (MIT License)
 * ------------------------------------------------------------------
 * 100% original zero-dependency WebGL 1.0 shader engine featuring:
 * - 1.48x..2.35x transparent Overscan viewport for true pop-out breakout
 * - Signed 3D parallax depth (-2.5 recessed <-> +2.5 pop-out) + GPU cast drop shadow
 * - 9 physically inspired collector card finishes covering TCG & Sports Cards:
 *   0: Cosmos Swirl (Vintage Star Holo)
 *   1: SAR Etched Relief (Concentric Fingerprint Foil)
 *   2: Voronoi Crystal Prism (Ice Facets)
 *   3: Cracked Ice (High-Contrast Metallic Sports Refractor)
 *   4: Superfractor 1/1 (Gold Vinyl Concentric Spiral Refractor)
 *   5: Manga Foil (Comic Halftone Silver + Liquid Gold Character Contour)
 *   6: Liquid Gold SP (Brushed Champagne Gold)
 *   7: HDR Contour Glow (Chromatic Dual-Pass Bloom)
 *   8: Studio Acrylic (Pure Auction Softbox)
 * - Dual-scale separable Gaussian HDR Bloom (RGBM encoded) + Filmic tone mapping
 * - Live 3D layer explode inspector mode
 */

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const BLUR_FRAG_SRC = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uSource;
uniform vec2 uTexelStep;

vec3 unpackRGBM(vec4 m) {
  return m.rgb * (m.a * 32.0);
}
vec4 packRGBM(vec3 c) {
  vec3 clamped = max(c, vec3(0.0));
  float peak = max(max(clamped.r, clamped.g), max(clamped.b, 1e-5));
  float mult = clamp(ceil((peak / 32.0) * 255.0) / 255.0, 1.0 / 255.0, 1.0);
  return vec4(clamped / (mult * 32.0), mult);
}

void main() {
  vec3 acc = vec3(0.0);
  float wSum = 0.0;
  for (int i = -4; i <= 4; i++) {
    float fi = float(i);
    float w = exp(-(fi * fi) / 7.5);
    acc += unpackRGBM(texture2D(uSource, vUv + uTexelStep * fi)) * w;
    wSum += w;
  }
  gl_FragColor = packRGBM(acc / wSum);
}
`;

const SCENE_FRAG_SRC = `
precision highp float;
varying vec2 vUv;

uniform sampler2D uBg;
uniform sampler2D uChar;
uniform sampler2D uUi;
uniform sampler2D uStruct;
uniform sampler2D uBloomNear;
uniform sampler2D uBloomWide;
uniform sampler2D uMidBg;       // Optional L1: mid-ground foliage / secondary depth plane
uniform sampler2D uForeBase;    // Optional L3: foreground cliff / pedestal plane
uniform sampler2D uFrontAccent; // Optional L5: frontmost metallic gold signature / pop-out accent
uniform sampler2D uSparkle;     // Optional Spot-Foil Twinkle Mask (R=Gold Sig, B=Steel Emblem, G=Metallic Text)
uniform sampler2D uHeroMetal;   // Optional RIGID-LOCKED Hero Weapon/Blade/Armor Layer (SAME chP Z-plane -> 0.000px drift!)

uniform vec2 uView;        // Normalized view angle (-1..+1)
uniform float uAspect;     // Card height / width (e.g. 1.4)
uniform float uDepth;      // Signed depth: -2.5 (recessed) to +2.5 (pop-out)
uniform float uGlow;       // Contour HDR glow intensity (0..2.5)
uniform float uFoil;       // Foil reflectance strength (0..1.5)
uniform float uFinish;     // 0..33 finish index
uniform float uExplode;    // 0..1 layer spread inspection
uniform float uGlowPass;   // 1.0 = emit HDR pass, 0.0 = final display pass
uniform float uPx;         // 1.0 / canvasWidth
uniform float uMidOverUi;  // 1.0 = midBg floats above card frame (e.g. back wings over ENERGY bar)
uniform float uHeroMetalOver; // 0.0 = behind character hands/hilts (weapons), 1.0 = in front of character (armor/jewelry)
uniform vec4 uMixInt1;     // Custom layer stack intensities: (burst, snow, cross, cosmos)
uniform vec2 uMixInt2;     // Custom layer stack intensities: (catEye, sequin)
uniform vec4 uMixScl1;     // Custom layer stack scales:      (burst, snow, cross, cosmos)
uniform vec2 uMixScl2;     // Custom layer stack scales:      (catEyeWidth, sequin)
uniform vec3 uLayerAlpha;  // Cutout layer opacity multipliers: (x=subject+metal, y=midBg+foreBase, z=frontAccent)
uniform float uCornerRadius; // Silhouette corner radius: 0.044 trading card, ~0.001 sharp square art poster
uniform float uTime;         // Continuous clock (seconds) for liquid flowing foil & caustic ribbons
uniform float uFlow;         // 0.0 = classic tilt-only (index.html default), 0..1 = flowing liquid iridescence + lenticular sheen

vec4 packRGBM(vec3 c) {
  vec3 clamped = max(c, vec3(0.0));
  float peak = max(max(clamped.r, clamped.g), max(clamped.b, 1e-5));
  float mult = clamp(ceil((peak / 32.0) * 255.0) / 255.0, 1.0 / 255.0, 1.0);
  return vec4(clamped / (mult * 32.0), mult);
}
vec3 unpackRGBM(vec4 m) {
  return m.rgb * (m.a * 32.0);
}

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}
vec2 hash22(vec2 p) {
  float n = sin(dot(p, vec2(41.0, 289.0)));
  return fract(vec2(262144.0, 32768.0) * n);
}

vec3 prismPalette(float t) {
  return 0.54 + 0.46 * cos(6.28318 * (t + vec3(0.0, 0.31, 0.64)));
}

float roundedCardMask(vec2 p, float rad) {
  vec2 halfSize = vec2(0.5, 0.5 * uAspect);
  vec2 q = abs((p - 0.5) * vec2(1.0, uAspect)) - (halfSize - vec2(rad));
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
  return 1.0 - smoothstep(-uPx * 1.6, uPx * 1.6, dist);
}

float inBounds(vec2 p) {
  return step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
}

// Voronoi facets: vec3(facetFlash, edgeLine, facetSeed)
vec3 voronoiFacets(vec2 p, vec2 viewDir, vec2 density, float sharpness) {
  vec2 scaled = p * density;
  vec2 cell = floor(scaled);
  vec2 frac = fract(scaled);
  float minD = 8.0;
  float secD = 8.0;
  vec2 bestId = vec2(0.0);

  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 neighbor = vec2(float(x), float(y));
      vec2 rnd = hash22(cell + neighbor);
      vec2 pt = neighbor + 0.14 + 0.72 * rnd;
      float d = length(pt - frac);
      if (d < minD) {
        secD = minD;
        minD = d;
        bestId = cell + neighbor;
      } else if (d < secD) {
        secD = d;
      }
    }
  }
  vec2 nrm = normalize((hash22(bestId) - 0.5) * 2.0 + vec2(0.001));
  float align = max(0.0, dot(nrm, normalize(viewDir + vec2(0.16, -0.14))));
  float flash = pow(align, sharpness);
  float edge = 1.0 - smoothstep(0.012, 0.065, secD - minD);
  return vec3(flash, edge, hash21(bestId));
}

// Sharp per-flake 3D angular specular helper (zero fog when dark, crisp diamond flash on align!)
float flakeSpec(vec2 seed, vec2 viewDir, float sharpness) {
  vec2 tilt = (seed - 0.5) * 1.75;
  vec3 nrm = normalize(vec3(tilt, 0.82));
  vec3 h = normalize(vec3(viewDir.x * 1.40 + 0.14, viewDir.y * 1.20 - 0.12, 1.0));
  return pow(max(0.0, dot(nrm, h)), sharpness);
}

// Golden-angle / irrational 2D rotation to eliminate ALL mechanical square-grid repetition!
vec2 rot2(vec2 v, float a) {
  float c = cos(a), s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

// Real Physical Under-Ink Foil Blend (Foil sits BENEATH translucent CMYK ink!)
// Keeps pure black outlines razor-sharp, tints midtones with authentic metallic refraction,
// and lets ONLY blazing HDR diamond pinpoints (> 0.72) punch straight through!
vec3 blendUnderInkFoil(vec3 baseRgb, vec3 foilRgb, float amount) {
  float inkLum = dot(baseRgb, vec3(0.299, 0.587, 0.114));
  float underInk = smoothstep(0.025, 0.24, inkLum);
  vec3 metallicCarrier = mix(baseRgb * 1.38 + vec3(0.16), vec3(1.0), 0.54);
  vec3 underFoil = foilRgb * metallicCarrier * (0.28 + 0.72 * underInk);
  vec3 hotPinpoint = max(foilRgb - vec3(0.72), vec3(0.0)) * 1.30;
  return baseRgb + (underFoil + hotPinpoint) * amount;
}

// Crisp regular hexagon SDF (for mirror confetti sequins!)
float hexDist(vec2 p) {
  p = abs(p);
  return max(dot(p, normalize(vec2(1.0, 1.7320508))), p.x);
}

// 0: Vintage Cosmos Master Holo (经典星云闪 — ONE Unified Random Non-Grid Foil!)
// Organically fuses: metallic rainbow sweep + translucent Cosmos orbs & rings + dotted galaxy swirls
// + random delicate 4-point cross-stars + fine diamond glitter dust! Zero cartoon stickers, zero fog!
vec3 cosmosHolo(vec2 p, vec2 viewDir, float lightBand, vec3 spectrum, float scale) {
  vec3 acc = vec3(0.0);
  vec2 pa = vec2(p.x, p.y * uAspect);
  float invS = 1.0 / clamp(scale, 0.35, 2.5);

  // Rolling metallic spotlight gate (foil ignites richly where light hits, stays clean outside!)
  float diagPos = p.x * 0.72 + p.y * 0.44 + viewDir.x * 0.92 + viewDir.y * 0.46;
  float spotWave = 0.22 + 0.78 * pow(0.5 + 0.5 * cos(diagPos * 4.4), 2.4);
  float activeLight = clamp(spotWave * (0.45 + 0.95 * lightBand), 0.0, 1.35);

  // Subtle brushed rainbow metallic sheen under the ink
  float microBrush = 0.88 + 0.12 * sin((pa.x * 220.0 - pa.y * 140.0) + viewDir.x * 8.0);
  acc += mix(vec3(0.42, 0.86, 1.0), spectrum, 0.68) * pow(lightBand, 1.9) * spotWave * microBrush * 0.24;

  // Layer 1 (Rotated 23°): Organic translucent Cosmos Orbs & Thin Refractive Rings (varied sizes, NEVER opaque white!)
  vec2 uvA = rot2(pa + viewDir * 0.055, 0.40) * (9.2 * invS);
  vec2 idA = floor(uvA);
  vec2 fA = fract(uvA) - 0.5;
  vec2 rA = hash22(idA + 1.7);
  vec2 rA2 = hash22(idA + 53.1);
  vec2 qA = fA - (rA - 0.5) * 0.46;
  float distA = length(qA);
  float radA = 0.045 + 0.115 * pow(rA2.x, 1.4);
  float orbFill = smoothstep(radA, radA * 0.25, distA) * step(0.42, rA.x);
  float orbRing = smoothstep(radA + 0.018, radA, distA) * smoothstep(radA - 0.030, radA - 0.008, distA) * step(0.52, rA2.y);
  float flA = flakeSpec(rA, viewDir * 1.1, 8.5);
  vec3 orbHue = prismPalette(rA.x * 2.1 + rA2.y * 0.9 + viewDir.x * 1.3 - viewDir.y * 0.8);
  acc += mix(orbHue, vec3(1.0), flA * 0.42) * (orbFill * 0.68 + orbRing * 0.92) * (0.12 + 1.15 * flA) * activeLight;

  // Layer 2 (Rotated -37°): Fine clustered holographic cosmos micro-bubbles & pinpoint stars
  vec2 uvB = rot2(pa - viewDir * 0.045 + vec2(0.37, 0.19), -0.65) * (19.5 * invS);
  vec2 idB = floor(uvB);
  vec2 fB = fract(uvB) - 0.5;
  vec2 rB = hash22(idB + 17.3);
  vec2 qB = fB - (rB - 0.5) * 0.52;
  float radB = 0.042 + 0.068 * rB.y;
  float dotB = smoothstep(radB, radB * 0.35, length(qB)) * step(0.46, rB.x);
  float flB = flakeSpec(rB.yx, viewDir * 1.25 + vec2(-0.16, 0.12), 11.5);
  vec3 hueB = prismPalette(rB.y * 2.4 - viewDir.x * 1.5 + viewDir.y * 0.9);
  acc += mix(hueB, vec3(1.0, 0.98, 0.92), flB * 0.68) * dotB * flB * 1.55 * (0.35 + 0.85 * spotWave);

  // Layer 3 (Rotated +51°): Random delicate hairline 4-point optical diffraction cross-stars (scattered naturally!)
  vec2 uvC = rot2(pa + viewDir * 0.03 + vec2(0.11, 0.43), 0.89) * (11.2 * invS);
  vec2 idC = floor(uvC);
  vec2 fC = fract(uvC) - 0.5;
  vec2 rC = hash22(idC + 41.7);
  vec2 sc = fC - (rC - 0.5) * 0.44;
  vec2 scScr = rot2(sc, -0.89);
  float starSize = 0.75 + 0.65 * rC.x;
  float armH = exp(-abs(scScr.y) * 76.0) * exp(-abs(scScr.x) * (5.2 / starSize));
  float armV = exp(-abs(scScr.x) * 76.0) * exp(-abs(scScr.y) * (5.2 / starSize));
  float coreC = exp(-length(scScr) * 30.0);
  float flC = flakeSpec(rC, viewDir * 1.3, 10.5) * step(0.56, rC.y);
  vec3 starCol = mix(prismPalette(rC.x * 1.9 + viewDir.x * 1.4), vec3(1.0), 0.55);
  acc += (starCol * (armH + armV) * 0.95 + vec3(1.0) * coreC * 1.35) * flC * (0.45 + 1.10 * activeLight);

  // Layer 4 (Rotated -18°): Random micro-crystalline diamond glitter dust (gives real-card crisp sparkle!)
  vec2 uvD = rot2(pa + viewDir * 0.012, -0.31) * (145.0 * mix(1.0, invS, 0.45));
  vec2 rD = hash22(floor(uvD) + 73.9);
  float dustSpec = step(0.925, rD.x) * flakeSpec(rD, viewDir * 1.55, 13.0);
  vec3 dustCol = mix(prismPalette(rD.y * 3.0 + viewDir.x * 2.0), vec3(1.0), 0.55);
  acc += dustCol * dustSpec * 1.85 * (0.30 + 1.05 * spotWave);

  // Layer 5: Signature Dotted Galaxy Swirls (星云点阵漩涡 — curved beads of iridescent dots!)
  vec2 sw1 = pa - vec2(0.28 + viewDir.x * 0.04, 0.66 * uAspect + viewDir.y * 0.03);
  float swR1 = length(sw1) * invS;
  float swA1 = atan(sw1.y, sw1.x);
  float swArm1 = pow(max(0.0, sin(swA1 * 2.0 - swR1 * 42.0 + viewDir.x * 3.8)), 10.0);
  float swBeads1 = 0.35 + 0.65 * pow(max(0.0, cos(swR1 * 135.0 - swA1 * 4.0)), 3.0);
  float swMask1 = smoothstep(0.20, 0.04, swR1) * smoothstep(0.012, 0.036, swR1);
  float swGate1 = pow(max(0.0, dot(normalize(viewDir + vec2(0.06, -0.02)), vec2(0.72, -0.48))), 1.8);
  acc += mix(vec3(0.56, 0.94, 1.0), spectrum, 0.50) * swArm1 * swBeads1 * swMask1 * (0.14 + 1.15 * swGate1);

  vec2 sw2 = pa - vec2(0.74 - viewDir.x * 0.035, 0.30 * uAspect - viewDir.y * 0.025);
  float swR2 = length(sw2) * invS;
  float swA2 = atan(sw2.y, sw2.x);
  float swArm2 = pow(max(0.0, sin(swA2 * 2.0 + swR2 * 44.0 - viewDir.x * 3.6)), 10.0);
  float swBeads2 = 0.35 + 0.65 * pow(max(0.0, cos(swR2 * 140.0 + swA2 * 4.0)), 3.0);
  float swMask2 = smoothstep(0.18, 0.038, swR2) * smoothstep(0.010, 0.034, swR2);
  float swGate2 = pow(max(0.0, dot(normalize(viewDir + vec2(-0.05, 0.02)), vec2(-0.68, 0.52))), 1.8);
  acc += mix(vec3(1.0, 0.86, 0.56), spectrum, 0.45) * swArm2 * swBeads2 * swMask2 * (0.12 + 1.05 * swGate2);

  return acc;
}

// 1: Japanese SAR Concentric Etched Fingerprint Relief
float sarEtchedGrooves(vec2 p, vec2 viewDir) {
  vec2 q = (p - vec2(0.5, 0.52)) * vec2(1.0, uAspect);
  float r = length(q);
  float warp = sin(q.x * 11.0 + q.y * 7.0) * 0.018 + cos(q.y * 14.0 - q.x * 9.0) * 0.014;
  float ridge = sin((r + warp) * 185.0);
  vec2 radialDir = normalize(q + vec2(0.0001));
  float aniso = 0.5 + 0.5 * dot(radialDir, normalize(viewDir + vec2(0.25, -0.35)));
  float sheenBand = pow(max(0.0, 1.0 - abs(fract(p.x * 0.62 + p.y * 0.42 + viewDir.x * 1.45 + viewDir.y * 0.75) - 0.5) * 2.0), 2.8);
  return (0.45 + 0.55 * ridge) * aniso * (0.28 + 1.15 * sheenBand);
}

// 4: Sports Card Superfractor 1/1 Concentric Gold Vinyl Spiral
vec3 superfractorGold(vec2 p, vec2 viewDir) {
  vec2 q = (p - vec2(0.5, 0.5)) * vec2(1.0, uAspect);
  float r = length(q);
  float a = atan(q.y, q.x);
  // Iconic tight concentric spiral vinyl grooves + sweeping radial starburst reflection
  float rings = 0.5 + 0.5 * sin(r * 135.0 + a * 3.0 - viewDir.x * 5.0);
  float radialRays = pow(abs(cos(a * 4.0 + viewDir.x * 3.2 - viewDir.y * 2.0)), 3.2);
  float vinylRingBand = pow(0.5 + 0.5 * sin(r * 28.0 - viewDir.x * 3.5 - viewDir.y * 2.2), 2.4);
  vec3 goldDark = vec3(0.76, 0.48, 0.06);
  vec3 goldMid  = vec3(0.99, 0.78, 0.22);
  vec3 goldHot  = vec3(1.00, 0.97, 0.78);
  vec3 gCol = mix(goldDark, goldMid, rings * 0.6 + vinylRingBand * 0.4);
  gCol = mix(gCol, goldHot, pow(radialRays * rings, 1.6) * 0.85);
  return gCol * (0.34 + 0.78 * radialRays + 0.25 * vinylRingBand);
}

// 5: Manga Rare Silver Halftone Ink + Metallic Sweep
vec3 mangaSilverFoil(vec2 p, vec2 viewDir, float lightBand) {
  vec2 dotGrid = fract(p * vec2(84.0, 118.0)) - 0.5;
  float halftone = smoothstep(0.36, 0.14, length(dotGrid));
  float diagHatch = 0.5 + 0.5 * sin((p.x * 240.0 - p.y * 240.0) + viewDir.x * 4.0);
  vec3 coolSilver = mix(vec3(0.62, 0.70, 0.82), vec3(0.96, 0.98, 1.0), lightBand);
  return coolSilver * (halftone * 0.28 + diagHatch * lightBand * 0.32 + lightBand * 0.24);
}

// 10: Kaboom Comic Starburst Radial Rays
vec3 kaboomStarburst(vec2 p, vec2 viewDir, vec3 spectrum) {
  vec2 q = (p - vec2(0.5, 0.46)) * vec2(1.0, uAspect);
  float r = length(q);
  float a = atan(q.y, q.x);
  float raysA = pow(0.5 + 0.5 * cos(a * 14.0 + viewDir.x * 3.8 - viewDir.y * 2.2), 4.0);
  float raysB = pow(0.5 + 0.5 * sin(a * 28.0 - viewDir.x * 5.0 + r * 6.0), 6.0);
  float ringPulse = 0.5 + 0.5 * sin(r * 26.0 - viewDir.x * 6.0);
  vec3 colA = mix(vec3(0.45, 0.92, 1.0), spectrum, 0.45);
  return colA * (raysA * 0.72 + raysB * 0.55) * (0.45 + 0.55 * ringPulse) * smoothstep(0.04, 0.28, r);
}

// 11: Japanese 151 Master Ball / Poké Ball Reverse Holo Micro-Etching
vec3 masterballHolo(vec2 p, vec2 viewDir, float lightBand, vec3 spectrum) {
  vec2 grid = (p + viewDir * 0.03) * vec2(5.0, 7.0);
  vec2 f = fract(grid) - 0.5;
  float r = length(f);
  float outerRing = smoothstep(0.36, 0.33, r) * smoothstep(0.24, 0.27, r);
  float centerBtn = smoothstep(0.11, 0.08, r) * smoothstep(0.03, 0.055, r);
  float midBand = smoothstep(0.045, 0.02, abs(f.y)) * step(0.10, r) * step(r, 0.34);
  float mMark = smoothstep(0.035, 0.015, abs(abs(f.x) - 0.14)) * step(0.10, f.y) * step(f.y, 0.24);
  float pattern = clamp(outerRing + centerBtn + midBand + mMark * 0.85, 0.0, 1.0);
  vec3 tint = mix(vec3(0.84, 0.92, 1.0), spectrum, 0.55);
  return tint * (pattern * (0.35 + 0.85 * lightBand) + lightBand * 0.22);
}

// 12: Panini Prizm / Topps Chrome Liquid Silver Refractor
vec3 silverPrizm(vec2 p, vec2 viewDir, float lightBand, vec3 spectrum) {
  float sweep1 = pow(max(0.0, 1.0 - abs(fract(p.x * 0.55 - p.y * 0.35 + viewDir.x * 1.45 + viewDir.y * 0.85) - 0.5) * 2.0), 2.4);
  float sweep2 = pow(max(0.0, 1.0 - abs(fract(p.x * 0.95 + p.y * 0.52 - viewDir.x * 1.15) - 0.5) * 2.0), 4.0);
  float hairline = 0.5 + 0.5 * sin(p.x * 380.0 + viewDir.x * 6.0);
  vec3 liquidChrome = mix(vec3(0.86, 0.90, 0.96), spectrum * 0.55 + vec3(0.62), 0.46);
  return liquidChrome * (sweep1 * 0.62 + sweep2 * 0.44 + hairline * sweep1 * 0.16);
}

// 13: Mojo / Wave Shimmer Metallic Ripple Bars
vec3 mojoWaveFoil(vec2 p, vec2 viewDir, float lightBand, vec3 spectrum) {
  float waveA = 0.5 + 0.5 * sin(p.y * 78.0 + sin(p.x * 22.0 + viewDir.x * 3.5) * 2.4 - viewDir.y * 6.5);
  float waveB = 0.5 + 0.5 * sin(p.x * 62.0 + cos(p.y * 18.0 - viewDir.y * 3.2) * 2.1 + viewDir.x * 5.8);
  float ridge = pow(waveA * 0.65 + waveB * 0.35, 3.0);
  vec3 tint = mix(vec3(0.55, 0.92, 1.0), spectrum, 0.50);
  return tint * ridge * (0.45 + 0.95 * lightBand);
}

// 14: Disco Prizm / Dragon Scale Diamond Facet Sparkles
vec3 discoScales(vec2 p, vec2 viewDir, vec3 spectrum) {
  vec2 g = p * vec2(18.0, 25.0);
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float diamond = 1.0 - smoothstep(0.28, 0.48, abs(f.x) + abs(f.y));
  vec2 rnd = hash22(id + 9.1);
  float flash = pow(max(0.0, cos(rnd.x * 6.283 + viewDir.x * 6.5 + viewDir.y * 5.0)), 4.5);
  vec3 col = mix(vec3(0.82, 0.95, 1.0), spectrum, 0.52);
  return col * diamond * (0.16 + 1.35 * flash);
}

// 15: Liquid Chrome (Molten Mercury Specular Ripples)
vec3 liquidChrome(vec2 p, vec2 viewDir) {
  vec2 q = p * vec2(5.2, 7.2);
  float w1 = sin(q.x * 1.6 + sin(q.y * 1.4 + viewDir.x * 3.4) * 1.6 + viewDir.y * 2.2);
  float w2 = cos(q.y * 1.9 - sin(q.x * 1.5 - viewDir.y * 3.2) * 1.5 - viewDir.x * 2.6);
  float env = 0.5 + 0.5 * sin((w1 + w2) * 2.3 + p.x * 3.0 + viewDir.x * 4.2);
  float horizon = smoothstep(0.18, 0.52, env) * (1.0 - smoothstep(0.68, 0.96, env) * 0.35);
  float spec = pow(max(0.0, env), 6.0);
  vec3 chrome = mix(vec3(0.16, 0.20, 0.28), vec3(0.88, 0.93, 1.0), horizon);
  chrome += vec3(1.0, 0.99, 0.96) * spec * 0.95;
  return chrome;
}

// 16: Cathedral Stained Glass (Leaded Jewel Voronoi + Backlit Shafts)
vec3 stainedGlass(vec2 p, vec2 viewDir, float lightBand) {
  vec2 g = p * vec2(7.5, 10.5);
  vec2 n = floor(g);
  vec2 f = fract(g);
  float md1 = 8.0;
  float md2 = 8.0;
  vec2 bestId = vec2(0.0);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 off = vec2(float(i), float(j));
      vec2 id = n + off;
      vec2 pt = off + 0.14 + 0.72 * hash22(id + 3.7) - f;
      float d = length(pt);
      if (d < md1) {
        md2 = md1;
        md1 = d;
        bestId = id;
      } else if (d < md2) {
        md2 = d;
      }
    }
  }
  float lead = smoothstep(0.035, 0.085, md2 - md1);
  vec2 h = hash22(bestId + 17.3);
  vec3 jewel = prismPalette(h.x * 1.4 + h.y * 0.35 + viewDir.x * 0.22);
  float backlit = 0.45 + 0.85 * pow(max(0.0, cos(h.x * 6.283 + viewDir.x * 3.2 - viewDir.y * 2.6)), 2.2);
  return jewel * lead * (backlit * 0.65 + lightBand * 0.35) - vec3(0.18) * (1.0 - lead);
}

// 17: Aurora Silk (Anisotropic Satin Weave + Boreal Spectral Ribbons)
vec3 auroraSilk(vec2 p, vec2 viewDir, float lightBand) {
  float wave = sin(p.x * 7.5 + viewDir.x * 3.8) * 0.35 + cos(p.y * 5.2 - viewDir.y * 3.0) * 0.28;
  float ribbonA = pow(max(0.0, 1.0 - abs(sin((p.y * 3.8 + wave) * 3.14159 + viewDir.x * 2.2))), 3.5);
  float ribbonB = pow(max(0.0, 1.0 - abs(cos((p.x * 2.8 - p.y * 2.2 + wave) * 3.14159 - viewDir.y * 2.5))), 4.0);
  float threads = 0.86 + 0.14 * sin((p.y + wave * 0.12) * 460.0);
  vec3 borealis = mix(vec3(0.24, 0.92, 0.76), vec3(0.56, 0.62, 1.0), 0.5 + 0.5 * sin(p.x * 4.0 + viewDir.x * 3.0));
  vec3 roseGold = vec3(1.0, 0.72, 0.86);
  return (borealis * ribbonA * 0.68 + roseGold * ribbonB * 0.45) * threads * (0.55 + 0.75 * lightBand);
}

// 18: Cyber Scanline (Micro-CRT + Telemetry Hex + Laser Bar)
vec3 cyberScan(vec2 p, vec2 viewDir) {
  float scan = 0.5 + 0.5 * sin(p.y * 420.0);
  float barPos = fract(0.5 + viewDir.y * 0.95 + viewDir.x * 0.35);
  float laser = pow(max(0.0, 1.0 - abs(p.y - barPos) * 8.5), 3.0);
  vec2 g = fract(p * vec2(26.0, 36.0)) - 0.5;
  float gridLine = max(smoothstep(0.46, 0.49, abs(g.x)), smoothstep(0.46, 0.49, abs(g.y)));
  vec3 cyan = vec3(0.24, 0.90, 1.0);
  vec3 amber = vec3(1.0, 0.74, 0.30);
  return cyan * (laser * 0.85 + gridLine * (0.14 + 0.48 * laser) + scan * 0.08) + amber * pow(laser, 3.0) * 0.45;
}

// 19: Mother of Pearl (Organic Lacquerware Abalone Nacre Iridescence)
vec3 motherOfPearl(vec2 p, vec2 viewDir, float lightBand) {
  vec2 q = p * vec2(3.6, 5.0);
  float swirl = sin(q.x * 1.8 + cos(q.y * 2.1 + viewDir.x * 2.4) * 1.4)
              + cos(q.y * 1.7 - sin(q.x * 1.9 - viewDir.y * 2.2) * 1.3);
  float phase = swirl * 0.28 + viewDir.x * 0.55 + viewDir.y * 0.35;
  vec3 nacre = 0.76 + 0.24 * cos(6.28318 * (phase + vec3(0.05, 0.33, 0.62)));
  float sheen = 0.38 + 0.62 * pow(0.5 + 0.5 * sin(swirl * 3.2 + viewDir.x * 4.5), 2.0);
  return nacre * sheen * (0.48 + 0.62 * lightBand);
}

// 20: Brushed Titanium (Directional Anisotropic Hardware Metal Grain)
vec3 brushedTitanium(vec2 p, vec2 viewDir) {
  float streak = hash21(vec2(floor(p.x * 22.0), floor(p.y * 560.0)));
  float fine = 0.5 + 0.5 * sin(p.y * 740.0 + streak * 6.283);
  float anisoA = pow(max(0.0, 1.0 - abs((p.x * 0.85 - p.y * 0.22) - (0.52 - viewDir.x * 0.65)) * 2.4), 2.6);
  float anisoB = pow(max(0.0, 1.0 - abs((p.x * 0.65 + p.y * 0.30) - (0.48 + viewDir.x * 0.52)) * 3.8), 3.6);
  vec3 tiCool = vec3(0.76, 0.79, 0.84);
  vec3 tiWarm = vec3(0.95, 0.90, 0.80);
  vec3 metal = mix(tiCool, tiWarm, anisoA * 0.7 + 0.2);
  return metal * (anisoA * 0.54 + anisoB * 0.34) * (0.72 + 0.28 * fine);
}

// 21: Cotton Letterpress (Warm Museum Rag Paper + Subtle Foil Edge Catchlight)
vec3 cottonLetterpress(vec2 p, vec2 viewDir, float lightBand) {
  float fiberA = hash21(floor(p * vec2(260.0, 360.0)));
  float fiberB = hash21(floor(p * vec2(110.0, 420.0) + 19.0));
  float rag = (fiberA * 0.6 + fiberB * 0.4 - 0.5) * 0.14;
  float raking = pow(max(0.0, 1.0 - length((p - vec2(0.5 - viewDir.x * 0.45, 0.42 - viewDir.y * 0.45)) * vec2(1.0, 0.85))), 2.2);
  vec3 warmPaper = vec3(0.98, 0.95, 0.88);
  return vec3(rag) + warmPaper * (raking * 0.16 + lightBand * 0.12);
}

// 22: Oil Impasto (Directional Painterly Brushstroke Bump Relief)
vec3 oilImpasto(vec2 p, vec2 viewDir, float lightBand) {
  vec2 rot = vec2(p.x * 0.82 - p.y * 0.57, p.x * 0.57 + p.y * 0.82);
  float stroke = sin(rot.y * 185.0 + sin(rot.x * 28.0) * 3.2);
  float bristle = sin(rot.y * 520.0 + hash21(floor(rot * vec2(16.0, 90.0))) * 6.28);
  float canvasWeave = sin(p.x * 340.0) * sin(p.y * 460.0) * 0.15;
  float ridge = smoothstep(0.15, 0.95, stroke * 0.65 + bristle * 0.35);
  float angleCatch = 0.45 + 0.55 * sin(viewDir.x * 3.2 - viewDir.y * 2.4 + rot.x * 4.0);
  return vec3(1.0, 0.96, 0.88) * (ridge * angleCatch * (0.24 + 0.38 * lightBand) + canvasWeave * 0.18);
}

// 23: Water Caustics (Shimmering Underwater Sunlight Caustic Lattice)
vec3 waterCaustics(vec2 p, vec2 viewDir) {
  vec2 q = p * vec2(5.5, 7.6);
  float t1 = viewDir.x * 3.4 + viewDir.y * 1.8;
  float t2 = -viewDir.y * 3.1 + viewDir.x * 2.0;
  float w1 = sin(q.x * 1.7 + q.y * 1.1 + t1 + sin(q.y * 1.5 - t2) * 1.1);
  float w2 = sin(q.x * 1.2 - q.y * 1.8 + t2 + cos(q.x * 1.4 + t1) * 1.1);
  float w3 = cos((q.x + q.y) * 1.4 - t1 * 0.7);
  float net = pow(max(0.0, 1.0 - abs(w1 + w2 * 0.85) * 0.58), 4.2)
            + pow(max(0.0, 1.0 - abs(w2 - w3 * 0.75) * 0.62), 5.0) * 0.65;
  vec3 aqua = mix(vec3(0.32, 0.90, 1.0), vec3(0.95, 0.99, 1.0), clamp(net * 0.7, 0.0, 1.0));
  return aqua * net * 0.82;
}

// Helper A: Pretty Crisp 6-Arm Geometric Crystal Snowflake (雪花晶闪 — Restored per User Request!)
float snowflakeShape(vec2 q, float rot) {
  q = rot2(q, rot);
  float r = length(q);
  float a = atan(q.y, q.x);
  float sector = 1.04719755;
  a = abs(mod(a + sector * 0.5, sector) - sector * 0.5);
  vec2 sp = vec2(cos(a), sin(a)) * r;
  float mainArm = smoothstep(0.020, 0.007, sp.y) * smoothstep(0.35, 0.31, sp.x);
  vec2 b1 = sp - vec2(0.14, 0.0);
  float d1 = abs(b1.y - b1.x * 0.78);
  float br1 = smoothstep(0.017, 0.006, d1) * step(0.0, b1.x) * smoothstep(0.12, 0.095, length(b1));
  vec2 b2 = sp - vec2(0.24, 0.0);
  float d2 = abs(b2.y - b2.x * 0.78);
  float br2 = smoothstep(0.015, 0.005, d2) * step(0.0, b2.x) * smoothstep(0.085, 0.068, length(b2));
  float core = smoothstep(0.054, 0.032, hexDist(q));
  return clamp(max(max(mainArm, core), max(br1, br2)), 0.0, 1.0);
}

// Helper B: Ultra-delicate 6-ray SV Pokémon Star-Frost Crystal (冰晶星纹闪!)
float svFrostStar(vec2 q, float rot) {
  q = rot2(q, rot);
  float r = length(q);
  float a = atan(q.y, q.x);
  float sector = 1.04719755;
  a = abs(mod(a + sector * 0.5, sector) - sector * 0.5);
  vec2 sp = vec2(cos(a), sin(a)) * r;
  float needle = exp(-abs(sp.y) * 95.0) * exp(-sp.x * 6.5);
  float facet = exp(-abs(sp.y - (sp.x - 0.09) * 0.75) * 105.0) * step(0.09, sp.x) * exp(-(sp.x - 0.09) * 18.0) * 0.55;
  float core = exp(-r * 28.0) * 0.95;
  return clamp(needle + facet + core, 0.0, 1.5);
}

// 24: Restored Crisp 6-Arm Snowflake Crystal Foil (雪花晶闪 — Clean Non-Grid Crystal Snowflakes + Ice Sparkles!)
vec3 snowflakeHolo(vec2 p, vec2 viewDir, float lightBand, vec3 spectrum, float scale) {
  vec3 acc = vec3(0.0);
  vec2 pa = vec2(p.x, p.y * uAspect);
  float invS = 1.0 / clamp(scale, 0.35, 2.5);
  acc += mix(vec3(0.74, 0.94, 1.0), spectrum, 0.30) * pow(lightBand, 2.8) * 0.14;

  // Rotated Layer A: Bold crisp 6-arm crystal snowflakes
  vec2 uvA = rot2(pa + viewDir * 0.038, 0.27) * (6.8 * invS);
  vec2 idA = floor(uvA);
  vec2 fA = fract(uvA) - 0.5;
  vec2 rA = hash22(idA + 3.1);
  vec2 qA = (fA - (rA - 0.5) * 0.34) * (0.90 + 0.44 * rA.x);
  float flakeA = snowflakeShape(qA, rA.y * 3.14159);
  float specA = flakeSpec(rA, viewDir * 1.15, 8.5) * step(0.28, rA.x);
  vec3 prismA = prismPalette(rA.x * 1.8 + rA.y * 0.6 + viewDir.x * 1.4 - viewDir.y * 0.9);
  vec3 iceCol = mix(vec3(0.84, 0.96, 1.0), mix(vec3(1.0), prismA, 0.48), specA);
  acc += iceCol * flakeA * (0.14 + 1.75 * specA) * (0.60 + 0.80 * lightBand) + vec3(1.0) * exp(-length(qA) * 26.0) * specA * 1.0;

  // Rotated Layer B: Mid-size snowflakes flashing at complementary angles
  vec2 uvB = rot2(pa - viewDir * 0.045 + vec2(0.41, 0.19), -0.52) * (12.0 * invS);
  vec2 idB = floor(uvB);
  vec2 fB = fract(uvB) - 0.5;
  vec2 rB = hash22(idB + 27.9);
  float flakeB = snowflakeShape((fB - (rB - 0.5) * 0.36) * 1.10, rB.x * 3.14159);
  float specB = flakeSpec(rB.yx, viewDir * 1.28 - vec2(0.15, -0.10), 10.5) * step(0.36, rB.y);
  acc += mix(vec3(0.92, 0.98, 1.0), spectrum, 0.32) * flakeB * (0.06 + 1.85 * specB);

  // Layer C: Fine sparkling ice-diamond frost dust
  vec2 uvC = rot2(pa, 0.19) * (135.0 * mix(1.0, invS, 0.45));
  vec2 rC = hash22(floor(uvC) + 7.7);
  float micro = step(0.935, rC.x) * flakeSpec(rC, viewDir * 1.45, 13.5);
  acc += vec3(0.92, 0.98, 1.0) * micro * 1.95;
  return acc;
}

// 33: Authentic SV Pokémon Star-Frost Crystal Lattice (冰晶星纹闪 — Delicate 6-Ray Frost Needles!)
vec3 svStarFrostHolo(vec2 p, vec2 viewDir, float lightBand, vec3 spectrum) {
  vec3 acc = vec3(0.0);
  vec2 pa = vec2(p.x, p.y * uAspect);
  float spot = 0.20 + 0.80 * pow(0.5 + 0.5 * cos((p.x * 0.68 - p.y * 0.42 + viewDir.x * 1.15 + viewDir.y * 0.55) * 4.2), 2.2);
  acc += mix(vec3(0.70, 0.92, 1.0), spectrum, 0.35) * pow(lightBand, 2.5) * spot * 0.16;
  vec2 uvA = rot2(pa + viewDir * 0.035, 0.31) * 9.8;
  vec2 idA = floor(uvA);
  vec2 fA = fract(uvA) - 0.5;
  vec2 rA = hash22(idA + 3.1);
  float starA = svFrostStar((fA - (rA - 0.5) * 0.42) * (0.95 + 0.55 * rA.x), rA.y * 1.047);
  float specA = flakeSpec(rA, viewDir * 1.25, 9.5) * step(0.38, rA.x);
  acc += mix(vec3(0.76, 0.95, 1.0), mix(vec3(1.0), spectrum, 0.42), specA) * starA * specA * 1.35 * (0.45 + 0.95 * spot);
  vec2 uvB = rot2(pa - viewDir * 0.04 + vec2(0.31, 0.17), -0.58) * 17.5;
  vec2 idB = floor(uvB);
  vec2 fB = fract(uvB) - 0.5;
  vec2 rB = hash22(idB + 27.9);
  float starB = svFrostStar((fB - (rB - 0.5) * 0.46) * 1.15, rB.x * 1.047);
  float specB = flakeSpec(rB.yx, viewDir * 1.38 - vec2(0.14, -0.10), 12.0) * step(0.45, rB.y);
  acc += mix(vec3(0.88, 0.97, 1.0), spectrum, 0.35) * starB * specB * 1.45;
  vec2 uvC = rot2(pa, 0.21) * 165.0;
  vec2 rC = hash22(floor(uvC) + 7.7);
  acc += vec3(0.90, 0.98, 1.0) * step(0.92, rC.x) * flakeSpec(rC, viewDir * 1.5, 13.5) * 1.95 * (0.35 + 0.90 * spot);
  return acc;
}

// 25: Authentic Japanese Holo Chromatic Cross-Star (细针十字星 — Organic Non-Grid RGB Diffraction Stars!)
vec3 crossStarHolo(vec2 p, vec2 viewDir, float lightBand, vec3 spectrum, float scale) {
  vec3 acc = vec3(0.0);
  vec2 pa = vec2(p.x, p.y * uAspect);
  float invS = 1.0 / clamp(scale, 0.35, 2.5);
  float sheen = pow(max(0.0, 1.0 - abs(fract(p.x * 0.78 - p.y * 0.42 + viewDir.x * 1.65 + viewDir.y * 0.75) - 0.5) * 2.0), 3.6);
  acc += mix(vec3(0.75, 0.92, 1.0), spectrum, 0.52) * sheen * 0.16;

  vec2 uvA = rot2(pa + viewDir * 0.03, 0.52) * (8.6 * invS);
  vec2 idA = floor(uvA);
  vec2 fA = fract(uvA) - 0.5;
  vec2 rA = hash22(idA + 11.4);
  vec2 qA = rot2(fA - (rA - 0.5) * 0.42, -0.52);
  float flA = flakeSpec(rA, viewDir * 1.25, 9.0) * step(0.38, rA.x);
  float hR = exp(-abs(qA.y) * 90.0) * exp(-abs(qA.x + 0.020) * 4.4);
  float hG = exp(-abs(qA.y) * 96.0) * exp(-abs(qA.x) * 4.8);
  float hB = exp(-abs(qA.y) * 90.0) * exp(-abs(qA.x - 0.020) * 4.4);
  float vR = exp(-abs(qA.x) * 90.0) * exp(-abs(qA.y + 0.020) * 4.4);
  float vG = exp(-abs(qA.x) * 96.0) * exp(-abs(qA.y) * 4.8);
  float vB = exp(-abs(qA.x) * 90.0) * exp(-abs(qA.y - 0.020) * 4.4);
  float coreA = exp(-length(qA) * 32.0);
  vec3 starA = vec3(hR + vR, hG + vG, hB + vB) * 1.15 + vec3(1.0) * coreA * 1.45;
  acc += starA * flA * (0.55 + 1.05 * lightBand);

  vec2 uvB = rot2(pa - viewDir * 0.035 + vec2(0.27, 0.13), -0.74) * (17.5 * invS);
  vec2 idB = floor(uvB);
  vec2 fB = fract(uvB) - 0.5;
  vec2 rB = hash22(idB + 63.2);
  vec2 qB = rot2(fB - (rB - 0.5) * 0.46, 0.74);
  float flB = flakeSpec(rB.yx, viewDir * 1.42 - vec2(0.14, 0.08), 11.5) * step(0.46, rB.y);
  float crossB = exp(-abs(qB.y) * 84.0) * exp(-abs(qB.x) * 6.0) + exp(-abs(qB.x) * 84.0) * exp(-abs(qB.y) * 6.0) + exp(-length(qB) * 30.0) * 1.25;
  acc += mix(vec3(1.0), spectrum, 0.42) * crossB * flB * 1.75;

  vec2 uvC = rot2(pa, 0.19) * (150.0 * mix(1.0, invS, 0.45));
  vec2 rC = hash22(floor(uvC) + 91.2);
  acc += mix(vec3(1.0), spectrum, 0.4) * step(0.935, rC.x) * flakeSpec(rC, viewDir * 1.5, 13.0) * 1.8;
  return acc;
}

// 26: Silky Magnetic Cat's-Eye Velvet Foil (丝绒猫眼闪 — Pure Liquid Magnetic Powder + Fine Micro-Sparkle!)
vec3 catEyeSequinHolo(vec2 p, vec2 viewDir, float lightBand, vec3 spectrum, float scale) {
  vec3 acc = vec3(0.0);
  vec2 pa = vec2(p.x, p.y * uAspect);
  float invW = 1.0 / clamp(scale, 0.45, 2.2);

  float curve = sin(p.y * 4.4 - viewDir.x * 2.5 + viewDir.y * 1.5) * 0.11;
  float bandDist = abs((p.x * 0.78 + p.y * 0.34 + curve) - (0.50 - viewDir.x * 0.66 - viewDir.y * 0.24)) * invW;
  float catWide = exp(-bandDist * bandDist * 13.0);
  float catBeam = exp(-bandDist * bandDist * 46.0);
  float catCore = exp(-bandDist * bandDist * 165.0);

  vec2 pId1 = floor(rot2(pa + viewDir * 0.010, 0.22) * 230.0);
  vec2 pR1 = hash22(pId1);
  float pow1 = pow(pR1.x, 3.2) * (0.28 + 0.72 * pow(max(0.0, cos(pR1.y * 6.283 + viewDir.x * 16.0 - viewDir.y * 11.0)), 3.0));

  vec2 pId2 = floor(rot2(pa - viewDir * 0.012, -0.41) * 380.0);
  vec2 pR2 = hash22(pId2 + 19.3);
  float pow2 = step(0.88, pR2.x) * flakeSpec(pR2, viewDir * 1.5, 12.0);

  vec3 velvetBase = mix(vec3(0.68, 0.84, 1.0), mix(vec3(1.0, 0.90, 0.68), spectrum, 0.44), catBeam);
  vec3 velvetCore = mix(vec3(1.0, 0.95, 0.84), spectrum, 0.30);
  acc += velvetBase * (catWide * (0.06 + 0.58 * pow1) + catBeam * (0.14 + 0.96 * pow1))
       + velvetCore * (catCore * (0.14 + 0.65 * pow1))
       + mix(vec3(1.0), spectrum, 0.35) * pow2 * (0.45 + 1.85 * catWide);

  vec2 uvS = rot2(pa + viewDir * 0.02, 0.63) * 26.0;
  vec2 idS = floor(uvS);
  vec2 fS = fract(uvS) - 0.5;
  vec2 rS = hash22(idS + 5.3);
  vec2 qS = fS - (rS - 0.5) * 0.48;
  float radS = 0.045 + 0.055 * rS.y;
  float dotS = smoothstep(radS, radS * 0.25, length(qS)) * step(0.56, rS.x);
  float flS = flakeSpec(rS, viewDir * 1.35, 12.0);
  vec3 colS = prismPalette(rS.x * 2.2 + viewDir.x * 1.6);
  acc += mix(colS, vec3(1.0), flS * 0.75) * dotS * flS * (0.55 + 1.75 * catWide);
  return acc;
}

// 27: TRUE HYPER GLITTER BURST (满屏爆闪 — Explosive Diamond-Dust + HDR Chromatic Starburst!)
vec3 hyperBurstHolo(vec2 p, vec2 viewDir, vec3 spectrum, float scale) {
  vec3 acc = vec3(0.0);
  vec2 pa = vec2(p.x, p.y * uAspect);
  float invS = 1.0 / clamp(scale, 0.35, 2.5);

  vec2 spotCenter = vec2(0.50 - viewDir.x * 0.72, 0.50 * uAspect - viewDir.y * 0.68);
  float spotR = length((pa - spotCenter) * vec2(1.05, 0.82));
  float spotFlare = exp(-spotR * spotR * 3.8);
  float diagWave = pow(max(0.0, 1.0 - abs(fract(p.x * 0.70 + p.y * 0.40 + viewDir.x * 1.45 + viewDir.y * 0.75) - 0.5) * 2.0), 2.6);
  float burstEnergy = clamp(spotFlare * 1.15 + diagWave * 0.85, 0.08, 1.45);

  float microGroove = 0.75 + 0.25 * sin((pa.x * 260.0 + pa.y * 190.0) + viewDir.x * 10.0);
  acc += mix(vec3(0.75, 0.92, 1.0), spectrum, 0.72) * pow(burstEnergy, 2.2) * microGroove * 0.22;

  vec2 uv1 = rot2(pa + viewDir * 0.018, 0.37) * (58.0 * invS);
  vec2 id1 = floor(uv1);
  vec2 f1 = fract(uv1) - 0.5;
  vec2 r1 = hash22(id1 + 9.2);
  vec2 q1 = f1 - (r1 - 0.5) * 0.44;
  float crystal1 = smoothstep(0.28, 0.04, abs(q1.x) + abs(q1.y)) * step(0.60, r1.x);
  float fl1 = flakeSpec(r1, viewDir * 1.45, 7.5);
  vec3 c1 = mix(prismPalette(r1.y * 2.8 + viewDir.x * 2.0 - viewDir.y * 1.2), vec3(1.0), fl1 * 0.78);
  acc += c1 * crystal1 * fl1 * 2.95 * burstEnergy;

  vec2 uv2 = rot2(pa - viewDir * 0.015 + vec2(0.41, 0.23), -0.61) * (140.0 * mix(1.0, invS, 0.65));
  vec2 id2 = floor(uv2);
  vec2 r2 = hash22(id2 + 47.1);
  float fl2 = step(0.80, r2.x) * flakeSpec(r2.yx, viewDir * 1.65 - vec2(0.12, 0.08), 9.5);
  vec3 c2 = mix(prismPalette(r2.x * 3.4 - viewDir.x * 2.2), vec3(1.0, 0.99, 0.95), 0.62);
  acc += c2 * fl2 * 3.25 * burstEnergy;

  vec2 uv3 = rot2(pa + vec2(0.19, 0.71), 1.04) * (250.0 * mix(1.0, invS, 0.45));
  vec2 r3 = hash22(floor(uv3) + 83.6);
  float fl3 = step(0.85, r3.y) * flakeSpec(r3, viewDir * 1.85, 11.5);
  acc += mix(vec3(1.0), spectrum, 0.35) * fl3 * 3.40 * burstEnergy;

  vec2 uv4 = rot2(pa + viewDir * 0.025, 0.44) * (9.5 * invS);
  vec2 id4 = floor(uv4);
  vec2 f4 = fract(uv4) - 0.5;
  vec2 r4 = hash22(id4 + 129.4);
  vec2 q4 = rot2(f4 - (r4 - 0.5) * 0.42, -0.44);
  float fl4 = flakeSpec(r4, viewDir * 1.35, 7.2) * step(0.40, r4.x) * smoothstep(0.24, 0.98, burstEnergy);
  float h4R = exp(-abs(q4.y) * 80.0) * exp(-abs(q4.x + 0.024) * 3.4);
  float h4G = exp(-abs(q4.y) * 86.0) * exp(-abs(q4.x) * 3.8);
  float h4B = exp(-abs(q4.y) * 80.0) * exp(-abs(q4.x - 0.024) * 3.4);
  float v4R = exp(-abs(q4.x) * 80.0) * exp(-abs(q4.y + 0.024) * 3.4);
  float v4G = exp(-abs(q4.x) * 86.0) * exp(-abs(q4.y) * 3.8);
  float v4B = exp(-abs(q4.x) * 80.0) * exp(-abs(q4.y - 0.024) * 3.4);
  float core4 = exp(-length(q4) * 22.0);
  vec3 burstStar = vec3(h4R + v4R, h4G + v4G, h4B + v4B) * 1.45 + vec3(1.0) * core4 * 2.15;
  acc += burstStar * fl4 * 1.85;

  return acc;
}

// 32: Restored Hard-Edged Holographic Mirror Sequins (镜面大亮片 — Scalable From Fine Micro-Flakes to Confetti!)
vec3 mirrorSequinHolo(vec2 p, vec2 viewDir, vec3 spectrum, float scale) {
  vec3 acc = vec3(0.0);
  vec2 pa = vec2(p.x, p.y * uAspect);
  float invS = 1.0 / clamp(scale, 0.35, 2.5);

  vec2 uv1 = rot2(pa + viewDir * 0.024, 0.33) * (8.2 * invS);
  vec2 id1 = floor(uv1);
  vec2 f1 = fract(uv1) - 0.5;
  vec2 r1 = hash22(id1 + 9.2);
  vec2 q1 = rot2(f1 - (r1 - 0.5) * 0.34, r1.x * 3.14159);
  float rad1 = 0.14 + 0.09 * r1.y;
  float d1 = hexDist(q1);
  float ex1 = step(0.32, r1.x);
  float mask1 = smoothstep(rad1, rad1 - 0.014, d1) * ex1;
  float rim1 = smoothstep(rad1 + 0.012, rad1 - 0.004, d1) * smoothstep(rad1 - 0.032, rad1 - 0.012, d1) * ex1;
  float fl1 = flakeSpec(r1, viewDir * 1.25, 9.5);
  vec3 c1 = mix(prismPalette(r1.x * 2.4 + viewDir.x * 1.6), vec3(1.0, 0.96, 0.86), 0.28);
  acc += (mix(c1, vec3(1.0), fl1 * 0.70) * mask1 * (0.04 + 1.80 * fl1) + vec3(1.0) * rim1 * (0.14 + 1.35 * fl1));

  vec2 uv2 = rot2(pa - viewDir * 0.028 + vec2(0.41, 0.19), -0.58) * (13.8 * invS);
  vec2 id2 = floor(uv2);
  vec2 f2 = fract(uv2) - 0.5;
  vec2 r2 = hash22(id2 + 47.1);
  float rad2 = 0.11 + 0.075 * r2.x;
  float d2 = length(f2 - (r2 - 0.5) * 0.38);
  float ex2 = step(0.36, r2.y);
  float mask2 = smoothstep(rad2, rad2 - 0.015, d2) * ex2;
  float fl2 = flakeSpec(r2.yx, viewDir * 1.36 - vec2(0.14, 0.08), 11.5);
  vec3 c2 = mix(spectrum, vec3(0.88, 0.96, 1.0), r2.x);
  acc += mix(c2, vec3(1.0), fl2 * 0.76) * mask2 * (0.04 + 1.90 * fl2);

  vec2 uv3 = rot2(pa + vec2(0.19, 0.53), 0.92) * (27.0 * invS);
  vec2 id3 = floor(uv3);
  vec2 f3 = fract(uv3) - 0.5;
  vec2 r3 = hash22(id3 + 83.6);
  vec2 q3 = abs(f3 - (r3 - 0.5) * 0.40);
  float mask3 = smoothstep(0.14, 0.10, q3.x + q3.y) * step(0.48, r3.x);
  float fl3 = flakeSpec(r3, viewDir * 1.5, 13.0);
  acc += vec3(1.0, 0.98, 0.92) * mask3 * fl3 * 2.0;
  return acc;
}

// Unified Custom Layer Stack Evaluator (自由混闪叠加器 — Zero GPU cost for inactive layers!)
vec3 evalCustomMix(vec2 p, vec2 viewDir, float lightBand, vec3 spectrum) {
  vec3 acc = vec3(0.0);
  if (uMixInt1.x > 0.005) acc += hyperBurstHolo(p, viewDir, spectrum, uMixScl1.x) * uMixInt1.x;
  if (uMixInt1.y > 0.005) acc += snowflakeHolo(p, viewDir, lightBand, spectrum, uMixScl1.y) * uMixInt1.y;
  if (uMixInt1.z > 0.005) acc += crossStarHolo(p, viewDir, lightBand, spectrum, uMixScl1.z) * uMixInt1.z;
  if (uMixInt1.w > 0.005) acc += cosmosHolo(p, viewDir, lightBand, spectrum, uMixScl1.w) * uMixInt1.w;
  if (uMixInt2.x > 0.005) acc += catEyeSequinHolo(p, viewDir, lightBand, spectrum, uMixScl2.x) * uMixInt2.x;
  if (uMixInt2.y > 0.005) acc += mirrorSequinHolo(p, viewDir, spectrum, uMixScl2.y) * uMixInt2.y;
  return acc;
}

// 28: Vintage WOTC Galaxy Dot-Matrix Foil (复古银河点闪 — 1999 Crisp Holo Dots + Ring Bubbles!)
vec3 galaxyVintageHolo(vec2 p, vec2 viewDir, float lightBand, vec3 spectrum) {
  vec3 acc = vec3(0.0);
  vec2 uv1 = (p + viewDir * 0.04) * vec2(11.0, 15.4);
  vec2 id1 = floor(uv1);
  vec2 f1 = fract(uv1) - 0.5;
  vec2 r1 = hash22(id1 + 2.3);
  float rad = 0.10 + 0.12 * r1.x;
  float d = length(f1 - (r1 - 0.5) * 0.40);
  float dotM = smoothstep(rad, rad - 0.022, d) * step(0.35, r1.y);
  float ringM = smoothstep(rad + 0.05, rad + 0.03, d) * smoothstep(rad + 0.005, rad + 0.025, d) * step(0.65, r1.x);
  float fl = flakeSpec(r1, viewDir * 1.15, 9.5);
  vec3 col = prismPalette(r1.x * 1.8 + viewDir.x * 1.4 + p.y * 0.6);
  acc += mix(col, vec3(1.0), fl * 0.55) * (dotM * 1.25 + ringM * 0.95) * fl * (0.55 + 0.95 * lightBand);

  vec2 uv2 = (p - viewDir * 0.04 + 0.51) * vec2(18.0, 25.2);
  vec2 id2 = floor(uv2);
  vec2 f2 = fract(uv2) - 0.5;
  vec2 r2 = hash22(id2 + 53.7);
  vec2 q2 = f2 - (r2 - 0.5) * 0.44;
  float st = exp(-abs(q2.x) * 48.0) * exp(-abs(q2.y) * 8.0) + exp(-abs(q2.y) * 48.0) * exp(-abs(q2.x) * 8.0);
  float fl2 = flakeSpec(r2.yx, viewDir * 1.3, 12.0) * step(0.55, r2.x);
  acc += mix(vec3(1.0, 0.94, 0.70), spectrum, 0.45) * st * fl2 * 1.55;
  return acc;
}

// 29: Topps Chrome X-Fractor Checkerboard (X-折棋盘格 — Crisp Diagonal Alternating Metallic Tiles!)
vec3 xFractorHolo(vec2 p, vec2 viewDir, vec3 spectrum) {
  vec2 rot = vec2(p.x + p.y, p.x - p.y) * 0.7071 * vec2(19.0, 19.0);
  vec2 id = floor(rot);
  vec2 f = fract(rot) - 0.5;
  float parity = mod(id.x + id.y, 2.0);
  float bevel = smoothstep(0.49, 0.42, max(abs(f.x), abs(f.y)));
  float edge = smoothstep(0.40, 0.48, max(abs(f.x), abs(f.y)));
  float phaseA = pow(max(0.0, 1.0 - abs(fract(p.x * 1.35 + p.y * 0.85 + viewDir.x * 2.4 + viewDir.y * 1.2) - 0.5) * 2.0), 2.4);
  float phaseB = pow(max(0.0, 1.0 - abs(fract(p.x * 1.35 - p.y * 0.85 - viewDir.x * 2.2 + viewDir.y * 1.4) - 0.5) * 2.0), 2.4);
  float flash = mix(phaseA, phaseB, parity);
  vec3 col = mix(vec3(0.84, 0.91, 0.98), spectrum * 0.65 + vec3(0.45), 0.48);
  return col * (bevel * flash * 0.92 + edge * 0.18 * (0.4 + flash)) + vec3(1.0) * pow(flash, 3.2) * bevel * 0.42;
}

// 30: 24K Gold Shimmer Wave (金沙流光 — Liquid Gold Ripples + Crisp 24K Micro-Sparkle!)
vec3 goldShimmerHolo(vec2 p, vec2 viewDir, float lightBand) {
  float wave1 = sin(p.y * 62.0 + sin(p.x * 16.0 + viewDir.x * 3.8) * 2.4 + viewDir.y * 5.0);
  float wave2 = sin(p.y * 115.0 - cos(p.x * 24.0 - viewDir.x * 4.5) * 1.8 - viewDir.y * 3.5);
  float ripple = pow(0.5 + 0.5 * (wave1 * 0.65 + wave2 * 0.35), 2.4);
  vec2 sandR = hash22(floor(p * vec2(220.0, 310.0)));
  float sparkle = step(0.92, sandR.x) * flakeSpec(sandR, viewDir * 1.35, 14.0);
  vec3 goldDark = vec3(0.82, 0.58, 0.14);
  vec3 goldHi   = vec3(1.00, 0.95, 0.72);
  vec3 gCol = mix(goldDark, goldHi, ripple * (0.45 + 0.55 * lightBand));
  return gCol * (ripple * (0.28 + 0.68 * lightBand)) + vec3(1.0, 0.97, 0.82) * sparkle * 1.85;
}

// 31: Crisp Sakura Cherry Blossom Foil (樱吹雪闪 — Iridescent Geometric Sakura Petals!)
vec3 sakuraFoilHolo(vec2 p, vec2 viewDir, float lightBand) {
  vec3 acc = vec3(0.0);
  acc += vec3(1.0, 0.80, 0.88) * pow(lightBand, 2.2) * 0.14;
  for (int k = 0; k < 2; k++) {
    float fk = float(k);
    vec2 uv = (p + viewDir * (0.045 - fk * 0.08) + fk * 0.37) * vec2(8.5 + fk * 4.5, 11.9 + fk * 6.3);
    vec2 id = floor(uv);
    vec2 f = fract(uv) - 0.5;
    vec2 r = hash22(id + fk * 43.1 + 6.7);
    float ang = r.x * 6.28318 + viewDir.x * 0.5;
    vec2 q = f - (r - 0.5) * 0.34;
    q = vec2(cos(ang) * q.x - sin(ang) * q.y, sin(ang) * q.x + cos(ang) * q.y);
    vec2 pq = vec2(abs(q.x) * 1.45, q.y * 1.05);
    float d = length(pq - vec2(0.0, 0.02)) - (0.16 + 0.05 * pq.y);
    float notch = smoothstep(0.015, 0.045, pq.x + (0.19 - pq.y) * 0.85);
    float petal = smoothstep(0.018, -0.012, d) * notch * step(0.42, r.y);
    float fl = flakeSpec(r, viewDir * 1.2 + vec2(fk * 0.14, -fk * 0.1), 10.5);
    vec3 col = mix(vec3(1.0, 0.72, 0.86), vec3(1.0, 0.96, 0.92), fl * 0.75);
    acc += col * petal * (0.10 + 1.55 * fl) * (0.55 + 0.85 * lightBand);
  }
  return acc;
}

// True 3D pinhole projection relative to the card surface plane (z = 0):
// z > 0: floats IN FRONT of the card (shifts WITH CSS rotateX/Y tilt + slight perspective magnification)
// z < 0: recessed BEHIND the card window (shifts OPPOSITE to tilt, deeper inside the frame)
vec2 projectPlane(vec2 p, float z, vec2 viewSin, float perspStrength) {
  float scale = 1.0 / max(0.76, 1.0 - z * perspStrength);
  return (p - 0.5) / scale + 0.5 - viewSin * z;
}

float softCharShadow(vec2 uv, float spread) {
  float s = texture2D(uChar, uv).a * inBounds(uv) * 0.36;
  s += texture2D(uChar, uv + vec2( spread,  spread)).a * inBounds(uv + vec2( spread,  spread)) * 0.16;
  s += texture2D(uChar, uv + vec2(-spread,  spread)).a * inBounds(uv + vec2(-spread,  spread)) * 0.16;
  s += texture2D(uChar, uv + vec2( spread, -spread)).a * inBounds(uv + vec2( spread, -spread)) * 0.16;
  s += texture2D(uChar, uv + vec2(-spread, -spread)).a * inBounds(uv + vec2(-spread, -spread)) * 0.16;
  return s;
}

void main() {
  float overscan = mix(1.48, 2.35, uExplode);
  vec2 p = (vUv - 0.5) * overscan + 0.5;

  float popOut = max(uDepth, 0.0);
  float recess = max(-uDepth, 0.0);
  float motionDamp = 1.0 - uExplode * 0.85;

  vec2 expBg     = vec2(-0.56, 0.0) * uExplode;
  vec2 expMidBg  = vec2(-0.34, 0.0) * uExplode;
  vec2 expUi     = vec2(-0.14, 0.0) * uExplode;
  vec2 expFore   = vec2( 0.06, 0.0) * uExplode;
  vec2 expChar   = vec2( 0.26, 0.0) * uExplode;
  vec2 expAccent = vec2( 0.44, 0.0) * uExplode;
  vec2 expStr    = vec2( 0.60, 0.0) * uExplode;

  // Strictly monotonic physical Z-heights (card surface = 0.0) supporting up to 6 true depth planes!
  // Pop-Out (uDepth >= 0): L0 Deep BG < L1 Mid BG < L2 Card UI (0) < L3 Fore Base < L4 Hero < L5 Front Accent
  // Full-Art Glass Box (uDepth < 0): Strictly sealed inside card frame (z = 0.0)!
  //   L0 Deep BG < L1 Mid BG < L3 Fore Base < L4 Hero < L5 Fore Accent < L2 Front Glass Frame/UI (z = 0.0)
  float zBg     = (uDepth >= 0.0 ? -(0.062 + 0.026 * popOut) : -(0.072 + 0.056 * recess)) * motionDamp;
  float zMidBg  = (uDepth >= 0.0
                    ? (uMidOverUi > 0.5 ? (0.015 * popOut) : -(0.028 + 0.012 * popOut))
                    : -(0.048 + 0.038 * recess)) * motionDamp;
  float zUi     = (uDepth >= 0.0 ?   0.0                      :  0.0) * motionDamp;
  float zFore   = (uDepth >= 0.0
                    ? (uMidOverUi > 0.5 ? (0.028 * popOut) : -(0.012 + 0.008 * popOut))
                    : -(0.030 + 0.024 * recess)) * motionDamp;
  float zChar   = (uDepth >= 0.0
                    ? (uMidOverUi > 0.5 ? (0.072 * popOut) : (0.068 * popOut))
                    : -(0.015 + 0.013 * recess)) * motionDamp;
  float zAccent = (uDepth >= 0.0
                    ? (uMidOverUi > 0.5 ? (0.088 * popOut) : (0.064 * popOut))
                    : -(0.005 + 0.005 * recess)) * motionDamp;

  // L0 Deep Background (recessed behind card plane)
  // Always tuck bg cleanly inside innerSealMask (0.5% inside card rim for rounded cards; 1.000 flush for square posters!)
  vec2 bgCardP = p - expBg;
  float bgCardMask = roundedCardMask(bgCardP, uCornerRadius);
  float sealScale = mix(1.000, 1.010, smoothstep(0.005, 0.020, uCornerRadius));
  float innerSealMask = roundedCardMask((bgCardP - 0.5) * sealScale + 0.5, uCornerRadius);
  float bgZoom = (uDepth < 0.0) ? mix(1.0 - max(0.0, -zBg) * 1.12, 1.0, uExplode) : mix(0.86, 1.0, uExplode);
  vec2 bgBase = (bgCardP - 0.5) * bgZoom + 0.5;
  vec2 bgUvRaw = projectPlane(bgBase, zBg, uView, uDepth < 0.0 ? 0.18 : 0.22);
  vec2 bgUv = (uDepth < 0.0 && uExplode < 0.02) ? clamp(bgUvRaw, 0.012, 0.988) : bgUvRaw;
  vec4 bgTex = texture2D(uBg, bgUv);
  bgTex.a *= (uExplode < 0.02 ? innerSealMask * inBounds(bgUv) : bgCardMask * inBounds(bgUvRaw));

  // L1 Optional Mid-Ground Depth Plane (exact proportional depth overscan + sealed inside card border!)
  vec2 midCardP = p - expMidBg;
  float midCardMask = roundedCardMask(midCardP, uCornerRadius);
  float midZoom = (uDepth < 0.0) ? mix(1.0 - max(0.0, -zMidBg) * 1.12, 1.0, uExplode) : mix(0.92, 1.0, uExplode);
  vec2 midBase = uMidOverUi > 0.5 ? midCardP : ((midCardP - 0.5) * midZoom + 0.5);
  vec2 midUvRaw = projectPlane(midBase, zMidBg, uView, uMidOverUi > 0.5 ? 0.24 : 0.18);
  vec2 midUv = (uDepth < 0.0 && uExplode < 0.02) ? clamp(midUvRaw, 0.008, 0.992) : midUvRaw;
  vec4 midTex = texture2D(uMidBg, midUv);
  midTex.a = clamp(midTex.a * uLayerAlpha.y, 0.0, 1.0) * (uExplode < 0.02 && uMidOverUi < 0.5 ? innerSealMask * inBounds(midUv) : ((uMidOverUi > 0.5 ? 1.0 : midCardMask) * inBounds(midUvRaw)));

  // L2 Card Frame / Typography (strictly pinned at z = 0.0 in Glass Box mode — seals outer border cleanly!)
  vec2 uiP = projectPlane(p - expUi, zUi, uView, 0.14);
  float uiCardMask = roundedCardMask(uiP, uCornerRadius);
  vec4 uiTex = texture2D(uUi, uiP);
  uiTex.a *= uiCardMask * inBounds(uiP);

  // Optional Spot-Foil Twinkle Mask pinned strictly to card surface (uiP)
  vec4 spMask = texture2D(uSparkle, uiP) * uiCardMask * inBounds(uiP);

  // L3 Optional Foreground Landscape / Pedestal (exact proportional depth overscan + clamped edges!)
  vec2 foreCardP = p - expFore;
  float foreZoom = (uDepth < 0.0) ? mix(1.0 - max(0.0, -zFore) * 0.55, 1.0, uExplode) : 1.0;
  vec2 foreBaseUv = (foreCardP - 0.5) * foreZoom + 0.5;
  vec2 forePRaw = projectPlane(foreBaseUv, zFore, uView, uDepth < 0.0 ? 0.18 : 0.28);
  vec2 foreP = (uDepth < 0.0 && uExplode < 0.02) ? clamp(forePRaw, 0.002, 0.998) : forePRaw;
  float foreClip = (uDepth < 0.0 && uExplode < 0.02) ? innerSealMask : (roundedCardMask(forePRaw, uCornerRadius) * inBounds(forePRaw));
  vec4 foreTex = texture2D(uForeBase, foreP);
  foreTex.a = clamp(foreTex.a * uLayerAlpha.y, 0.0, 1.0) * foreClip;

  // L4 Main Subject projected at true physical Z (strictly sealed inside innerSealMask in Glass Box mode!)
  vec2 chP = projectPlane(p - expChar, zChar, uView, uDepth >= 0.0 ? 0.38 : 0.18);
  float chClip = (uDepth > 0.0 || uExplode > 0.02) ? 1.0 : innerSealMask;
  vec4 chTex = texture2D(uChar, chP);
  chTex.a = clamp(chTex.a * uLayerAlpha.x, 0.0, 1.0) * chClip * inBounds(chP);

  // L4b RIGID-LOCKED Hero Weapon / Blade / Armor Layer — IDENTICAL chP UV as uChar!
  // Mathematically GUARANTEED 0.000px drift between hands/hilts and blades at EVERY tilt angle & depth!
  vec4 hmTex = texture2D(uHeroMetal, chP);
  hmTex.a = clamp(hmTex.a * uLayerAlpha.x, 0.0, 1.0) * chClip * inBounds(chP);

  // L5 Optional Frontmost Metallic Accent / Foreground Effects (strictly sealed inside innerSealMask in Glass Box mode!)
  // Bottom-left embossed corner emblems (VS / e-Reader) use refined tactile relief (0.016 * popOut) instead of deep hero pop-out so they NEVER float too high off the card corner!
  float cornerBadgeZone = (1.0 - smoothstep(0.18, 0.24, p.x)) * (1.0 - smoothstep(0.18, 0.24, p.y));
  float zAccEff = (uDepth >= 0.0) ? mix(zAccent, 0.016 * popOut * motionDamp, cornerBadgeZone) : zAccent;
  vec2 accP = projectPlane(p - expAccent, zAccEff, uView, uDepth >= 0.0 ? 0.14 : 0.18);
  float accClip = (uDepth > 0.0 || uExplode > 0.02) ? 1.0 : innerSealMask;
  vec4 accTex = texture2D(uFrontAccent, accP);
  accTex.a = clamp(accTex.a * uLayerAlpha.z, 0.0, 1.0) * accClip * inBounds(accP);

  // PERFORMANCE EARLY-OUT #1: Skip 100% of empty transparent overscan pixels (~55% of canvas!)
  float anyLayerAlpha = bgTex.a + midTex.a + foreTex.a + chTex.a + hmTex.a + accTex.a + uiTex.a;
  if (anyLayerAlpha < 0.002 && uExplode < 0.02) {
    gl_FragColor = uGlowPass > 0.5 ? packRGBM(vec3(0.0)) : vec4(0.0);
    return;
  }

  vec2 stP = projectPlane(p - expStr, zChar * (1.0 - uExplode), uView, 0.32);
  float stSample = (chTex.a > 0.01 || uExplode > 0.02) ? (texture2D(uStruct, uExplode > 0.02 ? stP : chP).a * inBounds(uExplode > 0.02 ? stP : chP)) : 0.0;
  float contourLine = stSample * (uExplode > 0.02 ? 1.0 : chTex.a);

  // PERFORMANCE EARLY-OUT #2: Skip expensive 9-tap softCharShadow during GlowPass or when completely occluded by Hero!
  float shadowDist = (uDepth >= 0.0 ? popOut : recess);
  float castShadow = 0.0;
  if (uGlowPass < 0.5 && bgCardMask > 0.01 && chTex.a < 0.98 && uExplode < 0.95 && shadowDist > 0.05) {
    vec2 shadowUv = (uDepth >= 0.0)
      ? (uiP + vec2(-0.016, 0.022) * (0.45 + 0.45 * popOut))
      : (projectPlane(bgCardP, zBg * 0.85, uView, 0.18) + vec2(-0.010, 0.014) * (0.35 + 0.25 * recess));
    float shadowSpread = 0.004 + 0.0045 * clamp(shadowDist, 0.0, 2.5);
    float shadowSample = softCharShadow(shadowUv, shadowSpread);
    castShadow = shadowSample * smoothstep(0.05, 0.9, shadowDist) * (1.0 - uExplode) * bgCardMask * (uDepth >= 0.0 ? 0.58 : 0.10) * clamp(uLayerAlpha.x, 0.0, 1.0);
  }

  float lightPhase = p.x * 0.64 + p.y * 0.38 + uView.x * 1.65 + uView.y * 0.82;
  float lightBand = pow(max(0.0, 1.0 - abs(fract(lightPhase + 0.15) - 0.5) * 2.0), 3.0);
  vec3 spectrum = prismPalette(lightPhase * 1.85);
  float microGlitter = pow(hash21(floor(bgCardP * vec2(520.0, 728.0))), 26.0);

  vec3 bgCol = bgTex.rgb;
  float fin = floor(uFinish + 0.5);
  float mixActive = uMixInt1.x + uMixInt1.y + uMixInt1.z + uMixInt1.w + uMixInt2.x + uMixInt2.y;

  // PERFORMANCE SINGLE-EVAL: Compute heavy multi-layer optical foil & custom mix ONCE per visible pixel (instead of 4-5x!)
  bool bgVisible = (bgTex.a > 0.01) && (chTex.a < 0.99) && !(uDepth < 0.0 && uiTex.a > 0.99);
  bool midVisible = (midTex.a > 0.01) && (chTex.a < 0.99) && !(uDepth < 0.0 && uiTex.a > 0.99);
  bool foreVisible = (foreTex.a > 0.01) && (chTex.a < 0.99) && !(uDepth < 0.0 && uiTex.a > 0.99);
  bool anyUnderVisible = bgVisible || midVisible || foreVisible;
  bool needFoilEval = anyUnderVisible || (uiTex.a > 0.01) || (chTex.a > 0.01 && (fin > 25.5 && fin < 27.5 || fin > 29.5 && fin < 32.5));

  vec3 sharedOptic = vec3(0.0);
  if (needFoilEval && uFoil > 0.005) {
    if (fin < 0.5 || (fin > 8.5 && fin < 9.5)) sharedOptic = cosmosHolo(bgCardP, uView, lightBand, spectrum, 1.0);
    else if (fin > 23.5 && fin < 24.5) sharedOptic = snowflakeHolo(bgCardP, uView, lightBand, spectrum, 1.0);
    else if (fin > 24.5 && fin < 25.5) sharedOptic = crossStarHolo(bgCardP, uView, lightBand, spectrum, 1.0);
    else if (fin > 25.5 && fin < 26.5) sharedOptic = catEyeSequinHolo(bgCardP, uView, lightBand, spectrum, 1.0);
    else if (fin > 26.5 && fin < 27.5) sharedOptic = hyperBurstHolo(bgCardP, uView, spectrum, 1.0);
    else if (fin > 27.5 && fin < 28.5) sharedOptic = galaxyVintageHolo(bgCardP, uView, lightBand, spectrum);
    else if (fin > 28.5 && fin < 29.5) sharedOptic = xFractorHolo(bgCardP, uView, spectrum);
    else if (fin > 29.5 && fin < 30.5) sharedOptic = goldShimmerHolo(bgCardP, uView, lightBand);
    else if (fin > 30.5 && fin < 31.5) sharedOptic = sakuraFoilHolo(bgCardP, uView, lightBand);
    else if (fin > 31.5 && fin < 32.5) sharedOptic = mirrorSequinHolo(bgCardP, uView, spectrum, 1.0);
    else if (fin > 32.5) sharedOptic = svStarFrostHolo(bgCardP, uView, lightBand, spectrum);
  }
  vec3 sharedMix = vec3(0.0);
  if (mixActive > 0.005 && uFoil > 0.005 && (anyUnderVisible || uiTex.a > 0.01)) {
    sharedMix = evalCustomMix(bgCardP, uView, lightBand, spectrum);
  }

  if (bgVisible && uFoil > 0.005) {
    if (fin < 0.5) {
      bgCol = blendUnderInkFoil(bgCol, sharedOptic, 0.95 * uFoil);
    } else if (fin < 1.5) {
      float grooves = sarEtchedGrooves(bgCardP, uView);
      bgCol += mix(vec3(0.76, 0.90, 1.0), vec3(1.0, 0.94, 0.80), lightBand) * grooves * 0.32 * uFoil;
      bgCol += vec3(0.95, 0.97, 1.0) * microGlitter * 0.55 * uFoil;
    } else if (fin < 2.5) {
      vec3 cr = voronoiFacets(bgCardP, uView, vec2(8.5, 11.8), 4.5);
      vec3 shardCol = mix(vec3(0.45, 0.90, 1.0), vec3(0.86, 0.78, 1.0), cr.z);
      bgCol += shardCol * (cr.x * 0.95 + cr.y * 0.24) * uFoil;
      bgCol += vec3(0.92, 0.98, 1.0) * cr.x * cr.x * 0.55 * uFoil;
    } else if (fin < 3.5) {
      vec3 iceA = voronoiFacets(bgCardP, uView, vec2(12.5, 17.5), 6.2);
      vec3 iceB = voronoiFacets(bgCardP + vec2(0.17, 0.29), -uView * 0.8, vec2(18.0, 25.0), 7.5);
      vec3 refrTint = mix(vec3(0.84, 0.93, 1.0), spectrum * 0.48 + vec3(0.58), 0.42);
      bgCol += refrTint * (iceA.x * 0.92 + iceB.x * 0.58 + iceA.y * 0.24) * uFoil;
      bgCol += vec3(1.0) * pow(max(iceA.x, iceB.x), 2.8) * 0.62 * uFoil;
    } else if (fin < 4.5) {
      vec3 sf = superfractorGold(bgCardP, uView);
      bgCol = mix(bgCol, bgCol * 0.65 + sf * 0.62, 0.68 * uFoil);
      bgCol += vec3(1.0, 0.94, 0.68) * microGlitter * 0.45 * uFoil;
    } else if (fin < 5.5) {
      bgCol += mangaSilverFoil(bgCardP, uView, lightBand) * 0.62 * uFoil;
      bgCol += vec3(0.96, 0.98, 1.0) * microGlitter * lightBand * 0.35 * uFoil;
    } else if (fin < 6.5) {
      float brushed = 0.5 + 0.5 * sin(bgCardP.y * 420.0);
      vec3 goldCol = mix(vec3(0.86, 0.62, 0.16), vec3(1.0, 0.95, 0.74), lightBand);
      bgCol += goldCol * (lightBand * 0.42 + brushed * lightBand * 0.18 + microGlitter * 0.45) * uFoil;
    } else if (fin < 7.5) {
      bgCol = mix(bgCol, bgCol * (0.68 + spectrum * 0.65) + spectrum * 0.06, lightBand * 0.48 * uFoil);
      vec2 sc = fract(bgCardP * vec2(22.0, 31.0)) - 0.5;
      float sSeed = hash21(floor(bgCardP * vec2(22.0, 31.0)));
      float crossStar = pow(max(0.0, 1.0 - abs(sc.x) * 16.0), 12.0) * pow(max(0.0, 1.0 - abs(sc.y) * 2.2), 5.0)
                      + pow(max(0.0, 1.0 - abs(sc.y) * 16.0), 12.0) * pow(max(0.0, 1.0 - abs(sc.x) * 2.2), 5.0);
      bgCol += spectrum * (crossStar * step(0.955, sSeed) * lightBand * 0.78 + microGlitter * lightBand * 0.16) * uFoil;
    } else if (fin < 8.5) {
      // 8: Studio Acrylic
    } else if (fin < 9.5) {
      float paperGrain = (hash21(floor(bgCardP * vec2(320.0, 448.0))) - 0.5) * 0.06;
      bgCol += vec3(paperGrain);
      bgCol = blendUnderInkFoil(bgCol, sharedOptic, 0.76 * uFoil);
      bgCol += vec3(1.0, 0.94, 0.76) * microGlitter * (0.35 + 0.85 * lightBand) * 0.65 * uFoil;
    } else if (fin < 10.5) {
      bgCol += kaboomStarburst(bgCardP, uView, spectrum) * 0.82 * uFoil;
      bgCol += vec3(1.0) * microGlitter * lightBand * 0.55 * uFoil;
    } else if (fin < 11.5) {
      bgCol += masterballHolo(bgCardP, uView, lightBand, spectrum) * 0.75 * uFoil;
    } else if (fin < 12.5) {
      bgCol += silverPrizm(bgCardP, uView, lightBand, spectrum) * 0.72 * uFoil;
    } else if (fin < 13.5) {
      bgCol += mojoWaveFoil(bgCardP, uView, lightBand, spectrum) * 0.78 * uFoil;
    } else if (fin < 14.5) {
      bgCol += discoScales(bgCardP, uView, spectrum) * 0.84 * uFoil;
    } else if (fin < 15.5) {
      vec3 lc = liquidChrome(bgCardP, uView);
      bgCol = mix(bgCol, bgCol * 0.58 + lc * 0.66, 0.74 * uFoil);
    } else if (fin < 16.5) {
      bgCol += stainedGlass(bgCardP, uView, lightBand) * 0.74 * uFoil;
    } else if (fin < 17.5) {
      bgCol += auroraSilk(bgCardP, uView, lightBand) * 0.76 * uFoil;
    } else if (fin < 18.5) {
      bgCol += cyberScan(bgCardP, uView) * 0.80 * uFoil;
    } else if (fin < 19.5) {
      vec3 mop = motherOfPearl(bgCardP, uView, lightBand);
      bgCol = mix(bgCol, bgCol * 0.72 + mop * 0.58, 0.70 * uFoil);
    } else if (fin < 20.5) {
      bgCol += brushedTitanium(bgCardP, uView) * 0.78 * uFoil;
    } else if (fin < 21.5) {
      bgCol += cottonLetterpress(bgCardP, uView, lightBand) * 0.92 * uFoil;
    } else if (fin < 22.5) {
      bgCol += oilImpasto(bgCardP, uView, lightBand) * 0.85 * uFoil;
    } else if (fin < 23.5) {
      bgCol += waterCaustics(bgCardP, uView) * 0.85 * uFoil;
    } else if (fin < 25.5) {
      bgCol = blendUnderInkFoil(bgCol, sharedOptic, 0.98 * uFoil);
    } else if (fin < 26.5) {
      bgCol *= mix(0.84, 1.02, clamp(lightBand * 1.20 + 0.30, 0.0, 1.0));
      bgCol = blendUnderInkFoil(bgCol, sharedOptic, 1.02 * uFoil);
    } else if (fin < 27.5) {
      bgCol = blendUnderInkFoil(bgCol, sharedOptic, 1.08 * uFoil);
    } else if (fin < 28.5) {
      bgCol = blendUnderInkFoil(bgCol, sharedOptic, 0.95 * uFoil);
    } else if (fin < 29.5) {
      bgCol += sharedOptic * 0.85 * uFoil;
    } else if (fin < 31.5) {
      bgCol = blendUnderInkFoil(bgCol, sharedOptic, 0.95 * uFoil);
    } else if (fin < 32.5) {
      bgCol = blendUnderInkFoil(bgCol, sharedOptic, 1.02 * uFoil);
    } else {
      bgCol = blendUnderInkFoil(bgCol, sharedOptic, 0.96 * uFoil);
    }
    if (mixActive > 0.005) {
      bgCol = blendUnderInkFoil(bgCol, sharedMix, 1.0 * uFoil);
    }
  }

  vec3 col = vec3(0.0);
  float alpha = 0.0;

  vec3 uiCol = uiTex.rgb;
  if (uiTex.a > 0.01 && uFoil > 0.005) {
    if (fin > 0.5 && fin < 1.5) {
      uiCol += mix(vec3(0.84, 0.94, 1.0), vec3(1.0, 0.94, 0.78), lightBand) * sarEtchedGrooves(uiP, uView) * 0.24 * uFoil;
    } else if (fin > 2.5 && fin < 3.5) {
      vec3 iceUi = voronoiFacets(uiP, uView, vec2(12.5, 17.5), 6.2);
      uiCol += vec3(0.92, 0.97, 1.0) * (iceUi.x * 0.42 + iceUi.y * 0.14) * uFoil;
    } else if (fin > 3.5 && fin < 4.5) {
      uiCol += superfractorGold(uiP, uView) * 0.34 * uFoil;
    } else if (fin > 5.5 && fin < 6.5) {
      uiCol += mix(vec3(0.92, 0.68, 0.20), vec3(1.0, 0.96, 0.78), lightBand) * lightBand * 0.36 * uFoil;
    } else if (fin > 10.5 && fin < 11.5) {
      uiCol += masterballHolo(uiP, uView, lightBand, spectrum) * 0.22 * uFoil;
    } else if (fin > 11.5 && fin < 12.5) {
      uiCol += silverPrizm(uiP, uView, lightBand, spectrum) * 0.30 * uFoil;
    } else if (fin > 12.5 && fin < 13.5) {
      uiCol += mojoWaveFoil(uiP, uView, lightBand, spectrum) * 0.24 * uFoil;
    } else if (fin > 13.5 && fin < 14.5) {
      uiCol += discoScales(uiP, uView, spectrum) * 0.26 * uFoil;
    } else if (fin > 14.5 && fin < 15.5) {
      uiCol += liquidChrome(uiP, uView) * 0.30 * uFoil;
    } else if (fin > 16.5 && fin < 17.5) {
      uiCol += auroraSilk(uiP, uView, lightBand) * 0.22 * uFoil;
    } else if (fin > 17.5 && fin < 18.5) {
      uiCol += cyberScan(uiP, uView) * 0.26 * uFoil;
    } else if (fin > 18.5 && fin < 19.5) {
      uiCol += motherOfPearl(uiP, uView, lightBand) * 0.24 * uFoil;
    } else if (fin > 19.5 && fin < 20.5) {
      uiCol += brushedTitanium(uiP, uView) * 0.34 * uFoil;
    } else if (fin > 20.5 && fin < 21.5) {
      uiCol += cottonLetterpress(uiP, uView, lightBand) * 0.35 * uFoil;
    } else if (fin > 23.5) {
      uiCol += sharedOptic * 0.24 * uFoil;
    }
    if (mixActive > 0.005) {
      uiCol = blendUnderInkFoil(uiCol, sharedMix, 0.22 * uFoil);
    }
  }

  // Spot-Foil Live Twinkle on Card-Surface Details (R = On-Card Gold Signature, B = Metal Energy Emblem, G = Metallic Header)
  vec3 spotTwinkleEmit = vec3(0.0);
  if (spMask.a > 0.01) {
    // 1. On-Card Surface Gold Accent (Red channel, strictly where UI surface exists and NOT lifted onto frontAccent)
    if (spMask.r > 0.02 && uiTex.a > 0.05 && accTex.a < 0.05) {
      float gSweep1 = pow(max(0.0, 1.0 - abs(fract(uiP.x * 2.4 - uiP.y * 1.8 + uView.x * 2.6 + uView.y * 1.4) - 0.5) * 2.0), 3.0);
      float gSweep2 = pow(max(0.0, 1.0 - abs(fract(uiP.x * 3.8 + uiP.y * 2.2 - uView.x * 2.1 + uView.y * 1.9) - 0.5) * 2.0), 4.0);
      vec3 goldFlash = mix(vec3(1.0, 0.80, 0.24), vec3(1.0, 0.98, 0.82), clamp(gSweep1, 0.0, 1.0));
      float gAmt = spMask.r * uiTex.a * (0.24 + 0.85 * gSweep1 + 0.45 * gSweep2) * max(uFoil, 0.65);
      uiCol += goldFlash * gAmt;
      spotTwinkleEmit += goldFlash * spMask.r * uiTex.a * (gSweep1 * 0.70 + gSweep2 * 0.60) * 1.8;
    }
    // 2. Top-Right Energy Orb (Blue channel): exact centered micro-gem specular glint — NEVER washes out orb colors!
    if (spMask.b > 0.02) {
      vec2 eCenter = vec2(0.898, 0.939);
      vec2 eq = (uiP - eCenter) * vec2(1.0, uAspect);
      float ea = atan(eq.y, eq.x);
      float emLum = dot(uiTex.rgb, vec3(0.299, 0.587, 0.114));
      float satGuard = smoothstep(0.92, 0.45, emLum); // Protect bright white Rainbow orbs from blowing out!
      float metalSurface = smoothstep(0.16, 0.52, emLum) * (0.45 + 0.55 * satGuard);
      float anisoSteel = pow(abs(cos(ea * 2.0 + uView.x * 6.0 - uView.y * 4.0)), 4.5);
      float sSweep = pow(max(0.0, 1.0 - abs(fract(uiP.x * 3.4 + uiP.y * 2.6 + uView.x * 3.4 - uView.y * 2.0) - 0.5) * 2.0), 4.0);
      vec2 gOff = vec2(cos(uView.x * 6.4 + uView.y * 3.2) * 0.011, sin(uView.x * 5.6 - uView.y * 4.4) * 0.011);
      vec2 ed = (eq - gOff);
      float steelStar = pow(max(0.0, 1.0 - abs(ed.x) * 145.0), 3.6) * pow(max(0.0, 1.0 - abs(ed.y) * 18.0), 2.4)
                      + pow(max(0.0, 1.0 - abs(ed.y) * 145.0), 3.6) * pow(max(0.0, 1.0 - abs(ed.x) * 18.0), 2.4);
      float steelCore = smoothstep(0.008, 0.0, length(ed));
      float steelPulse = 0.20 + 0.80 * pow(max(0.0, cos(uView.x * 8.2 - uView.y * 5.5)), 2.6);
      vec3 steelCol = mix(vec3(0.82, 0.94, 1.0), spectrum * 0.35 + vec3(0.75), 0.35);
      float bAmt = spMask.b * (metalSurface * (0.08 + 0.32 * anisoSteel + 0.36 * sSweep) + (0.95 * steelStar + 0.32 * steelCore) * steelPulse) * max(uFoil, 0.55);
      uiCol += steelCol * bAmt;
      spotTwinkleEmit += steelCol * spMask.b * (metalSurface * (anisoSteel * 0.25 + sSweep * 0.30) + (steelStar * 1.45 + steelCore * 0.55) * steelPulse) * 1.5;
    }
    // 3. Metallic ENERGY header letters & on-surface VS/e emblems (Green channel):
    // In Pop-Out mode (uDepth >= 0), bottom-left VS/e lives on frontAccent (not ui), so NEVER paint a glowing white ghost on uiCol underneath!
    float allowUiGreen = (uDepth < 0.0 || uiP.y > 0.26 || uiP.x > 0.24) ? 1.0 : 0.0;
    if (spMask.g > 0.02 && allowUiGreen > 0.5) {
      float enSweep1 = pow(max(0.0, 1.0 - abs(fract(uiP.x * 1.8 - uiP.y * 0.95 + uView.x * 2.5 + uView.y * 1.2) - 0.5) * 2.0), 3.2);
      float enSweep2 = pow(max(0.0, 1.0 - abs(fract(uiP.x * 2.9 + uiP.y * 1.4 - uView.x * 2.0 + uView.y * 1.5) - 0.5) * 2.0), 4.5);
      vec3 enTint = mix(vec3(0.92, 0.96, 1.0), spectrum * 0.55 + vec3(0.55), 0.38);
      uiCol += enTint * spMask.g * (0.14 + 0.68 * enSweep1 + 0.36 * enSweep2) * max(uFoil, 0.60);
      spotTwinkleEmit += enTint * spMask.g * (enSweep1 * 0.55 + enSweep2 * 0.65) * 1.15 * max(uFoil, 0.55);
    }
  }

  vec3 chCol = chTex.rgb;
  if (chTex.a > 0.01 && uFoil > 0.005) {
    if (fin > 0.5 && fin < 1.5) chCol += vec3(0.95, 0.98, 1.0) * sarEtchedGrooves(chP, uView) * 0.10 * uFoil;
    else if (fin > 2.5 && fin < 3.5) chCol += vec3(0.88, 0.96, 1.0) * lightBand * 0.08 * uFoil;
    else if (fin > 3.5 && fin < 4.5) chCol += vec3(1.0, 0.88, 0.45) * lightBand * 0.16 * uFoil;
    else if (fin > 4.5 && fin < 6.5) chCol += vec3(1.0, 0.90, 0.58) * lightBand * 0.12 * uFoil;
    else if (fin > 8.5 && fin < 9.5) {
      float chLum = dot(chTex.rgb, vec3(0.299, 0.587, 0.114));
      float darkInk = smoothstep(0.36, 0.10, chLum);
      chCol += vec3(0.96, 0.94, 0.88) * darkInk * lightBand * 0.34 * uFoil;
    } else if (fin > 11.5 && fin < 12.5) {
      chCol += vec3(0.92, 0.96, 1.0) * lightBand * 0.10 * uFoil;
    } else if (fin > 14.5 && fin < 15.5) {
      chCol += liquidChrome(chP, uView) * 0.16 * uFoil;
    } else if (fin > 19.5 && fin < 20.5) {
      chCol += brushedTitanium(chP, uView) * 0.18 * uFoil;
    } else if (fin > 21.5 && fin < 22.5) {
      chCol += oilImpasto(chP, uView, lightBand) * 0.32 * uFoil;
    } else if (fin > 22.5 && fin < 23.5) {
      chCol += waterCaustics(chP, uView) * 0.18 * uFoil;
    } else if (fin > 25.5 && fin < 27.5) {
      chCol += sharedOptic * 0.14 * uFoil;
    } else if (fin > 29.5 && fin < 30.5) {
      chCol += sharedOptic * 0.14 * uFoil;
    } else if (fin > 31.5 && fin < 32.5) {
      chCol += sharedOptic * 0.12 * uFoil;
    }
  }

  vec3 midCol = midTex.rgb;
  if (midVisible && uFoil > 0.005) {
    if (fin < 0.5 || (fin > 8.5 && fin < 9.5)) {
      midCol = blendUnderInkFoil(midCol, sharedOptic, 0.72 * uFoil);
    } else if (fin < 1.5) {
      midCol += mix(vec3(0.76, 0.90, 1.0), vec3(1.0, 0.94, 0.80), lightBand) * sarEtchedGrooves(midCardP, uView) * 0.24 * uFoil;
    } else if (fin > 9.5 && fin < 10.5) {
      midCol += kaboomStarburst(midCardP, uView, spectrum) * 0.34 * uFoil;
    } else if (fin > 25.5 && fin < 26.5) {
      midCol *= mix(0.88, 1.02, clamp(lightBand * 1.2 + 0.30, 0.0, 1.0));
      midCol = blendUnderInkFoil(midCol, sharedOptic, 0.80 * uFoil);
    } else if (fin > 28.5 && fin < 29.5) {
      midCol += sharedOptic * 0.56 * uFoil;
    } else if (fin > 23.5) {
      midCol = blendUnderInkFoil(midCol, sharedOptic, (fin > 26.5 && fin < 27.5 ? 0.86 : 0.74) * uFoil);
    }
    if (mixActive > 0.005) {
      midCol = blendUnderInkFoil(midCol, sharedMix, 0.76 * uFoil);
    }
  }

  vec3 foreCol = foreTex.rgb;
  if (foreVisible && uFoil > 0.005) {
    float goldInk = smoothstep(0.16, 0.36, min(foreTex.r, foreTex.g * 1.04) - foreTex.b * 1.25) * step(0.45, foreTex.r);
    if (goldInk > 0.01) {
      float goldInkSweep = pow(max(0.0, 1.0 - abs(fract(foreP.x * 1.1 - foreP.y * 0.7 + uView.x * 1.9 + uView.y * 0.9) - 0.5) * 2.0), 3.0);
      foreCol += mix(vec3(1.0, 0.85, 0.30), vec3(1.0, 0.98, 0.82), goldInkSweep) * goldInk * (0.20 + 0.85 * goldInkSweep) * uFoil;
    }
    if (fin < 0.5) foreCol = blendUnderInkFoil(foreCol, sharedOptic, 0.48 * uFoil);
    else if (fin > 28.5 && fin < 29.5) foreCol += sharedOptic * 0.36 * uFoil;
    else if (fin > 23.5) foreCol = blendUnderInkFoil(foreCol, sharedOptic, (fin > 26.5 && fin < 27.5 ? 0.68 : 0.54) * uFoil);
    if (mixActive > 0.005) {
      foreCol = blendUnderInkFoil(foreCol, sharedMix, 0.54 * uFoil);
    }
  }

  // Dedicated Real-Time Liquid-Steel / Cold-Blade Metallic Gleam on Rigid-Locked uHeroMetal (chP)!
  vec3 hmCol = hmTex.rgb;
  vec3 heroMetalEmit = vec3(0.0);
  if (hmTex.a > 0.01) {
    float hmLum = dot(hmTex.rgb, vec3(0.299, 0.587, 0.114));
    // Crisp razor-edge Hamon mask (bright steel cutting edge gleams strongest, dark Haki steel gets cool chrome flash!)
    float edgeBright = smoothstep(0.10, 0.55, hmLum);
    // Anisotropic dual counter-racing steel-blade specular slashes driven smoothly by screen tilt (uView)!
    float bladePhaseA = chP.x * 2.15 + chP.y * 1.45 + uView.x * 3.10 + uView.y * 1.75;
    float bladePhaseB = chP.x * 1.65 - chP.y * 2.25 - uView.x * 2.65 + uView.y * 2.10;
    float slashA = pow(max(0.0, 1.0 - abs(fract(bladePhaseA) - 0.5) * 2.0), 5.0);
    float slashB = pow(max(0.0, 1.0 - abs(fract(bladePhaseB + 0.32) - 0.5) * 2.0), 6.5);
    float microSteel = 0.82 + 0.18 * sin((chP.x * 320.0 - chP.y * 260.0) + uView.x * 12.0);
    // Sharp traveling diamond glint racing along the blade surface as you tilt!
    vec2 bUv = rot2(vec2(chP.x, chP.y * uAspect) + uView * 0.04, 0.42) * 14.0;
    vec2 bId = floor(bUv);
    vec2 bF = fract(bUv) - 0.5;
    vec2 bR = hash22(bId + 21.7);
    vec2 bQ = rot2(bF - (bR - 0.5) * 0.36, -0.42);
    float bFl = flakeSpec(bR, uView * 1.45, 7.5) * step(0.32, bR.x);
    float bStar = exp(-abs(bQ.y) * 78.0) * exp(-abs(bQ.x) * 4.2)
                + exp(-abs(bQ.x) * 78.0) * exp(-abs(bQ.y) * 4.2)
                + exp(-length(bQ) * 24.0) * 1.35;
    float fStrength = max(uFoil, 0.72);
    float isWarmMetal = smoothstep(0.08, 0.28, hmTex.r - hmTex.b);
    vec3 coolSteel = mix(vec3(0.62, 0.88, 1.0), vec3(1.0, 1.0, 1.0), clamp(slashA * 1.15 + edgeBright * 0.55, 0.0, 1.0));
    vec3 warmMetal = mix(vec3(1.00, 0.78, 0.30), vec3(1.0, 0.97, 0.84), clamp(slashA * 1.15 + edgeBright * 0.55, 0.0, 1.0));
    vec3 metalHue = mix(coolSteel, warmMetal, isWarmMetal);
    vec3 starTint = mix(vec3(0.84, 0.96, 1.0), vec3(1.0, 0.92, 0.66), isWarmMetal);
    vec3 gleam = metalHue * ((0.24 + 0.82 * edgeBright) * (slashA * 1.25 + slashB * 0.88) * microSteel + (0.14 + 0.44 * slashA) * (1.0 - edgeBright))
               + mix(starTint, vec3(1.0), 0.68) * bStar * bFl * (0.58 + 1.35 * slashA);
    hmCol += gleam * fStrength;
    // Feed the hottest metallic-flash peak into dual-pass HDR Bloom!
    heroMetalEmit = metalHue * hmTex.a * (pow(slashA, 1.6) * (0.68 + 1.25 * edgeBright) + pow(slashB, 1.8) * 0.85 + bStar * bFl * 2.05) * 2.1 * fStrength;
  }

  // Crisp metallic foil sheen for isolated floating front emblems (lifted VS/e badges + 24K gold signatures on accP!)
  vec3 accCol = accTex.rgb;
  if (accTex.a > 0.01) {
    vec4 spAcc = texture2D(uSparkle, accP) * inBounds(accP);
    float accSweep = pow(max(0.0, 1.0 - abs(fract(accP.x * 1.6 - accP.y * 0.95 + uView.x * 2.3 + uView.y * 1.1) - 0.5) * 2.0), 3.0);
    float accSweep2 = pow(max(0.0, 1.0 - abs(fract(accP.x * 2.8 + accP.y * 1.5 - uView.x * 1.9 + uView.y * 1.4) - 0.5) * 2.0), 4.2);
    float isGoldInk = smoothstep(0.06, 0.22, min(accTex.r, accTex.g * 1.08) - accTex.b * 1.15) * step(0.32, accTex.r);
    vec3 badgeTint = mix(vec3(0.76, 0.93, 1.0), spectrum * 0.55 + vec3(0.55), 0.36);
    vec3 goldTint = mix(vec3(1.0, 0.82, 0.26), vec3(1.0, 0.98, 0.84), accSweep);
    vec3 accTint = mix(badgeTint, goldTint, isGoldInk);
    float fAcc = max(uFoil, 0.55);
    accCol += accTint * (0.06 + 0.36 * accSweep + 0.16 * accSweep2) * fAcc;
    // Pixel-locked diamond sparkle glints riding directly on floating 3D gold signatures & VS/e emblems!
    vec2 agUv = accP * vec2(36.0, 50.0);
    vec2 agId = floor(agUv);
    vec2 agF = fract(agUv) - 0.5;
    vec2 agR = hash22(agId + 23.7);
    vec2 agD = agF - (agR - 0.5) * 0.36;
    float agStar = pow(max(0.0, 1.0 - abs(agD.x) * 11.0), 6.5) * pow(max(0.0, 1.0 - abs(agD.y) * 2.2), 2.8)
                 + pow(max(0.0, 1.0 - abs(agD.y) * 11.0), 6.5) * pow(max(0.0, 1.0 - abs(agD.x) * 2.2), 2.8);
    float agPulse = pow(max(0.0, cos(agR.x * 6.283 + uView.x * 9.0 + uView.y * 6.0)), 3.6);
    float agHot = step(0.42, agR.y) * agStar * agPulse;
    float spBoost = max(spAcc.r, spAcc.g);
    accCol += accTint * agHot * (0.55 + 0.95 * spBoost) * fAcc;
    spotTwinkleEmit += accTint * accTex.a * (accSweep * 0.55 + agHot * 1.45) * (0.65 + 1.15 * spBoost) * fAcc;
  }

  if (uDepth >= 0.0) {
    col = bgCol * bgTex.a;
    alpha = bgTex.a;
    if (uMidOverUi > 0.5) {
      col = mix(col, uiCol, uiTex.a);
      alpha = clamp(alpha + (1.0 - alpha) * uiTex.a, 0.0, 1.0);
      col = mix(col, midCol, midTex.a);
      alpha = clamp(alpha + (1.0 - alpha) * midTex.a, 0.0, 1.0);
      col = mix(col, foreCol, foreTex.a);
      alpha = clamp(alpha + (1.0 - alpha) * foreTex.a, 0.0, 1.0);
    } else {
      // Hollow-window Pop-Out: bg -> midBg -> foreBase stay cleanly framed BEHIND ui, while hero + frontAccent pop OUT!
      col = mix(col, midCol, midTex.a);
      alpha = clamp(alpha + (1.0 - alpha) * midTex.a, 0.0, 1.0);
      col = mix(col, foreCol, foreTex.a);
      alpha = clamp(alpha + (1.0 - alpha) * foreTex.a, 0.0, 1.0);
      col = mix(col, uiCol, uiTex.a);
      alpha = clamp(alpha + (1.0 - alpha) * uiTex.a, 0.0, 1.0);
    }
    col *= (1.0 - castShadow);
    if (uHeroMetalOver < 0.5) {
      col = mix(col, hmCol, hmTex.a);
      alpha = clamp(alpha + (1.0 - alpha) * hmTex.a, 0.0, 1.0);
      col = mix(col, chCol, chTex.a);
      alpha = clamp(alpha + (1.0 - alpha) * chTex.a, 0.0, 1.0);
    } else {
      col = mix(col, chCol, chTex.a);
      alpha = clamp(alpha + (1.0 - alpha) * chTex.a, 0.0, 1.0);
      col = mix(col, hmCol, hmTex.a);
      alpha = clamp(alpha + (1.0 - alpha) * hmTex.a, 0.0, 1.0);
    }
    col = mix(col, accCol, accTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * accTex.a, 0.0, 1.0);
  } else {
    // Full-Art Glass Box (sealed inside bgCardMask): BG -> MidBG -> ForeBase -> Rigid Hero+Metal -> ForeAccent -> Front Glass UI!
    col = bgCol * bgTex.a;
    alpha = bgTex.a;
    col = mix(col, midCol, midTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * midTex.a, 0.0, 1.0);
    col = mix(col, foreCol, foreTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * foreTex.a, 0.0, 1.0);
    col *= (1.0 - castShadow);
    if (uHeroMetalOver < 0.5) {
      col = mix(col, hmCol, hmTex.a);
      alpha = clamp(alpha + (1.0 - alpha) * hmTex.a, 0.0, 1.0);
      col = mix(col, chCol, chTex.a);
      alpha = clamp(alpha + (1.0 - alpha) * chTex.a, 0.0, 1.0);
    } else {
      col = mix(col, chCol, chTex.a);
      alpha = clamp(alpha + (1.0 - alpha) * chTex.a, 0.0, 1.0);
      col = mix(col, hmCol, hmTex.a);
      alpha = clamp(alpha + (1.0 - alpha) * hmTex.a, 0.0, 1.0);
    }
    col = mix(col, accCol, accTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * accTex.a, 0.0, 1.0);
    col = mix(col, uiCol, uiTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * uiTex.a, 0.0, 1.0);
  }

  if (uExplode > 0.02) {
    float stVis = stSample * uExplode;
    vec3 stPreview = mix(vec3(0.45, 0.90, 1.0), spectrum, 0.45);
    col = mix(col, stPreview, stVis * 0.92);
    alpha = clamp(alpha + (1.0 - alpha) * stVis, 0.0, 1.0);
  }

  if (alpha <= 0.001) {
    gl_FragColor = uGlowPass > 0.5 ? packRGBM(vec3(0.0)) : vec4(0.0);
    return;
  }

  float softbox = pow(max(0.0, 1.0 - length((bgCardP - vec2(0.5 + uView.x * 0.55, 0.55 + uView.y * 0.5)) * vec2(1.0, 0.78))), 4.2);
  float diagStreak = pow(max(0.0, 1.0 - abs((bgCardP.x * 0.72 + bgCardP.y * 0.42) - (0.55 - uView.x * 0.35)) * 4.2), 3.0);
  float glareBoost = (fin > 7.5 && fin < 8.5) ? 0.24 : 0.11;
  col += vec3(0.95, 0.98, 1.0) * (softbox * glareBoost + diagStreak * glareBoost * 0.65) * alpha * (1.0 - uExplode * 0.6);

  // Restrained Optical Liquid Iridescence + Physical Softbox Specular (Oracle-grade: 90% pure artwork, iridescence strictly rides the passing specular band & bright highlights!)
  if (uFlow > 0.01 && uExplode < 0.15) {
    vec2 fp = bgCardP;
    // Slow, broad, organic flowing caustic wave (low frequency, silky, NEVER busy neon slime!)
    vec2 flowWarp = fp + 0.08 * vec2(
      sin(fp.y * 3.1 - uTime * 0.65 + uView.x * 1.4),
      cos(fp.x * 2.7 + uTime * 0.52 - uView.y * 1.2)
    );
    // Single wide diagonal studio light sweep coupled to tilt + gentle slow drift
    float sweepPos = 0.52 - uView.x * 0.48 + uView.y * 0.24 + sin(uTime * 0.45) * 0.08;
    float sweepCoord = flowWarp.x * 0.72 + flowWarp.y * 0.52;
    float specBand = exp(-pow((sweepCoord - sweepPos) * 5.2, 2.0));
    float thinRibbon = exp(-pow((sweepCoord - sweepPos - 0.11) * 14.0, 2.0));
    // Fine cylindrical lenticular micro-ribs visible ONLY inside the passing light band
    float lentRib = 0.72 + 0.28 * sin(fp.x * 210.0 + uView.x * 14.0);
    // Soft opalescent pearl-prism dispersion (cool icy cyan -> soft lilac -> warm champagne, NEVER harsh saturated neon!)
    vec3 opal = mix(vec3(0.76, 0.88, 1.0), prismPalette(sweepCoord * 2.4 + uView.x * 1.3 + uTime * 0.12), 0.52);
    // Strict highlight-preserving mask: keeps dark ink & midtone portraits crisp, catches luminous energy lines & gloss!
    float baseLum = dot(col / max(alpha, 0.0001), vec3(0.299, 0.587, 0.114));
    float hiMask = smoothstep(0.28, 0.82, baseLum);
    vec3 sheen = opal * (specBand * 0.34 * lentRib + thinRibbon * 0.42) * (0.22 + 0.78 * hiMask);
    vec3 whiteGlare = vec3(0.97, 0.99, 1.0) * specBand * 0.14;
    col += (sheen + whiteGlare) * uFlow * alpha * (1.0 - uExplode * 0.8);
  }

  float env = smoothstep(0.04, 0.45, lightBand);
  vec3 emitTint = vec3(0.65, 0.92, 1.0);
  if (fin < 0.5) emitTint = mix(vec3(0.55, 0.88, 1.0), vec3(0.86, 0.72, 1.0), 0.45);
  else if (fin < 1.5) emitTint = mix(vec3(0.88, 0.95, 1.0), vec3(1.0, 0.90, 0.68), 0.45);
  else if (fin < 2.5) emitTint = mix(vec3(0.45, 0.95, 1.0), vec3(0.92, 0.99, 1.0), 0.5);
  else if (fin < 3.5) emitTint = mix(vec3(0.82, 0.95, 1.0), vec3(1.0, 1.0, 1.0), 0.55); // Cracked Ice crisp white-ice rim
  else if (fin < 4.5) emitTint = vec3(1.0, 0.84, 0.28);                                // Superfractor blazing gold rim
  else if (fin < 5.5) emitTint = vec3(1.0, 0.80, 0.30);                                // Manga Foil gold character rim
  else if (fin < 6.5) emitTint = vec3(1.0, 0.82, 0.34);                                // Liquid Gold SP
  else if (fin < 7.5) emitTint = spectrum * 0.88 + vec3(0.12);                         // Chromatic HDR Contour
  else if (fin < 8.5) emitTint = vec3(0.0);                                            // Studio
  else if (fin < 9.5) emitTint = vec3(1.0, 0.92, 0.68);                                // Sketch Spot-UV warm gold-paper rim
  else if (fin < 10.5) emitTint = mix(vec3(0.45, 0.92, 1.0), spectrum, 0.45);          // Kaboom Starburst
  else if (fin < 11.5) emitTint = mix(vec3(0.85, 0.92, 1.0), spectrum, 0.35);          // Master Ball
  else if (fin < 12.5) emitTint = vec3(0.92, 0.96, 1.0);                               // Silver Prizm
  else if (fin < 13.5) emitTint = mix(vec3(0.50, 0.94, 1.0), vec3(0.86, 0.78, 1.0), 0.4); // Mojo Wave
  else if (fin < 14.5) emitTint = mix(vec3(0.85, 0.96, 1.0), spectrum, 0.4);           // Disco Scales
  else if (fin < 15.5) emitTint = vec3(0.90, 0.95, 1.0);                               // Liquid Chrome
  else if (fin < 16.5) emitTint = mix(vec3(1.0, 0.82, 0.45), spectrum, 0.55);          // Stained Glass
  else if (fin < 17.5) emitTint = mix(vec3(0.34, 0.94, 0.80), vec3(0.86, 0.68, 1.0), 0.45); // Aurora Silk
  else if (fin < 18.5) emitTint = vec3(0.28, 0.92, 1.0);                               // Cyber Scanline
  else if (fin < 19.5) emitTint = vec3(0.96, 0.88, 0.98);                              // Mother of Pearl
  else if (fin < 20.5) emitTint = vec3(0.94, 0.88, 0.74);                              // Brushed Titanium
  else if (fin < 21.5) emitTint = vec3(0.98, 0.91, 0.74);                              // Cotton Letterpress
  else if (fin < 22.5) emitTint = vec3(1.0, 0.90, 0.70);                               // Oil Impasto
  else if (fin < 23.5) emitTint = vec3(0.45, 0.94, 1.0);                               // Water Caustics
  else if (fin < 24.5) emitTint = vec3(0.84, 0.96, 1.0);                               // Snowflake Crystal
  else if (fin < 25.5) emitTint = mix(vec3(0.92, 0.96, 1.0), spectrum, 0.40);          // Cross-Star Glint
  else if (fin < 26.5) emitTint = mix(vec3(1.0, 0.92, 0.76), spectrum, 0.35);          // Cat's Eye Sequins
  else if (fin < 27.5) emitTint = mix(vec3(0.94, 0.98, 1.0), spectrum, 0.45);          // Mirror Big Sequins
  else if (fin < 28.5) emitTint = mix(vec3(0.70, 0.90, 1.0), spectrum, 0.42);          // Vintage Galaxy
  else if (fin < 29.5) emitTint = mix(vec3(0.86, 0.94, 1.0), spectrum, 0.35);          // X-Fractor
  else if (fin < 30.5) emitTint = vec3(1.0, 0.85, 0.36);                               // 24K Gold Shimmer
  else emitTint = vec3(1.0, 0.78, 0.88);                                               // Sakura Foil

  // Crisp HDR glint emission ONLY on the hottest razor-sharp specular diamond/starburst peaks (true "爆闪" bloom!)
  float isBurst = max(step(26.5, fin) * step(fin, 27.5), step(0.15, uMixInt1.x));
  float isOptic = step(fin, 0.5) + step(23.5, fin) + step(0.005, mixActive);
  vec3 foilHotEmit = max(col - vec3(isBurst > 0.5 ? 1.02 : 1.18), vec3(0.0)) * clamp(isOptic, 0.0, 1.0) * uFoil * (1.0 - uiTex.a * 0.7) * (1.0 - chTex.a * 0.65) * (isBurst > 0.5 ? 2.6 : 1.5);

  float uiOcclude = (uDepth < 0.0) ? (1.0 - uiTex.a) : 1.0;
  float hmVisMask = (uHeroMetalOver < 0.5) ? (1.0 - chTex.a * 0.92) : 1.0;
  vec3 emission = emitTint * contourLine * (0.22 + 0.95 * env) * uFoil * uGlow * 14.0 * uiOcclude
                + (spotTwinkleEmit + foilHotEmit + heroMetalEmit * hmVisMask * uiOcclude) * (1.0 - uExplode);

  if (uGlowPass > 0.5) {
    gl_FragColor = packRGBM(max(emission - vec3(0.65), vec3(0.0)));
    return;
  }

  vec3 bloom = unpackRGBM(texture2D(uBloomNear, vUv)) * 0.58 + unpackRGBM(texture2D(uBloomWide, vUv)) * 0.82;
  bloom *= uiOcclude * (0.35 + 0.65 * contourLine);

  vec3 baseRgb = clamp(col / max(alpha, 0.0001), 0.0, 1.0);
  vec3 linear = pow(baseRgb, vec3(2.2));
  vec3 hdr = linear + emission * 0.24 + bloom * 0.72;
  vec3 mapped = 1.0 - exp(-hdr * 1.15);
  vec3 finalRgb = mix(linear, mapped, clamp(length(emission + bloom) * 0.35, 0.0, 1.0));
  vec3 srgb = pow(clamp(finalRgb, 0.0, 1.0), vec3(1.0 / 2.2));

  gl_FragColor = vec4(srgb * alpha, alpha);
}
`;

export const FINISH_MODES = [
  // 经典卡艺 (Classic TCG & Standalone + Stackable Physical Foils)
  { id: 'cosmos',           index: 0,  cat: 'tcg',   zh: '经典星云闪',   en: 'Cosmos Swirl' },
  { id: 'hyper_burst',      index: 27, cat: 'tcg',   zh: '满屏爆闪',     en: 'Hyper Burst' },
  { id: 'snowflake_holo',   index: 24, cat: 'tcg',   zh: '雪花晶闪',     en: 'Snowflake Foil' },
  { id: 'cross_star',       index: 25, cat: 'tcg',   zh: '细针十字星',   en: 'JP Cross-Star' },
  { id: 'big_sequin',       index: 32, cat: 'tcg',   zh: '镜面大亮片',   en: 'Mirror Sequins' },
  { id: 'cat_eye',          index: 26, cat: 'tcg',   zh: '丝绒猫眼闪',   en: 'Velvet Cat-Eye' },
  { id: 'frost_lattice',    index: 33, cat: 'tcg',   zh: '冰晶星纹闪',   en: 'SV Star-Frost' },
  { id: 'starburst',        index: 10, cat: 'tcg',   zh: '射线爆裂闪',   en: 'Kaboom Burst' },
  { id: 'galaxy_holo',      index: 28, cat: 'tcg',   zh: '复古银河点',   en: 'Vintage Galaxy' },
  { id: 'sar',              index: 1,  cat: 'tcg',   zh: 'SAR压纹',      en: 'SAR Etched' },
  { id: 'masterball',       index: 11, cat: 'tcg',   zh: '大师球纹',     en: 'Master Ball' },
  { id: 'crystal',          index: 2,  cat: 'tcg',   zh: '水晶碎钻',     en: 'Crystal Prism' },
  { id: 'cracked_ice',      index: 3,  cat: 'tcg',   zh: '碎冰折',       en: 'Cracked Ice' },
  { id: 'manga',            index: 5,  cat: 'tcg',   zh: '漫画银金',     en: 'Manga Foil' },
  { id: 'sketch_uv',        index: 9,  cat: 'tcg',   zh: '手绘局光',     en: 'Sketch Spot-UV' },

  // 奢华金属与折光 (Luxury Metals & Sports Refractors)
  { id: 'refractor_x',      index: 29, cat: 'metal', zh: 'X-折棋盘格', en: 'X-Fractor' },
  { id: 'gold_shimmer',     index: 30, cat: 'metal', zh: '金沙流光',   en: 'Gold Shimmer' },
  { id: 'superfractor',     index: 4,  cat: 'metal', zh: '螺旋金折',   en: 'Superfractor' },
  { id: 'prizm_silver',     index: 12, cat: 'metal', zh: '银折Prizm',  en: 'Silver Prizm' },
  { id: 'liquid_chrome',    index: 15, cat: 'metal', zh: '液态水银',   en: 'Liquid Chrome' },
  { id: 'brushed_titanium', index: 20, cat: 'metal', zh: '拉丝钛金',   en: 'Brushed Titanium' },
  { id: 'gold',             index: 6,  cat: 'metal', zh: '鎏金浮雕',   en: 'Liquid Gold' },
  { id: 'wave_shimmer',     index: 13, cat: 'metal', zh: '水波浪闪',   en: 'Mojo Wave' },
  { id: 'dragon_scale',     index: 14, cat: 'metal', zh: '龙鳞碎闪',   en: 'Disco Scales' },
  { id: 'contour',          index: 7,  cat: 'metal', zh: '轮廓流光',   en: 'HDR Contour' },

  // 艺术、海报与跨界材质 (Art, Editorial & Cross-Domain)
  { id: 'cherry_blossom',   index: 31, cat: 'art',   zh: '樱吹雪闪',   en: 'Sakura Foil' },
  { id: 'mother_of_pearl',  index: 19, cat: 'art',   zh: '螺钿贝母',   en: 'Mother of Pearl' },
  { id: 'aurora_silk',      index: 17, cat: 'art',   zh: '极光丝绸',   en: 'Aurora Silk' },
  { id: 'stained_glass',    index: 16, cat: 'art',   zh: '教堂彩窗',   en: 'Stained Glass' },
  { id: 'cyber_scan',       index: 18, cat: 'art',   zh: '赛博扫描',   en: 'Cyber Scanline' },
  { id: 'velvet_letterpress', index: 21, cat: 'art', zh: '绵纸压凹',   en: 'Cotton Letterpress' },
  { id: 'oil_impasto',      index: 22, cat: 'art',   zh: '厚涂油画',   en: 'Oil Impasto' },
  { id: 'prism_caustics',   index: 23, cat: 'art',   zh: '水波焦散',   en: 'Water Caustics' },
  { id: 'studio',           index: 8,  cat: 'art',   zh: '裸眼纯透',   en: 'Clean Studio' },
];

export async function createHoloRenderer(canvas) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  if (!gl) throw new Error('WebGL is not supported in this browser.');

  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error('Shader compile failed: ' + gl.getShaderInfoLog(s));
    }
    return s;
  };
  const linkProgram = (fragSrc) => {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT_SRC));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fragSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error('Program link failed: ' + gl.getProgramInfoLog(p));
    }
    return p;
  };

  const sceneProg = linkProgram(SCENE_FRAG_SRC);
  const blurProg = linkProgram(BLUR_FRAG_SRC);

  const bindQuad = (prog) => {
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  };

  const createTex = (filter) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };

  const makeFbo = (w, h) => {
    const tex = createTex(gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  };

  // Optimal Native 2x Retina Backing Buffer (1160x1624 -> 1.88M px instead of 4.74M px: 2.5x faster, 100% Retina crisp!)
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = Math.round(Math.min(1160, Math.max(920, window.innerWidth * dpr * 0.55)));
  const ch = Math.round(cw * 1.4);
  canvas.width = cw;
  canvas.height = ch;

  const fboEmit = makeFbo(Math.round(cw * 0.34), Math.round(ch * 0.34));
  const fboTmpA = makeFbo(Math.round(cw * 0.34), Math.round(ch * 0.34));
  const fboNear = makeFbo(Math.round(cw * 0.34), Math.round(ch * 0.34));
  const fboTmpB = makeFbo(Math.round(cw * 0.17), Math.round(ch * 0.17));
  const fboWide = makeFbo(Math.round(cw * 0.17), Math.round(ch * 0.17));

  const u = {
    view: gl.getUniformLocation(sceneProg, 'uView'),
    aspect: gl.getUniformLocation(sceneProg, 'uAspect'),
    depth: gl.getUniformLocation(sceneProg, 'uDepth'),
    glow: gl.getUniformLocation(sceneProg, 'uGlow'),
    foil: gl.getUniformLocation(sceneProg, 'uFoil'),
    finish: gl.getUniformLocation(sceneProg, 'uFinish'),
    explode: gl.getUniformLocation(sceneProg, 'uExplode'),
    glowPass: gl.getUniformLocation(sceneProg, 'uGlowPass'),
    px: gl.getUniformLocation(sceneProg, 'uPx'),
    midOverUi: gl.getUniformLocation(sceneProg, 'uMidOverUi'),
    heroMetalOver: gl.getUniformLocation(sceneProg, 'uHeroMetalOver'),
    mixInt1: gl.getUniformLocation(sceneProg, 'uMixInt1'),
    mixInt2: gl.getUniformLocation(sceneProg, 'uMixInt2'),
    mixScl1: gl.getUniformLocation(sceneProg, 'uMixScl1'),
    mixScl2: gl.getUniformLocation(sceneProg, 'uMixScl2'),
    layerAlpha: gl.getUniformLocation(sceneProg, 'uLayerAlpha'),
    cornerRadius: gl.getUniformLocation(sceneProg, 'uCornerRadius'),
    time: gl.getUniformLocation(sceneProg, 'uTime'),
    flow: gl.getUniformLocation(sceneProg, 'uFlow'),
  };

  bindQuad(sceneProg);
  ['uBg', 'uChar', 'uUi', 'uStruct', 'uBloomNear', 'uBloomWide', 'uMidBg', 'uForeBase', 'uFrontAccent', 'uSparkle', 'uHeroMetal'].forEach((name, idx) => {
    gl.uniform1i(gl.getUniformLocation(sceneProg, name), idx);
  });
  gl.uniform1f(u.aspect, 1.4);
  gl.uniform1f(u.px, 1.0 / cw);
  gl.uniform1f(u.midOverUi, 0.0);
  gl.uniform1f(u.heroMetalOver, 0.0);
  gl.uniform4f(u.mixInt1, 0, 0, 0, 0);
  gl.uniform2f(u.mixInt2, 0, 0);
  gl.uniform4f(u.mixScl1, 1, 1, 1, 1);
  gl.uniform2f(u.mixScl2, 1, 1);
  gl.uniform3f(u.layerAlpha, 1, 1, 1);
  gl.uniform1f(u.cornerRadius, 0.044);
  gl.uniform1f(u.time, 0.0);
  gl.uniform1f(u.flow, 0.0);

  // 1x1 transparent fallback texture for cards that don't specify optional extra depth layers
  const emptyTex = createTex(gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

  bindQuad(blurProg);
  gl.uniform1i(gl.getUniformLocation(blurProg, 'uSource'), 0);
  const uStep = gl.getUniformLocation(blurProg, 'uTexelStep');

  let layerTex = [null, null, null, null];
  let extraTex = [null, null, null, null, null]; // [midBg, foreBase, frontAccent, sparkle, heroMetal]

  const loadImage = (src, retries = 2) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => {
        if (retries > 0) {
          setTimeout(() => loadImage(src, retries - 1).then(resolve, reject), 120);
        } else {
          reject(new Error('Failed to load layer: ' + src));
        }
      };
      img.src = retries < 2 ? `${src}${src.includes('?') ? '&' : '?'}r=${retries}` : src;
    });

  function deriveStructureCanvas(charImg) {
    const c = document.createElement('canvas');
    c.width = charImg.naturalWidth || charImg.width;
    c.height = charImg.naturalHeight || charImg.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(charImg, 0, 0);
    const id = ctx.getImageData(0, 0, c.width, c.height);
    const d = id.data;
    const w = c.width, h = c.height;
    const out = ctx.createImageData(w, h);
    const o = out.data;
    const lumaAt = (x, y) => {
      const i = (y * w + x) * 4;
      const a = d[i + 3] / 255;
      return ((0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255) * a;
    };
    const alphaAt = (x, y) => d[(y * w + x) * 4 + 3] / 255;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4;
        const a = d[i + 3] / 255;
        if (a < 0.04) continue;
        const gxA = alphaAt(x + 1, y) - alphaAt(x - 1, y);
        const gyA = alphaAt(x, y + 1) - alphaAt(x, y - 1);
        const gxL = lumaAt(x + 1, y) - lumaAt(x - 1, y);
        const gyL = lumaAt(x, y + 1) - lumaAt(x, y - 1);
        const edge = Math.min(1, Math.max(0, (Math.max(Math.hypot(gxA, gyA) * 1.6, Math.hypot(gxL, gyL) * 1.8) - 0.12) * 2.2));
        o[i] = 255; o[i + 1] = 255; o[i + 2] = 255;
        o[i + 3] = Math.round(edge * 255);
      }
    }
    ctx.putImageData(out, 0, 0);
    return c;
  }

  function uploadTex(source) {
    const t = createTex(gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return t;
  }

  async function setLayers({ bg, character, ui, structure, midBg, foreBase, frontAccent, sparkle, heroMetal }) {
    const [bgImg, chImg, uiImg, midImg, foreImg, accImg, spImg, hmImg] = await Promise.all([
      loadImage(bg),
      loadImage(character),
      ui ? loadImage(ui) : Promise.resolve(null),
      midBg ? loadImage(midBg) : Promise.resolve(null),
      foreBase ? loadImage(foreBase) : Promise.resolve(null),
      frontAccent ? loadImage(frontAccent) : Promise.resolve(null),
      sparkle ? loadImage(sparkle) : Promise.resolve(null),
      heroMetal ? loadImage(heroMetal) : Promise.resolve(null),
    ]);
    const stSrc = structure ? await loadImage(structure) : deriveStructureCanvas(chImg);
    layerTex.forEach((t) => { if (t) gl.deleteTexture(t); });
    extraTex.forEach((t) => { if (t) gl.deleteTexture(t); });
    layerTex = [uploadTex(bgImg), uploadTex(chImg), uiImg ? uploadTex(uiImg) : null, uploadTex(stSrc)];
    extraTex = [
      midImg ? uploadTex(midImg) : null,
      foreImg ? uploadTex(foreImg) : null,
      accImg ? uploadTex(accImg) : null,
      spImg ? uploadTex(spImg) : null,
      hmImg ? uploadTex(hmImg) : null,
    ];
    const aspect = (bgImg.naturalHeight || 1036) / (bgImg.naturalWidth || 740);
    bindQuad(sceneProg);
    gl.uniform1f(u.aspect, aspect);
  }

  function bindUnit(tex, unit) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  }

  function blurStep(src, dst, dx, dy) {
    bindQuad(blurProg);
    bindUnit(src.tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
    gl.viewport(0, 0, dst.w, dst.h);
    gl.uniform2f(uStep, dx / src.w, dy / src.h);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function render({ rx = 0, ry = 0, depth = 1.35, glow = 0.75, foil = 1.0, finishIndex = 0, explode = 0, midOverUi = false, heroMetalOver = false, mix = null, layerAlpha = null, cornerRadius = 0.044, time = 0.0, flow = 0.0 }) {
    if (!layerTex[0]) return;
    const vx = Math.sin((ry * Math.PI) / 180) * 0.95;
    const vy = Math.sin((rx * Math.PI) / 180) * 0.95;

    bindQuad(sceneProg);
    layerTex.forEach((t, i) => bindUnit(t || emptyTex, i));
    bindUnit(fboNear.tex, 4);
    bindUnit(fboWide.tex, 5);
    bindUnit(extraTex[0] || emptyTex, 6);
    bindUnit(extraTex[1] || emptyTex, 7);
    bindUnit(extraTex[2] || emptyTex, 8);
    bindUnit(extraTex[3] || emptyTex, 9);
    bindUnit(extraTex[4] || emptyTex, 10);
    gl.uniform2f(u.view, vx, vy);
    gl.uniform1f(u.depth, depth);
    gl.uniform1f(u.glow, glow);
    gl.uniform1f(u.foil, foil);
    gl.uniform1f(u.finish, finishIndex);
    gl.uniform1f(u.explode, explode);
    gl.uniform1f(u.midOverUi, midOverUi ? 1.0 : 0.0);
    gl.uniform1f(u.heroMetalOver, heroMetalOver ? 1.0 : 0.0);
    gl.uniform1f(u.cornerRadius, cornerRadius);
    gl.uniform1f(u.time, time);
    gl.uniform1f(u.flow, flow);
    if (layerAlpha) {
      gl.uniform3f(u.layerAlpha, layerAlpha[0] ?? 1, layerAlpha[1] ?? 1, layerAlpha[2] ?? 1);
    } else {
      gl.uniform3f(u.layerAlpha, 1, 1, 1);
    }
    if (mix) {
      gl.uniform4f(u.mixInt1, mix.burstInt || 0, mix.snowInt || 0, mix.crossInt || 0, mix.cosmosInt || 0);
      gl.uniform2f(u.mixInt2, mix.catEyeInt || 0, mix.sequinInt || 0);
      gl.uniform4f(u.mixScl1, mix.burstScl || 1, mix.snowScl || 1, mix.crossScl || 1, mix.cosmosScl || 1);
      gl.uniform2f(u.mixScl2, mix.catEyeScl || 1, mix.sequinScl || 1);
    } else {
      gl.uniform4f(u.mixInt1, 0, 0, 0, 0);
      gl.uniform2f(u.mixInt2, 0, 0);
      gl.uniform4f(u.mixScl1, 1, 1, 1, 1);
      gl.uniform2f(u.mixScl2, 1, 1);
    }
    gl.uniform1f(u.glowPass, 1.0);

    gl.bindFramebuffer(gl.FRAMEBUFFER, fboEmit.fbo);
    gl.viewport(0, 0, fboEmit.w, fboEmit.h);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    blurStep(fboEmit, fboTmpA, 1.35, 0.0);
    blurStep(fboTmpA, fboNear, 0.0, 1.35);
    blurStep(fboNear, fboTmpB, 4.2, 0.0);
    blurStep(fboTmpB, fboWide, 0.0, 2.6);

    bindQuad(sceneProg);
    layerTex.forEach((t, i) => bindUnit(t || emptyTex, i));
    bindUnit(fboNear.tex, 4);
    bindUnit(fboWide.tex, 5);
    bindUnit(extraTex[0] || emptyTex, 6);
    bindUnit(extraTex[1] || emptyTex, 7);
    bindUnit(extraTex[2] || emptyTex, 8);
    bindUnit(extraTex[3] || emptyTex, 9);
    bindUnit(extraTex[4] || emptyTex, 10);
    gl.uniform1f(u.glowPass, 0.0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cw, ch);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function dispose() {
    layerTex.forEach((t) => { if (t) gl.deleteTexture(t); });
    extraTex.forEach((t) => { if (t) gl.deleteTexture(t); });
    gl.deleteTexture(emptyTex);
    [fboEmit, fboTmpA, fboNear, fboTmpB, fboWide].forEach((f) => {
      gl.deleteFramebuffer(f.fbo);
      gl.deleteTexture(f.tex);
    });
    gl.deleteBuffer(quadBuf);
    gl.deleteProgram(sceneProg);
    gl.deleteProgram(blurProg);
  }

  return { setLayers, render, dispose };
}
