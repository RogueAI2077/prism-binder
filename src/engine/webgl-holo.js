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

uniform vec2 uView;        // Normalized view angle (-1..+1)
uniform float uAspect;     // Card height / width (e.g. 1.4)
uniform float uDepth;      // Signed depth: -2.5 (recessed) to +2.5 (pop-out)
uniform float uGlow;       // Contour HDR glow intensity (0..2.5)
uniform float uFoil;       // Foil reflectance strength (0..1.5)
uniform float uFinish;     // 0..8 finish index
uniform float uExplode;    // 0..1 layer spread inspection
uniform float uGlowPass;   // 1.0 = emit HDR pass, 0.0 = final display pass
uniform float uPx;         // 1.0 / canvasWidth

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

// 0: Rich Multi-Rule Vintage Cosmos Starlight, 4-Point Sparkles & Dual Swirls (Background-Focused)
vec3 cosmosHolo(vec2 p, vec2 viewDir, float lightBand, vec3 spectrum) {
  vec3 acc = vec3(0.0);

  // Subtle holographic iridescent base sheen sweeping strictly across background foil
  acc += mix(vec3(0.35, 0.85, 1.0), spectrum, 0.55) * lightBand * 0.24;

  // Tier 1: Large counter-parallax cosmic bokeh orbs
  vec2 uvA = (p + viewDir * 0.11) * vec2(6.8, 9.5);
  vec2 idA = floor(uvA);
  vec2 fA = fract(uvA) - 0.5;
  vec2 rndA = hash22(idA);
  float rA = length(fA - (rndA - 0.5) * 0.44);
  float orbA = smoothstep(0.32, 0.03, rA) * step(0.32, rndA.x);
  float gateA = pow(max(0.0, cos((rndA.y * 6.283) + viewDir.x * 5.0 + viewDir.y * 3.4)), 2.4);
  vec3 colA = mix(vec3(0.45, 0.92, 1.0), mix(vec3(0.95, 0.65, 1.0), vec3(1.0, 0.88, 0.48), rndA.x), rndA.y);
  acc += colA * orbA * (0.32 + 1.15 * gateA);

  // Tier 2: Dense mid-depth diamond starlight beads
  vec2 uvB = (p - viewDir * 0.08 + 0.31) * vec2(12.5, 17.5);
  vec2 idB = floor(uvB);
  vec2 fB = fract(uvB) - 0.5;
  vec2 rndB = hash22(idB + 17.3);
  float rB = length(fB - (rndB - 0.5) * 0.48);
  float orbB = smoothstep(0.24, 0.02, rB) * step(0.40, rndB.x);
  float gateB = pow(max(0.0, sin((rndB.x * 6.283) - viewDir.x * 5.6 + viewDir.y * 4.1)), 3.0);
  acc += mix(vec3(0.90, 0.98, 1.0), vec3(1.0, 0.90, 0.52), rndB.y) * orbB * (0.30 + 1.30 * gateB);

  // Tier 3: Crisp 4-point cross starburst glints pulsing along active light band
  vec2 uvC = (p + viewDir * 0.05 + 0.13) * vec2(18.0, 25.0);
  vec2 idC = floor(uvC);
  vec2 fC = fract(uvC) - 0.5;
  vec2 rndC = hash22(idC + 41.7);
  vec2 sc = fC - (rndC - 0.5) * 0.42;
  float crossStar = pow(max(0.0, 1.0 - abs(sc.x) * 14.0), 10.0) * pow(max(0.0, 1.0 - abs(sc.y) * 2.2), 4.0)
                  + pow(max(0.0, 1.0 - abs(sc.y) * 14.0), 10.0) * pow(max(0.0, 1.0 - abs(sc.x) * 2.2), 4.0);
  float gateC = pow(max(0.0, cos(rndC.x * 6.283 + viewDir.x * 7.2 - viewDir.y * 5.2)), 3.2);
  acc += mix(vec3(1.0), spectrum, 0.35) * crossStar * step(0.62, rndC.y) * (0.25 + 1.45 * gateC) * (0.45 + 0.85 * lightBand);

  // Tier 4: Dual iconic vintage holographic galaxy swirls
  vec2 swP1 = (p - vec2(0.30 + viewDir.x * 0.045, 0.68 + viewDir.y * 0.035)) * vec2(1.0, uAspect);
  float swR1 = length(swP1);
  float spiral1 = pow(max(0.0, sin(atan(swP1.y, swP1.x) * 2.0 - swR1 * 42.0 + viewDir.x * 4.5)), 5.0);
  float swMask1 = smoothstep(0.24, 0.05, swR1) * smoothstep(0.015, 0.045, swR1);
  float swGate1 = 0.42 + 0.58 * smoothstep(-0.35, 0.75, dot(normalize(viewDir + 0.01), vec2(0.7, -0.5)));
  acc += vec3(0.66, 0.94, 1.0) * spiral1 * swMask1 * swGate1 * 0.95;

  vec2 swP2 = (p - vec2(0.74 - viewDir.x * 0.04, 0.32 - viewDir.y * 0.03)) * vec2(1.0, uAspect);
  float swR2 = length(swP2);
  float spiral2 = pow(max(0.0, sin(atan(swP2.y, swP2.x) * 2.0 + swR2 * 40.0 - viewDir.x * 4.2)), 5.0);
  float swMask2 = smoothstep(0.20, 0.045, swR2) * smoothstep(0.012, 0.04, swR2);
  float swGate2 = 0.40 + 0.60 * smoothstep(-0.35, 0.75, dot(normalize(viewDir + 0.01), vec2(-0.65, 0.55)));
  acc += vec3(1.0, 0.86, 0.58) * spiral2 * swMask2 * swGate2 * 0.85;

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
  // Full-Art Glass Box (uDepth < 0): L0 Deep BG < L1 Mid BG < L3 Fore Base < L4 Hero < L2 Front Glass UI < L5 Front Accent
  float zBg     = (uDepth >= 0.0 ? -(0.062 + 0.026 * popOut) : -(0.065 + 0.052 * recess)) * motionDamp;
  float zMidBg  = (uDepth >= 0.0 ? -(0.028 + 0.012 * popOut) : -(0.036 + 0.030 * recess)) * motionDamp;
  float zUi     = (uDepth >= 0.0 ?   0.0                      :  (0.014 * min(recess, 1.8))) * motionDamp;
  float zFore   = (uDepth >= 0.0 ?  (0.032 * popOut)          : -(0.026 + 0.022 * recess)) * motionDamp;
  float zChar   = (uDepth >= 0.0 ?  (0.068 * popOut)          : -(0.014 + 0.018 * recess)) * motionDamp;
  float zAccent = (uDepth >= 0.0 ?  (0.034 * popOut)          :  (0.024 * min(recess, 1.8))) * motionDamp;

  // L0 Deep Background (recessed behind card plane; zoomed slightly to avoid border reveal on tilt)
  vec2 bgCardP = p - expBg;
  float bgCardMask = roundedCardMask(bgCardP, 0.046);
  vec2 bgBase = (bgCardP - 0.5) * mix(0.84, 1.0, uExplode) + 0.5;
  vec2 bgUv = projectPlane(bgBase, zBg, uView, 0.22);
  vec4 bgTex = texture2D(uBg, bgUv);
  bgTex.a *= bgCardMask * inBounds(bgUv);

  // L1 Optional Mid-Ground Foliage / Secondary Depth Plane
  vec2 midCardP = p - expMidBg;
  float midCardMask = roundedCardMask(midCardP, 0.046);
  vec2 midBase = (midCardP - 0.5) * mix(0.92, 1.0, uExplode) + 0.5;
  vec2 midUv = projectPlane(midBase, zMidBg, uView, 0.20);
  vec4 midTex = texture2D(uMidBg, midUv);
  midTex.a *= midCardMask * inBounds(midUv);

  // L2 Card Frame / Typography
  vec2 uiP = projectPlane(p - expUi, zUi, uView, 0.14);
  float uiCardMask = roundedCardMask(uiP, 0.046);
  vec4 uiTex = texture2D(uUi, uiP);
  uiTex.a *= uiCardMask * inBounds(uiP);

  // L3 Optional Foreground Pedestal / Rocky Cliff Base
  vec2 foreP = projectPlane(p - expFore, zFore, uView, 0.28);
  float foreClip = (uDepth > 0.0 || uExplode > 0.02) ? roundedCardMask(foreP, 0.046) : bgCardMask;
  vec4 foreTex = texture2D(uForeBase, foreP);
  foreTex.a *= foreClip * inBounds(foreP);

  // L4 Main Subject projected at true physical Z (entire body floats cohesively)
  vec2 chP = projectPlane(p - expChar, zChar, uView, uDepth >= 0.0 ? 0.38 : 0.22);
  float chClip = (uDepth > 0.0 || uExplode > 0.02) ? 1.0 : bgCardMask;
  vec4 chTex = texture2D(uChar, chP);
  chTex.a *= chClip * inBounds(chP);

  // L5 Optional Frontmost Metallic Accent / Raised Emblem (e.g. VS logo)
  vec2 accP = projectPlane(p - expAccent, zAccent, uView, 0.18);
  vec4 accTex = texture2D(uFrontAccent, accP);
  accTex.a *= inBounds(accP);

  vec2 stP = projectPlane(p - expStr, zChar * (1.0 - uExplode), uView, 0.32);
  float stSample = texture2D(uStruct, uExplode > 0.02 ? stP : chP).a * inBounds(uExplode > 0.02 ? stP : chP);
  float contourLine = stSample * (uExplode > 0.02 ? 1.0 : chTex.a);

  // Realistic soft cast shadow pinned on the cardstock surface (z = 0) behind the floating hero,
  // or on the recessed back wall in shadowbox mode — visibly separates from hero as you tilt!
  float shadowDist = (uDepth >= 0.0 ? popOut : recess);
  vec2 shadowUv = (uDepth >= 0.0)
    ? (uiP + vec2(-0.016, 0.022) * (0.45 + 0.45 * popOut))
    : (projectPlane(bgCardP, zBg * 0.85, uView, 0.20) + vec2(-0.012, 0.016) * (0.45 + 0.35 * recess));
  float shadowSpread = 0.004 + 0.0045 * clamp(shadowDist, 0.0, 2.5);
  float shadowSample = softCharShadow(shadowUv, shadowSpread);
  float castShadow = shadowSample * smoothstep(0.05, 0.9, shadowDist) * (1.0 - uExplode) * bgCardMask * (uDepth >= 0.0 ? 0.62 : 0.45);

  float lightPhase = p.x * 0.64 + p.y * 0.38 + uView.x * 1.65 + uView.y * 0.82;
  float lightBand = pow(max(0.0, 1.0 - abs(fract(lightPhase + 0.15) - 0.5) * 2.0), 3.0);
  vec3 spectrum = prismPalette(lightPhase * 1.85);
  float microGlitter = pow(hash21(floor(bgCardP * vec2(520.0, 728.0))), 26.0);

  vec3 bgCol = bgTex.rgb;
  float fin = floor(uFinish + 0.5);

  if (fin < 0.5) {
    // 0: Enhanced Cosmos Swirl (rich background-focused starlight, 4-point glints & dual swirls!)
    bgCol += cosmosHolo(bgCardP, uView, lightBand, spectrum) * 0.92 * uFoil;
    bgCol += mix(vec3(0.78, 0.95, 1.0), vec3(1.0, 0.92, 0.65), lightBand) * microGlitter * (0.45 + 0.95 * lightBand) * 0.72 * uFoil;
  } else if (fin < 1.5) {
    // 1: SAR Etched Relief
    float grooves = sarEtchedGrooves(bgCardP, uView);
    bgCol += mix(vec3(0.76, 0.90, 1.0), vec3(1.0, 0.94, 0.80), lightBand) * grooves * 0.32 * uFoil;
    bgCol += vec3(0.95, 0.97, 1.0) * microGlitter * 0.55 * uFoil;
  } else if (fin < 2.5) {
    // 2: Voronoi Crystal Prism
    vec3 cr = voronoiFacets(bgCardP, uView, vec2(8.5, 11.8), 4.5);
    vec3 shardCol = mix(vec3(0.45, 0.90, 1.0), vec3(0.86, 0.78, 1.0), cr.z);
    bgCol += shardCol * (cr.x * 0.95 + cr.y * 0.24) * uFoil;
    bgCol += vec3(0.92, 0.98, 1.0) * cr.x * cr.x * 0.55 * uFoil;
  } else if (fin < 3.5) {
    // 3: Cracked Ice (Sports Card High-Contrast Metallic Shattered Refractor!)
    vec3 iceA = voronoiFacets(bgCardP, uView, vec2(12.5, 17.5), 6.2);
    vec3 iceB = voronoiFacets(bgCardP + vec2(0.17, 0.29), -uView * 0.8, vec2(18.0, 25.0), 7.5);
    vec3 refrTint = mix(vec3(0.84, 0.93, 1.0), spectrum * 0.48 + vec3(0.58), 0.42);
    bgCol += refrTint * (iceA.x * 0.92 + iceB.x * 0.58 + iceA.y * 0.24) * uFoil;
    bgCol += vec3(1.0) * pow(max(iceA.x, iceB.x), 2.8) * 0.62 * uFoil;
  } else if (fin < 4.5) {
    // 4: Superfractor 1/1 (Gold Vinyl Concentric Spiral Refractor!)
    vec3 sf = superfractorGold(bgCardP, uView);
    bgCol = mix(bgCol, bgCol * 0.65 + sf * 0.62, 0.68 * uFoil);
    bgCol += vec3(1.0, 0.94, 0.68) * microGlitter * 0.45 * uFoil;
  } else if (fin < 5.5) {
    // 5: Manga Foil (Silver Comic Halftone Plate + Warm Gold Hero Accents)
    bgCol += mangaSilverFoil(bgCardP, uView, lightBand) * 0.62 * uFoil;
    bgCol += vec3(0.96, 0.98, 1.0) * microGlitter * lightBand * 0.35 * uFoil;
  } else if (fin < 6.5) {
    // 6: Liquid Gold SP
    float brushed = 0.5 + 0.5 * sin(bgCardP.y * 420.0);
    vec3 goldCol = mix(vec3(0.86, 0.62, 0.16), vec3(1.0, 0.95, 0.74), lightBand);
    bgCol += goldCol * (lightBand * 0.42 + brushed * lightBand * 0.18 + microGlitter * 0.45) * uFoil;
  } else if (fin < 7.5) {
    // 7: HDR Contour Glow + Starlight
    bgCol = mix(bgCol, bgCol * (0.68 + spectrum * 0.65) + spectrum * 0.06, lightBand * 0.48 * uFoil);
    vec2 sc = fract(bgCardP * vec2(22.0, 31.0)) - 0.5;
    float sSeed = hash21(floor(bgCardP * vec2(22.0, 31.0)));
    float crossStar = pow(max(0.0, 1.0 - abs(sc.x) * 16.0), 12.0) * pow(max(0.0, 1.0 - abs(sc.y) * 2.2), 5.0)
                    + pow(max(0.0, 1.0 - abs(sc.y) * 16.0), 12.0) * pow(max(0.0, 1.0 - abs(sc.x) * 2.2), 5.0);
    bgCol += spectrum * (crossStar * step(0.955, sSeed) * lightBand * 0.78 + microGlitter * lightBand * 0.16) * uFoil;
  } else if (fin < 8.5) {
    // 8: Studio Acrylic (pure clean reflections)
  } else if (fin < 9.5) {
    // 9: Artist Sketch Spot-UV (warm fine-art cotton paper grain + rich background starlight shimmer!)
    float paperGrain = (hash21(floor(bgCardP * vec2(320.0, 448.0))) - 0.5) * 0.06;
    bgCol += vec3(paperGrain);
    bgCol += cosmosHolo(bgCardP, uView, lightBand, spectrum) * 0.76 * uFoil;
    bgCol += vec3(1.0, 0.94, 0.76) * microGlitter * (0.35 + 0.85 * lightBand) * 0.65 * uFoil;
  } else if (fin < 10.5) {
    // 10: Kaboom Comic Starburst
    bgCol += kaboomStarburst(bgCardP, uView, spectrum) * 0.82 * uFoil;
    bgCol += vec3(1.0) * microGlitter * lightBand * 0.55 * uFoil;
  } else if (fin < 11.5) {
    // 11: Master Ball Reverse Holo
    bgCol += masterballHolo(bgCardP, uView, lightBand, spectrum) * 0.75 * uFoil;
  } else if (fin < 12.5) {
    // 12: Silver Prizm Refractor
    bgCol += silverPrizm(bgCardP, uView, lightBand, spectrum) * 0.72 * uFoil;
  } else if (fin < 13.5) {
    // 13: Mojo Wave Shimmer
    bgCol += mojoWaveFoil(bgCardP, uView, lightBand, spectrum) * 0.78 * uFoil;
  } else {
    // 14: Disco Prizm / Dragon Scales
    bgCol += discoScales(bgCardP, uView, spectrum) * 0.84 * uFoil;
  }

  vec3 col = vec3(0.0);
  float alpha = 0.0;

  vec3 uiCol = uiTex.rgb;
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
  } else if (fin > 13.5) {
    uiCol += discoScales(uiP, uView, spectrum) * 0.26 * uFoil;
  }

  vec3 chCol = chTex.rgb;
  if (fin > 0.5 && fin < 1.5) chCol += vec3(0.95, 0.98, 1.0) * sarEtchedGrooves(chP, uView) * 0.10 * uFoil;
  else if (fin > 2.5 && fin < 3.5) chCol += vec3(0.88, 0.96, 1.0) * lightBand * 0.08 * uFoil;
  else if (fin > 3.5 && fin < 4.5) chCol += vec3(1.0, 0.88, 0.45) * lightBand * 0.16 * uFoil;
  else if (fin > 4.5 && fin < 6.5) chCol += vec3(1.0, 0.90, 0.58) * lightBand * 0.12 * uFoil;
  else if (fin > 8.5 && fin < 9.5) {
    // Artist Sketch Spot-UV: crisp glossy varnish catchlight specifically on dark hand-inked pen strokes!
    float chLum = dot(chTex.rgb, vec3(0.299, 0.587, 0.114));
    float darkInk = smoothstep(0.36, 0.10, chLum);
    chCol += vec3(0.96, 0.94, 0.88) * darkInk * lightBand * 0.34 * uFoil;
  } else if (fin > 11.5 && fin < 12.5) {
    chCol += vec3(0.92, 0.96, 1.0) * lightBand * 0.10 * uFoil;
  }

  vec3 midCol = midTex.rgb;
  if (fin < 0.5 || (fin > 8.5 && fin < 9.5)) {
    // Gentle secondary starlight shimmer peeking across mid-ground foliage
    midCol += cosmosHolo(midCardP + vec2(0.08, -0.05), uView * 0.85, lightBand, spectrum) * 0.28 * uFoil;
  } else if (fin < 1.5) {
    midCol += mix(vec3(0.76, 0.90, 1.0), vec3(1.0, 0.94, 0.80), lightBand) * sarEtchedGrooves(midCardP, uView) * 0.18 * uFoil;
  } else if (fin > 9.5 && fin < 10.5) {
    midCol += kaboomStarburst(midCardP, uView, spectrum) * 0.24 * uFoil;
  }

  vec3 foreCol = foreTex.rgb;
  // Subtle metallic gold specular sweep specifically on golden artist ink strokes in foreground layer
  float goldInk = smoothstep(0.16, 0.36, min(foreTex.r, foreTex.g * 1.04) - foreTex.b * 1.25) * step(0.45, foreTex.r);
  float goldInkSweep = pow(max(0.0, 1.0 - abs(fract(foreP.x * 1.1 - foreP.y * 0.7 + uView.x * 1.9 + uView.y * 0.9) - 0.5) * 2.0), 3.0);
  foreCol += mix(vec3(1.0, 0.85, 0.30), vec3(1.0, 0.98, 0.82), goldInkSweep) * goldInk * (0.20 + 0.85 * goldInkSweep) * uFoil;
  if (fin < 0.5) foreCol += vec3(0.95, 0.92, 0.80) * lightBand * 0.05 * uFoil;

  // Crisp metallic foil sheen for isolated floating front emblems (e.g. electric-blue VS badge)
  vec3 accCol = accTex.rgb;
  float accSweep = pow(max(0.0, 1.0 - abs(fract(accP.x * 1.3 - accP.y * 0.8 + uView.x * 2.1 + uView.y * 1.0) - 0.5) * 2.0), 3.2);
  accCol += mix(vec3(0.72, 0.92, 1.0), vec3(1.0, 1.0, 1.0), accSweep) * (0.14 + 0.65 * accSweep) * uFoil;

  if (uDepth >= 0.0) {
    col = bgCol * bgTex.a;
    alpha = bgTex.a;
    col = mix(col, midCol, midTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * midTex.a, 0.0, 1.0);
    col = mix(col, uiCol, uiTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * uiTex.a, 0.0, 1.0);
    col = mix(col, foreCol, foreTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * foreTex.a, 0.0, 1.0);
    col *= (1.0 - castShadow);
    col = mix(col, chCol, chTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * chTex.a, 0.0, 1.0);
    col = mix(col, accCol, accTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * accTex.a, 0.0, 1.0);
  } else {
    col = bgCol * bgTex.a;
    alpha = bgTex.a;
    col = mix(col, midCol, midTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * midTex.a, 0.0, 1.0);
    col = mix(col, foreCol, foreTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * foreTex.a, 0.0, 1.0);
    col *= (1.0 - castShadow);
    col = mix(col, chCol, chTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * chTex.a, 0.0, 1.0);
    col = mix(col, uiCol, uiTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * uiTex.a, 0.0, 1.0);
    col = mix(col, accCol, accTex.a);
    alpha = clamp(alpha + (1.0 - alpha) * accTex.a, 0.0, 1.0);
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
  else emitTint = mix(vec3(0.85, 0.96, 1.0), spectrum, 0.4);                           // Disco Scales

  float uiOcclude = (uDepth < 0.0) ? (1.0 - uiTex.a) : 1.0;
  vec3 emission = emitTint * contourLine * (0.22 + 0.95 * env) * uFoil * uGlow * 14.0 * uiOcclude;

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
  { id: 'cosmos',       index: 0,  zh: '星云闪',     en: 'Cosmos Swirl' },
  { id: 'sketch_uv',    index: 9,  zh: '手绘局光',   en: 'Sketch Spot-UV' },
  { id: 'starburst',    index: 10, zh: '爆裂星芒',   en: 'Kaboom Burst' },
  { id: 'sar',          index: 1,  zh: 'SAR压纹',    en: 'SAR Etched' },
  { id: 'masterball',   index: 11, zh: '大师球纹',   en: 'Master Ball' },
  { id: 'crystal',      index: 2,  zh: '水晶碎钻',   en: 'Crystal Prism' },
  { id: 'cracked_ice',  index: 3,  zh: '碎冰折',     en: 'Cracked Ice' },
  { id: 'prizm_silver', index: 12, zh: '银折Prizm',  en: 'Silver Prizm' },
  { id: 'superfractor', index: 4,  zh: '螺旋金折',   en: 'Superfractor' },
  { id: 'wave_shimmer', index: 13, zh: '水波浪闪',   en: 'Mojo Wave' },
  { id: 'dragon_scale', index: 14, zh: '龙鳞碎闪',   en: 'Disco Scales' },
  { id: 'manga',        index: 5,  zh: '漫画银金',   en: 'Manga Foil' },
  { id: 'gold',         index: 6,  zh: '鎏金浮雕',   en: 'Liquid Gold' },
  { id: 'contour',      index: 7,  zh: '轮廓流光',   en: 'HDR Contour' },
  { id: 'studio',       index: 8,  zh: '棚拍实卡',   en: 'Studio Acrylic' },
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

  // High-DPI WebGL backing buffer so 1.48x overscan cards stay 2K razor-sharp on desktop & 9:16 video
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = Math.round(Math.min(1840, Math.max(1480, window.innerWidth * dpr * 1.45)));
  const ch = Math.round(cw * 1.4);
  canvas.width = cw;
  canvas.height = ch;

  const fboEmit = makeFbo(Math.round(cw * 0.5), Math.round(ch * 0.5));
  const fboTmpA = makeFbo(Math.round(cw * 0.5), Math.round(ch * 0.5));
  const fboNear = makeFbo(Math.round(cw * 0.5), Math.round(ch * 0.5));
  const fboTmpB = makeFbo(Math.round(cw * 0.25), Math.round(ch * 0.25));
  const fboWide = makeFbo(Math.round(cw * 0.25), Math.round(ch * 0.25));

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
  };

  bindQuad(sceneProg);
  ['uBg', 'uChar', 'uUi', 'uStruct', 'uBloomNear', 'uBloomWide', 'uMidBg', 'uForeBase', 'uFrontAccent'].forEach((name, idx) => {
    gl.uniform1i(gl.getUniformLocation(sceneProg, name), idx);
  });
  gl.uniform1f(u.aspect, 1.4);
  gl.uniform1f(u.px, 1.0 / cw);

  // 1x1 transparent fallback texture for cards that don't specify optional L1/L3/L5 extra depth layers
  const emptyTex = createTex(gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

  bindQuad(blurProg);
  gl.uniform1i(gl.getUniformLocation(blurProg, 'uSource'), 0);
  const uStep = gl.getUniformLocation(blurProg, 'uTexelStep');

  let layerTex = [null, null, null, null];
  let extraTex = [null, null, null]; // [midBg, foreBase, frontAccent]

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

  async function setLayers({ bg, character, ui, structure, midBg, foreBase, frontAccent }) {
    const [bgImg, chImg, uiImg, midImg, foreImg, accImg] = await Promise.all([
      loadImage(bg),
      loadImage(character),
      loadImage(ui),
      midBg ? loadImage(midBg) : Promise.resolve(null),
      foreBase ? loadImage(foreBase) : Promise.resolve(null),
      frontAccent ? loadImage(frontAccent) : Promise.resolve(null),
    ]);
    const stSrc = structure ? await loadImage(structure) : deriveStructureCanvas(chImg);
    layerTex.forEach((t) => { if (t) gl.deleteTexture(t); });
    extraTex.forEach((t) => { if (t) gl.deleteTexture(t); });
    layerTex = [uploadTex(bgImg), uploadTex(chImg), uploadTex(uiImg), uploadTex(stSrc)];
    extraTex = [
      midImg ? uploadTex(midImg) : null,
      foreImg ? uploadTex(foreImg) : null,
      accImg ? uploadTex(accImg) : null,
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

  function render({ rx = 0, ry = 0, depth = 1.35, glow = 0.75, foil = 1.0, finishIndex = 0, explode = 0 }) {
    if (!layerTex[0]) return;
    const vx = Math.sin((ry * Math.PI) / 180) * 0.95;
    const vy = Math.sin((rx * Math.PI) / 180) * 0.95;

    bindQuad(sceneProg);
    layerTex.forEach((t, i) => bindUnit(t, i));
    bindUnit(fboNear.tex, 4);
    bindUnit(fboWide.tex, 5);
    bindUnit(extraTex[0] || emptyTex, 6);
    bindUnit(extraTex[1] || emptyTex, 7);
    bindUnit(extraTex[2] || emptyTex, 8);
    gl.uniform2f(u.view, vx, vy);
    gl.uniform1f(u.depth, depth);
    gl.uniform1f(u.glow, glow);
    gl.uniform1f(u.foil, foil);
    gl.uniform1f(u.finish, finishIndex);
    gl.uniform1f(u.explode, explode);
    gl.uniform1f(u.glowPass, 1.0);

    gl.bindFramebuffer(gl.FRAMEBUFFER, fboEmit.fbo);
    gl.viewport(0, 0, fboEmit.w, fboEmit.h);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    blurStep(fboEmit, fboTmpA, 1.35, 0.0);
    blurStep(fboTmpA, fboNear, 0.0, 1.35);
    blurStep(fboNear, fboTmpB, 4.2, 0.0);
    blurStep(fboTmpB, fboWide, 0.0, 2.6);

    bindQuad(sceneProg);
    layerTex.forEach((t, i) => bindUnit(t, i));
    bindUnit(fboNear.tex, 4);
    bindUnit(fboWide.tex, 5);
    bindUnit(extraTex[0] || emptyTex, 6);
    bindUnit(extraTex[1] || emptyTex, 7);
    bindUnit(extraTex[2] || emptyTex, 8);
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
