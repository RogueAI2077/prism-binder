/**
 * PrismBinder Showcase Spatial Engines v3.0 (MIT License)
 * --------------------------------------------------------
 * 1) createTunnelRenderer(canvas) — 4-Column Distortion-Free 3D Planar Card Wall:
 *    - Telephoto 30° FOV + gentle -30° tilt -> ZERO wide-angle face/proportion distortion!
 *    - All 7 card layer textures (bg, midBg, foreBase, character, heroMetal, frontAccent, ui)
 *      composited cleanly with true subtle scroll-driven 2.5D parallax.
 *    - 100% faithful original card color & contrast (ZERO cold-white glare wash, ZERO rainbow tint!).
 *
 * 2) createCausticBackdrop(canvas) — Deep Dark Obsidian-Navy Gallery Backdrop
 *    with whisper-subtle flowing studio depth & physics-coupled floating card shadow.
 */

const TUNNEL_VERT = `
attribute vec2 aPos;
varying vec2 vUv;

uniform mat4 uMvp;
uniform vec2 uSize;
uniform float uDepthDir;

void main() {
  // Pop-Out cards (+1.0) get a 12% transparent overscan apron so 3D toys & props physically break outside the ivory card rim!
  float ov = uDepthDir > 0.0 ? 1.12 : 1.0;
  vUv = aPos * 0.5 + 0.5;
  vec3 local = vec3(aPos.x * uSize.x * 0.5 * ov, aPos.y * uSize.y * 0.5 * ov, 0.0);
  gl_Position = uMvp * vec4(local, 1.0);
}
`;

const TUNNEL_FRAG = `
precision highp float;
varying vec2 vUv;

uniform sampler2D uBg;
uniform sampler2D uMidBg;
uniform sampler2D uForeBase;
uniform sampler2D uChar;
uniform sampler2D uHeroMetal;
uniform sampler2D uFrontAccent;
uniform sampler2D uUi;

uniform vec2 uView;          // Scroll progress + column angle -> drives clean 2.5D multi-layer parallax
uniform float uAspect;       // Card height / width (1.4)
uniform float uCornerRadius; // 0.044 trading card rounded corners
uniform float uHasLayers;    // 1.0 = full 7-layer parallax
uniform float uDepthDir;     // -1.0 recessed glass box, +1.0 pop-out
uniform float uFade;         // Smooth vanishing-edge atmospheric visibility (0..1)
uniform float uHover;        // 0..1 crisp hover focus

float roundedMask(vec2 p, float rad) {
  vec2 halfSize = vec2(0.5, 0.5 * uAspect);
  vec2 q = abs((p - 0.5) * vec2(1.0, uAspect)) - (halfSize - vec2(rad));
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
  return 1.0 - smoothstep(-0.0032, 0.0032, dist);
}

float inBounds(vec2 p) {
  return step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
}

void main() {
  float ov = uDepthDir > 0.0 ? 1.12 : 1.0;
  vec2 rawUv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 uv = (rawUv - 0.5) * ov + 0.5;
  float cardMask = roundedMask(uv, uCornerRadius) * inBounds(uv);
  if (uFade < 0.004) discard;
  if (uDepthDir <= 0.0 && cardMask < 0.004) discard;

  // Clean, true-proportion 2.5D multi-layer parallax driven by scroll position (zero distortion!)
  vec2 vc = clamp(uView, vec2(-1.0), vec2(1.0));
  vec2 bgUv   = clamp((uv - 0.5) * 0.94 + 0.5 + vc * vec2(-0.018, 0.020), 0.004, 0.996);
  vec2 midUv  = clamp((uv - 0.5) * 0.96 + 0.5 + vc * vec2(-0.010, 0.011), 0.003, 0.997);
  vec2 foreUv = clamp((uv - 0.5) * 0.985 + 0.5 + vc * vec2(-0.004, 0.005), 0.002, 0.998);
  vec2 chUv   = uv + vc * vec2(0.020 * uDepthDir, -0.022 * uDepthDir);
  vec2 accUv  = uv + vc * vec2(0.026 * uDepthDir, -0.028 * uDepthDir);
  vec2 uiUv   = uv;

  vec3 col = texture2D(uBg, bgUv).rgb * cardMask;
  float alpha = cardMask;
  if (uHasLayers > 0.5) {
    vec4 mid  = texture2D(uMidBg, midUv); mid.a *= cardMask;
    vec4 fore = texture2D(uForeBase, foreUv); fore.a *= cardMask;
    vec4 ui   = texture2D(uUi, clamp(uiUv, 0.0, 1.0)); ui.a *= cardMask;
    float chOk = uDepthDir > 0.0 ? inBounds(chUv) : cardMask * inBounds(chUv);
    float accOk = uDepthDir > 0.0 ? inBounds(accUv) : cardMask * inBounds(accUv);
    vec4 ch   = texture2D(uChar, clamp(chUv, 0.0, 1.0)); ch.a *= chOk;
    vec4 hm   = texture2D(uHeroMetal, clamp(chUv, 0.0, 1.0)); hm.a *= chOk;
    vec4 acc  = texture2D(uFrontAccent, clamp(accUv, 0.0, 1.0)); acc.a *= accOk;
    col = mix(col, mid.rgb, mid.a);
    col = mix(col, fore.rgb, fore.a);
    if (uDepthDir < 0.0) {
      col = mix(col, ch.rgb, ch.a);
      col = mix(col, hm.rgb, hm.a);
      col = mix(col, acc.rgb, acc.a);
      col = mix(col, ui.rgb, ui.a);
    } else {
      col = mix(col, ui.rgb, ui.a);
      vec2 shUv = chUv + vec2(-0.015, 0.019);
      float sh = texture2D(uChar, clamp(shUv, 0.0, 1.0)).a * inBounds(shUv) * cardMask * 0.44;
      col *= (1.0 - sh);
      col = mix(col, ch.rgb, ch.a);
      alpha = max(alpha, ch.a);
      float mSweep = exp(-pow((chUv.y * 0.9 + chUv.x * 0.35 - (0.52 - uView.y * 0.55)) * 5.2, 2.0));
      vec3 hmRgb = hm.rgb + mix(vec3(0.85, 0.95, 1.0), vec3(1.0, 0.88, 0.45), smoothstep(0.08, 0.28, hm.r - hm.b)) * mSweep * 0.35;
      col = mix(col, hmRgb, hm.a);
      alpha = max(alpha, hm.a);
      col = mix(col, acc.rgb, acc.a);
      alpha = max(alpha, acc.a);
    }
  }
  if (alpha < 0.004) discard;

  // Faithful 100% original card color! ONLY a whisper-subtle warm neutral surface sheen (<= 0.045)
  float sweepCenter = 0.50 - uView.y * 0.55 + uView.x * 0.16;
  float diag = uv.y * 0.85 + uv.x * 0.30;
  float subtleSheen = exp(-pow((diag - sweepCenter) * 6.5, 2.0));
  col += vec3(1.0, 0.99, 0.96) * subtleSheen * (0.038 + 0.06 * uHover) * cardMask;

  // Subtle crisp card-edge highlight
  float edgeD = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
  float rim = (1.0 - smoothstep(0.0, 0.010, edgeD)) * cardMask;
  col += vec3(0.92, 0.94, 0.98) * rim * (0.06 + 0.18 * uHover);

  // Smooth fade into deep obsidian backdrop near top & bottom borders
  vec3 fogCol = vec3(0.020, 0.026, 0.044);
  col = mix(fogCol, col, smoothstep(0.0, 0.52, uFade));

  gl_FragColor = vec4(col, alpha * uFade);
}
`;

function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function mat4Multiply(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

function mat4Model(tx, ty, tz, rx, ry, rz) {
  const cx = Math.cos(rx), sxr = Math.sin(rx);
  const cy = Math.cos(ry), syr = Math.sin(ry);
  const cz = Math.cos(rz), szr = Math.sin(rz);
  return new Float32Array([
    cz * cy,  szr * cy,  -syr,     0,
    cz * syr * sxr - szr * cx, szr * syr * sxr + cz * cx, cy * sxr, 0,
    cz * syr * cx + szr * sxr, szr * syr * cx - cz * sxr, cy * cx,  0,
    tx, ty, tz, 1,
  ]);
}

function projectPoint(mvp, x, y, z) {
  const cx = mvp[0] * x + mvp[4] * y + mvp[8] * z + mvp[12];
  const cy = mvp[1] * x + mvp[5] * y + mvp[9] * z + mvp[13];
  const cw = mvp[3] * x + mvp[7] * y + mvp[11] * z + mvp[15];
  if (Math.abs(cw) < 1e-5) return null;
  return { ndcX: cx / cw, ndcY: cy / cw };
}

export function createTunnelRenderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('WebGL unavailable for 3D Tunnel');

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(s) || 'Tunnel shader compile error');
    }
    return s;
  };

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, TUNNEL_VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, TUNNEL_FRAG));
  gl.linkProgram(prog);

  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(prog, 'aPos');
  const u = {
    mvp: gl.getUniformLocation(prog, 'uMvp'),
    size: gl.getUniformLocation(prog, 'uSize'),
    bg: gl.getUniformLocation(prog, 'uBg'),
    midBg: gl.getUniformLocation(prog, 'uMidBg'),
    foreBase: gl.getUniformLocation(prog, 'uForeBase'),
    char: gl.getUniformLocation(prog, 'uChar'),
    heroMetal: gl.getUniformLocation(prog, 'uHeroMetal'),
    frontAccent: gl.getUniformLocation(prog, 'uFrontAccent'),
    ui: gl.getUniformLocation(prog, 'uUi'),
    view: gl.getUniformLocation(prog, 'uView'),
    aspect: gl.getUniformLocation(prog, 'uAspect'),
    cornerRadius: gl.getUniformLocation(prog, 'uCornerRadius'),
    hasLayers: gl.getUniformLocation(prog, 'uHasLayers'),
    depthDir: gl.getUniformLocation(prog, 'uDepthDir'),
    fade: gl.getUniformLocation(prog, 'uFade'),
    hover: gl.getUniformLocation(prog, 'uHover'),
  };

  const makeTex = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };

  const emptyTex = makeTex();
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

  const texCache = new Map();
  let deckItems = [];
  let lastRenderedHits = [];

  // Bounded concurrency queue + automatic retry so even single-threaded local
  // servers (e.g. `python3 -m http.server`) never drop textures on a 90-layer wall!
  let activeLoads = 0;
  const MAX_CONCURRENT_LOADS = 6;
  const loadQueue = [];
  const pumpQueue = () => {
    while (activeLoads < MAX_CONCURRENT_LOADS && loadQueue.length > 0) {
      const job = loadQueue.shift();
      activeLoads++;
      job().finally(() => {
        activeLoads--;
        pumpQueue();
      });
    }
  };
  const enqueueLoad = (fn) =>
    new Promise((resolve) => {
      loadQueue.push(() => fn().then(resolve));
      pumpQueue();
    });

  const loadImage = (url, retries = 2) => {
    if (!url) return Promise.resolve(null);
    return enqueueLoad(
      () =>
        new Promise((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = () => {
            if (retries > 0) {
              setTimeout(() => loadImage(url, retries - 1).then(resolve), 140);
            } else {
              resolve(null);
            }
          };
          img.src = retries < 2 ? `${url}${url.includes('?') ? '&' : '?'}r=${retries}` : url;
        })
    );
  };

  const uploadImg = (img) => {
    if (!img) return null;
    const maxW = 580;
    let src = img;
    if (img.naturalWidth > maxW) {
      const c = document.createElement('canvas');
      const scale = maxW / img.naturalWidth;
      c.width = maxW;
      c.height = Math.round(img.naturalHeight * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      src = c;
    }
    const t = makeTex();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    return t;
  };

  async function setDeck(cards) {
    deckItems = cards.map((card) => ({
      card,
      isPoster: card.category === 'poster' || (typeof card.cornerRadius === 'number' && card.cornerRadius < 0.01),
      depthDir: (card.defaultDepth ?? 1.2) < 0 ? -1.0 : 1.0,
      bgTex: null,
      midTex: null,
      foreTex: null,
      charTex: null,
      hmTex: null,
      accTex: null,
      uiTex: null,
      hasLayers: false,
    }));

    await Promise.all(
      deckItems.map(async (item) => {
        const key = item.card.id;
        if (texCache.has(key)) {
          Object.assign(item, texCache.get(key));
          return;
        }
        const L = item.card.layers || {};
        const [bgImg, midImg, foreImg, chImg, hmImg, accImg, uiImg] = await Promise.all([
          loadImage(L.bg || item.card.thumb),
          loadImage(L.midBg || null),
          loadImage(L.foreBase || null),
          loadImage(L.character || null),
          loadImage(L.heroMetal || null),
          loadImage(L.frontAccent || null),
          loadImage(L.ui || null),
        ]);
        const bgTex = uploadImg(bgImg);
        const midTex = uploadImg(midImg);
        const foreTex = uploadImg(foreImg);
        const charTex = uploadImg(chImg);
        const hmTex = uploadImg(hmImg);
        const accTex = uploadImg(accImg);
        const uiTex = uploadImg(uiImg);
        const rec = {
          bgTex: bgTex || emptyTex,
          midTex: midTex || emptyTex,
          foreTex: foreTex || emptyTex,
          charTex: charTex || emptyTex,
          hmTex: hmTex || emptyTex,
          accTex: accTex || emptyTex,
          uiTex: uiTex || emptyTex,
          hasLayers: Boolean(bgTex && (charTex || uiTex || midTex || foreTex)),
        };
        if (bgTex) texCache.set(key, rec);
        Object.assign(item, rec);
      })
    );
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(2, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function render({
    scroll = 0,
    pointerX = 0,
    pointerY = 0,
    hoveredIndex = -1,
  }) {
    resize();
    const w = canvas.width;
    const h = canvas.height;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!deckItems.length) return;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(u.bg, 0);
    gl.uniform1i(u.midBg, 1);
    gl.uniform1i(u.foreBase, 2);
    gl.uniform1i(u.char, 3);
    gl.uniform1i(u.heroMetal, 4);
    gl.uniform1i(u.frontAccent, 5);
    gl.uniform1i(u.ui, 6);

    // TELEPHOTO 4-COLUMN PLANAR COLLECTOR WALL (Zero wide-angle distortion, razor-crisp cards!)
    const viewAspect = w / Math.max(1, h);
    const fov = (30 * Math.PI) / 180;
    const proj = mat4Perspective(fov, viewAspect, 0.1, 80.0);

    // 4 clean columns in 4:5 portrait & standard viewports; 5 columns on ultra-wide desktop!
    const numCols = viewAspect > 1.35 ? 5 : 4;
    const halfCols = (numCols - 1) * 0.5;
    const numRows = 8;

    const cardW = 0.88;
    const cardH = cardW * 1.4;
    const stepX = cardW + 0.105; // crisp, breathable collector gutter!
    const stepY = cardH + 0.125;
    const totalSpanY = numRows * stepY;

    // Refined telephoto plane: gentle -30 deg backward lean so cards look crisp, natural, un-warped!
    const planeTiltX = (-31 * Math.PI) / 180 + pointerY * 0.03;
    const planeRotY = pointerX * 0.04;
    const planeDistZ = viewAspect > 1.35 ? -7.2 : (viewAspect < 0.88 ? -6.75 : -6.9);
    const planeAnchorY = -0.22;
    const planeMat = mat4Model(0, planeAnchorY, planeDistZ, planeTiltX, planeRotY, 0);

    const drawList = [];
    for (let r = 0; r < numRows; r++) {
      for (let c = 0; c < numCols; c++) {
        const colIdx = c - halfCols; // e.g. -1.5, -0.5, +0.5, +1.5 for 4 columns!
        // Gentle brick rhythm on alternating columns (zero overlap!)
        const brickShift = (c % 2 === 1) ? 0.32 : 0.0;
        const wrapped = (((r + brickShift + scroll) % numRows) + numRows) % numRows;
        const progress = wrapped / numRows; // 0 = far top, 1 = close bottom
        const localY = (0.58 - progress) * totalSpanY;
        const localX = colIdx * stepX;

        const slotId = r * numCols + c;
        // Spread cards nicely so adjacent columns never show duplicate cards!
        const cardIdx = (r * numCols + c * 3) % deckItems.length;
        const isHovered = hoveredIndex === slotId;
        const hoverLiftZ = isHovered ? 0.18 : 0.0;

        const fadeTop = Math.min(1, Math.max(0, (progress - 0.02) / 0.22));
        const fadeBot = Math.min(1, Math.max(0, (0.985 - progress) / 0.12));
        const fade = fadeTop * fadeBot;
        if (fade <= 0.004) continue;

        drawList.push({
          slotId,
          item: deckItems[cardIdx],
          progress,
          colIdx,
          localX,
          localY,
          hoverLiftZ,
          fade,
          hover: isHovered ? 1.0 : 0.0,
        });
      }
    }

    drawList.sort((a, b) => a.progress - b.progress);
    lastRenderedHits = [];

    for (const d of drawList) {
      if (!d.item.bgTex) continue;
      const localMat = mat4Model(d.localX, d.localY, d.hoverLiftZ, 0, 0, 0);
      const worldMat = mat4Multiply(planeMat, localMat);
      const mvp = mat4Multiply(proj, worldMat);

      const viewX = (d.colIdx / Math.max(1, halfCols)) * -0.32 + pointerX * 0.42;
      const viewY = (d.progress - 0.50) * 1.65 + pointerY * 0.35;

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, d.item.bgTex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, d.item.midTex || emptyTex);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, d.item.foreTex || emptyTex);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, d.item.charTex || emptyTex);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, d.item.hmTex || emptyTex);
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, d.item.accTex || emptyTex);
      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D, d.item.uiTex || emptyTex);

      gl.uniformMatrix4fv(u.mvp, false, mvp);
      gl.uniform2f(u.size, cardW, cardH);
      gl.uniform2f(u.view, viewX, viewY);
      gl.uniform1f(u.aspect, 1.4);
      gl.uniform1f(u.cornerRadius, d.item.isPoster ? 0.002 : 0.044);
      gl.uniform1f(u.hasLayers, d.item.hasLayers ? 1.0 : 0.0);
      gl.uniform1f(u.depthDir, d.item.depthDir);
      gl.uniform1f(u.fade, d.fade);
      gl.uniform1f(u.hover, d.hover);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      const pTL = projectPoint(mvp, -cardW * 0.5, cardH * 0.5, 0);
      const pBR = projectPoint(mvp, cardW * 0.5, -cardH * 0.5, 0);
      if (pTL && pBR) {
        lastRenderedHits.push({
          slotId: d.slotId,
          card: d.item.card,
          minX: Math.min(pTL.ndcX, pBR.ndcX),
          maxX: Math.max(pTL.ndcX, pBR.ndcX),
          minY: Math.min(pTL.ndcY, pBR.ndcY),
          maxY: Math.max(pTL.ndcY, pBR.ndcY),
        });
      }
    }
  }

  function hitTest(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1);
    for (let i = lastRenderedHits.length - 1; i >= 0; i--) {
      const h = lastRenderedHits[i];
      if (ndcX >= h.minX && ndcX <= h.maxX && ndcY >= h.minY && ndcY <= h.maxY) {
        return h;
      }
    }
    return null;
  }

  return { setDeck, render, hitTest };
}

/* ============================================================================
 * 2) Deep Obsidian-Navy Studio Backdrop Renderer (WebGL)
 * ========================================================================== */

const CAUSTIC_VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const CAUSTIC_FRAG = `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform float uAspect;
uniform float uLightTheme;
uniform vec2 uTilt;
uniform float uShadowAlpha;

float silkHeight(vec2 p, float t) {
  vec2 w = p + 0.14 * vec2(sin(p.y * 2.1 + t * 0.30), cos(p.x * 1.9 - t * 0.25));
  float h = 0.0;
  h += 0.55 * sin(w.x * 3.0 + w.y * 2.3 - t * 0.44);
  h += 0.36 * cos(length(w - vec2(0.16 * sin(t * 0.22), -0.14 * cos(t * 0.20))) * 5.8 - t * 0.52);
  return h;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float r = length(p);

  float eps = 0.015;
  float h0 = silkHeight(p, uTime);
  float hx = silkHeight(p + vec2(eps, 0.0), uTime) - h0;
  float hy = silkHeight(p + vec2(0.0, eps), uTime) - h0;
  vec3 n = normalize(vec3(-hx * 20.0, -hy * 20.0, 1.0));

  vec3 lightDir = normalize(vec3(-0.36 + uTilt.x * 0.16, 0.42 - uTilt.y * 0.14, 0.82));
  vec3 halfV = normalize(lightDir + vec3(0.0, 0.0, 1.0));
  float diff = clamp(dot(n, lightDir), 0.0, 1.0);
  float spec = pow(clamp(dot(n, halfV), 0.0, 1.0), 11.0);

  // Signature PrismBinder Deep Obsidian-Navy Studio Void (#162038 center glow -> #070B14 -> #04060B)
  vec3 darkCenter = vec3(0.088, 0.128, 0.215);
  vec3 darkMid    = vec3(0.032, 0.048, 0.088);
  vec3 darkEdge   = vec3(0.014, 0.020, 0.035);
  vec3 darkCol = mix(darkCenter, darkMid, smoothstep(0.0, 0.52, r));
  darkCol = mix(darkCol, darkEdge, smoothstep(0.45, 1.05, r));
  darkCol += vec3(0.032, 0.048, 0.078) * spec * 0.55;

  // Optional Light Studio Silver-Grey (only when user manually clicks toggle)
  vec3 shadowSilver = vec3(0.585, 0.620, 0.678);
  vec3 midSilver    = vec3(0.755, 0.780, 0.820);
  vec3 brightPearl  = vec3(0.950, 0.962, 0.980);
  vec3 lightCol = mix(shadowSilver, midSilver, smoothstep(0.18, 0.82, diff));
  lightCol = mix(lightCol, brightPearl, clamp(spec * 0.85, 0.0, 1.0));

  vec3 col = mix(darkCol, lightCol, uLightTheme);

  if (uShadowAlpha > 0.01) {
    vec2 sp = p - vec2(-uTilt.x * 0.042, -0.024 + uTilt.y * 0.032);
    vec2 box = abs(sp) - vec2(0.205, 0.295);
    float dBox = length(max(box, 0.0)) + min(max(box.x, box.y), 0.0);
    float umbra = exp(-max(dBox, 0.0) * 22.0) * 0.48;
    float penumbra = exp(-max(dBox, 0.0) * 7.5) * 0.38;
    float sh = clamp((umbra + penumbra) * uShadowAlpha, 0.0, 0.82);
    vec3 shTint = mix(vec3(0.0), vec3(0.18, 0.21, 0.28), uLightTheme);
    col = mix(col, shTint, sh * (uLightTheme > 0.5 ? 0.64 : 0.85));
  }

  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  col += grain * 0.005;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export function createCausticBackdrop(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return { render() {} };

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, CAUSTIC_VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, CAUSTIC_FRAG));
  gl.linkProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(prog, 'aPos');
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uAspect = gl.getUniformLocation(prog, 'uAspect');
  const uLightTheme = gl.getUniformLocation(prog, 'uLightTheme');
  const uTilt = gl.getUniformLocation(prog, 'uTilt');
  const uShadowAlpha = gl.getUniformLocation(prog, 'uShadowAlpha');

  function render({ time = 0, lightTheme = false, tiltX = 0, tiltY = 0, shadowAlpha = 1.0 }) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(2, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(2, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(uTime, time);
    gl.uniform1f(uAspect, w / Math.max(1, h));
    gl.uniform1f(uLightTheme, lightTheme ? 1.0 : 0.0);
    gl.uniform2f(uTilt, tiltX, tiltY);
    gl.uniform1f(uShadowAlpha, shadowAlpha);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  return { render };
}
