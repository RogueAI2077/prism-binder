/**
 * PrismBinder Multi-Aspect 60fps C²-Smooth Showcase Recorder (MIT License)
 * ------------------------------------------------------------------------
 * Exports collector-grade 60fps MP4 / WebM reels in 4 standard platform ratios:
 * - 1080x1920 (9:16 Douyin / WeChat Channels / Reels / Shorts)
 * - 1080x1440 (3:4 Xiaohongshu / Editorial Portrait)
 * - 1080x1080 (1:1 Square / WeChat Moments / Feeds)
 * - 1920x1080 (16:9 YouTube / Bilibili / X Landscape Demo)
 * Uses a unified C²-continuous Natural Cubic Spline + optional 180° back flip.
 */

export const VIDEO_PRESETS = [
  { id: '9:16', width: 1080, height: 1920, zh: '9:16 竖屏 · 1080×1920', en: '9:16 Vertical · 1080×1920' },
  { id: '3:4',  width: 1080, height: 1440, zh: '3:4 小红书 · 1080×1440', en: '3:4 Portrait · 1080×1440' },
  { id: '1:1',  width: 1080, height: 1080, zh: '1:1 方屏 · 1080×1080',   en: '1:1 Square · 1080×1080' },
  { id: '16:9', width: 1920, height: 1080, zh: '16:9 横屏 · 1920×1080',  en: '16:9 Landscape · 1920×1080' },
];

function smootherstep(x) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function fitNaturalCubicSpline(ts, ys) {
  const n = ts.length - 1;
  const h = new Array(n);
  for (let i = 0; i < n; i++) h[i] = ts[i + 1] - ts[i];
  const alpha = new Array(n + 1).fill(0);
  for (let i = 1; i < n; i++) {
    alpha[i] = 3 * ((ys[i + 1] - ys[i]) / h[i] - (ys[i] - ys[i - 1]) / h[i - 1]);
  }
  const l = new Array(n + 1).fill(0);
  const mu = new Array(n + 1).fill(0);
  const z = new Array(n + 1).fill(0);
  l[0] = 1;
  for (let i = 1; i < n; i++) {
    l[i] = 2 * (ts[i + 1] - ts[i - 1]) - h[i - 1] * mu[i - 1];
    mu[i] = h[i] / l[i];
    z[i] = (alpha[i] - h[i - 1] * z[i - 1]) / l[i];
  }
  l[n] = 1;
  const c = new Array(n + 1).fill(0);
  const b = new Array(n).fill(0);
  const d = new Array(n).fill(0);
  for (let j = n - 1; j >= 0; j--) {
    c[j] = z[j] - mu[j] * c[j + 1];
    b[j] = (ys[j + 1] - ys[j]) / h[j] - (h[j] * (c[j + 1] + 2 * c[j])) / 3;
    d[j] = (c[j + 1] - c[j]) / (3 * h[j]);
  }
  return (tRaw) => {
    const t = Math.max(ts[0], Math.min(ts[n], tRaw));
    for (let i = 0; i < n; i++) {
      if (t >= ts[i] && t <= ts[i + 1]) {
        const dx = t - ts[i];
        return ys[i] + b[i] * dx + c[i] * dx * dx + d[i] * dx * dx * dx;
      }
    }
    return ys[n];
  };
}

function buildChoreography(durationSec, includeFlip) {
  // Normalized time checkpoints scaled smoothly to durationSec (default 11s -> ~6.5s front!)
  const s = durationSec / 11.0;
  const keys = [
    [0.00 * s,   2.0,  -5.0],
    [0.85 * s,  14.0, -30.0],
    [1.90 * s, -12.0,  32.0],
    [2.85 * s,  16.5,  22.0],
    [3.85 * s, -14.5, -26.0],
    [4.80 * s,  10.5,  28.0],
    [5.70 * s,  -8.5, -19.0],
    [6.85 * s,   2.5,   0.0],
    [7.90 * s,  12.0, -28.0],
    [8.75 * s, -10.0,  28.0],
    [9.45 * s,   2.5,   0.0],
    [10.35 * s,  8.0, -16.0],
    [11.00 * s,  2.0,  -5.0],
  ];
  const splRx = fitNaturalCubicSpline(keys.map((k) => k[0]), keys.map((k) => k[1]));
  const splRy = fitNaturalCubicSpline(keys.map((k) => k[0]), keys.map((k) => k[2]));
  const flipStart1 = 6.45 * s;
  const flipDur = 0.80 * s;
  const flipStart2 = 9.05 * s;

  return (elapsedSec) => {
    const rx = splRx(elapsedSec);
    const flipY = includeFlip
      ? 180 * smootherstep((elapsedSec - flipStart1) / flipDur) +
        180 * smootherstep((elapsedSec - flipStart2) / flipDur)
      : 0;
    return { rx, ry: splRy(elapsedSec) + flipY };
  };
}

export async function recordShowcaseReel({
  sourceCanvas,
  backImage = null,
  motion,
  getSettings,
  setExplode,
  onProgress,
  presetId = '9:16',
  durationSec = 11,
  includeFlip = true,
  showWatermark = true,
  backdrop = 'dark',
  cardTitle = 'PRISM BINDER',
  filename = 'prism-binder-showcase.mp4',
}) {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
    throw new Error('MediaRecorder or captureStream is unavailable in this browser.');
  }

  const preset = VIDEO_PRESETS.find((p) => p.id === presetId) || VIDEO_PRESETS[0];
  const recW = preset.width;
  const recH = preset.height;
  const durationMs = Math.max(4000, Math.round(durationSec * 1000));

  const recCanvas = document.createElement('canvas');
  recCanvas.width = recW;
  recCanvas.height = recH;
  const ctx = recCanvas.getContext('2d');

  const mimeCandidates = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4;codecs=avc1.640028',
    'video/mp4;codecs=h264',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  const isMp4 = mimeType.startsWith('video/mp4');
  const ratioTag = preset.id.replace(':', 'x');
  const finalFilename =
    filename.replace(/\.(webm|mp4)$/i, '') + `-${ratioTag}-${recW}x${recH}-${durationSec}s` + (isMp4 ? '.mp4' : '.webm');

  const stream = recCanvas.captureStream(60);
  const recorder = new MediaRecorder(stream, {
    ...(mimeType ? { mimeType } : {}),
    videoBitsPerSecond: 12_000_000,
  });

  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const prevAuto = motion.state.autoPlay;
  const prevSettings = getSettings();
  const evalPose = buildChoreography(durationSec, includeFlip);
  const startTime = performance.now();
  let curRx = 2;
  let curRy = -5;

  motion.setChoreography(() => {
    const elapsedMs = Math.min(durationMs, performance.now() - startTime);
    const pose = evalPose(elapsedMs / 1000);
    curRx = pose.rx;
    curRy = pose.ry;
    setExplode(0);
    onProgress?.(elapsedMs / durationMs);
    return { rx: curRx, ry: curRy, explode: 0 };
  });

  // Fit source 5:7 WebGL overscan canvas gracefully inside ANY aspect ratio (9:16, 3:4, 1:1, 16:9)
  const srcAspect = sourceCanvas.width / Math.max(1, sourceCanvas.height);
  const maxCardH = recH * (recH >= recW ? 0.78 : 0.90);
  const maxCardW = recW * (recH >= recW ? 0.96 : 0.56);
  let drawH = maxCardH;
  let drawW = drawH * srcAspect;
  if (drawW > maxCardW) {
    drawW = maxCardW;
    drawH = drawW / srcAspect;
  }
  // Standard 5:7 back face matches the inner card area (~1/1.48 of WebGL overscan)
  const backW = drawW / 1.48;
  const backH = drawH / 1.48;

  let drawRaf = null;
  function compositeFrame() {
    const cx = recW / 2;
    const cy = recH / 2 - (showWatermark ? recH * 0.015 : 0);

    // Gallery spotlight backdrop (supports both Obsidian Dark & Alabaster White!)
    const isLight = backdrop === 'light';
    const grad = ctx.createRadialGradient(cx, cy * 0.88, 30, cx, cy, Math.max(recW, recH) * 0.72);
    if (isLight) {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, '#f2eee6');
      grad.addColorStop(1, '#e4dfd4');
    } else {
      grad.addColorStop(0, '#22201d');
      grad.addColorStop(0.48, '#111216');
      grad.addColorStop(1, '#07080b');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, recW, recH);

    const cosY = Math.cos((curRy * Math.PI) / 180);
    const cosX = Math.cos((curRx * Math.PI) / 180);
    const skewY = Math.sin((curRy * Math.PI) / 180) * Math.sin((curRx * Math.PI) / 180) * 0.22;
    const isFront = cosY >= 0;

    ctx.save();
    ctx.translate(cx, cy);
    // Subtle ground ambient shadow
    ctx.save();
    ctx.fillStyle = isLight ? 'rgba(28, 24, 18, 0.16)' : 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, backH * 0.54, backW * 0.42 * Math.max(0.25, Math.abs(cosY)), backH * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (isFront) {
      ctx.transform(Math.max(0.015, cosY), skewY, -skewY * 0.45, cosX, 0, 0);
      ctx.drawImage(sourceCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
    } else if (backImage && backImage.complete && backImage.naturalWidth > 0) {
      ctx.transform(Math.max(0.015, -cosY), -skewY, skewY * 0.45, cosX, 0, 0);
      const r = Math.round(backW * 0.044);
      ctx.beginPath();
      ctx.roundRect(-backW / 2, -backH / 2, backW, backH, r);
      ctx.clip();
      ctx.drawImage(backImage, -backW / 2, -backH / 2, backW, backH);
      // Dynamic glossy specular sweep across card back
      const sheenX = ((Math.sin(((curRy - 180) * Math.PI) / 180) * 0.7 + 0.5) - 0.5) * backW * 1.4;
      const sh = ctx.createLinearGradient(sheenX - backW * 0.35, -backH / 2, sheenX + backW * 0.35, backH / 2);
      sh.addColorStop(0, 'rgba(255,255,255,0)');
      sh.addColorStop(0.5, 'rgba(255,255,255,0.22)');
      sh.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sh;
      ctx.fillRect(-backW / 2, -backH / 2, backW, backH);
    }
    ctx.restore();

    if (showWatermark) {
      ctx.fillStyle = isLight ? 'rgba(92, 68, 20, 0.56)' : 'rgba(232, 200, 122, 0.56)';
      ctx.font = `600 ${Math.round(Math.min(recW, recH) * 0.021)}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`${cardTitle.toUpperCase()}  ·  PRISMBINDER 2.5D`, cx, recH - Math.round(recH * 0.042));
    }

    if (performance.now() - startTime < durationMs) {
      drawRaf = requestAnimationFrame(compositeFrame);
    }
  }

  return new Promise((resolve, reject) => {
    recorder.onerror = (e) => {
      cancelAnimationFrame(drawRaf);
      motion.setChoreography(null);
      motion.setAutoPlay(prevAuto);
      setExplode(prevSettings.explode ? 1 : 0);
      reject(e.error || new Error('Recording failed'));
    };
    recorder.onstop = () => {
      cancelAnimationFrame(drawRaf);
      motion.setChoreography(null);
      motion.setAutoPlay(prevAuto);
      setExplode(prevSettings.explode ? 1 : 0);
      const blob = new Blob(chunks, { type: mimeType || 'video/mp4' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = finalFilename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      resolve({ blob, filename: finalFilename, isMp4, width: recW, height: recH });
    };

    recorder.start(100);
    compositeFrame();
    setTimeout(() => {
      if (recorder.state === 'recording') recorder.stop();
    }, durationMs);
  });
}
