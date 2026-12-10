/**
 * PrismBinder 60fps Choreographed 3D Showcase Recorder (MIT License)
 * ------------------------------------------------------------------
 * Captures a clean 6-second 60fps collector showcase reel directly from
 * the WebGL canvas onto an obsidian studio backdrop (ready for X / Douyin / Xiaohongshu).
 */

export async function recordShowcaseReel({
  sourceCanvas,
  motion,
  getSettings,
  setExplode,
  onProgress,
  filename = 'prism-binder-showcase.webm',
  durationMs = 6000,
}) {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
    throw new Error('MediaRecorder or captureStream is unavailable in this browser.');
  }

  // Dedicated 1080x1920 (9:16 vertical short-video!) recording compositor canvas
  const recCanvas = document.createElement('canvas');
  recCanvas.width = 1080;
  recCanvas.height = 1920;
  const ctx = recCanvas.getContext('2d');

  const mimeCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  const stream = recCanvas.captureStream(60);
  const recorder = new MediaRecorder(stream, {
    ...(mimeType ? { mimeType } : {}),
    videoBitsPerSecond: 8_000_000,
  });

  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const prevAuto = motion.state.autoPlay;
  const prevSettings = getSettings();
  const startTime = performance.now();

  // Choreographed 6s reel:
  // 0.0 - 2.6s: Smooth hero figure-8 tilt showing foil & pop-out depth
  // 2.6 - 4.6s: Smooth 3D layer explode & slow panoramic turn
  // 4.6 - 6.0s: Snap smoothly back to complete card + final shimmer sweep
  motion.setChoreography(() => {
    const t = Math.min(1, (performance.now() - startTime) / durationMs);
    let rx = 0;
    let ry = 0;
    let exp = 0;

    if (t < 0.44) {
      const k = t / 0.44;
      ry = Math.sin(k * Math.PI * 2) * 24;
      rx = Math.sin(k * Math.PI * 4) * 10;
      exp = 0;
    } else if (t < 0.78) {
      const k = (t - 0.44) / 0.34;
      exp = Math.sin(k * Math.PI);
      exp = Math.min(1, exp * 1.45);
      ry = -22 * exp + Math.sin(k * Math.PI) * 8;
      rx = 8 * exp;
    } else {
      const k = (t - 0.78) / 0.22;
      const easeOut = 1 - Math.pow(1 - k, 3);
      ry = (1 - easeOut) * 18 * Math.cos(k * Math.PI);
      rx = (1 - easeOut) * -8;
      exp = 0;
    }
    setExplode(exp);
    onProgress?.(t);
    return { rx, ry, explode: exp };
  });

  let drawRaf = null;
  function compositeFrame() {
    // Rich dark obsidian radial studio backdrop
    const grad = ctx.createRadialGradient(540, 760, 40, 540, 960, 1080);
    grad.addColorStop(0, '#18243d');
    grad.addColorStop(0.55, '#0b101d');
    grad.addColorStop(1, '#04060c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Draw WebGL card centered generously in 9:16 safe zone
    const drawW = 1040;
    const drawH = Math.round(drawW * (sourceCanvas.height / sourceCanvas.width));
    const dx = Math.round((1080 - drawW) / 2);
    const dy = Math.round((1920 - drawH) / 2);
    ctx.drawImage(sourceCanvas, dx, dy, drawW, drawH);

    // Subtle collector watermark footer
    ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.font = '600 26px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PRISM BINDER · WebGL HDR 2.5D', 540, 1810);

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
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      resolve(blob);
    };

    recorder.start(100);
    compositeFrame();
    setTimeout(() => {
      if (recorder.state === 'recording') recorder.stop();
    }, durationMs);
  });
}
