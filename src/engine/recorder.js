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
  filename = 'prism-binder-showcase.mp4',
  durationMs = 7000,
}) {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
    throw new Error('MediaRecorder or captureStream is unavailable in this browser.');
  }

  // Dedicated 1080x1920 (9:16 vertical short-video!) recording compositor canvas
  const recCanvas = document.createElement('canvas');
  recCanvas.width = 1080;
  recCanvas.height = 1920;
  const ctx = recCanvas.getContext('2d');

  // Prefer native MP4 (H.264) for QuickTime / iPhone / Douyin / WeChat compatibility; fallback to WebM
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
  const finalFilename = filename.replace(/\.(webm|mp4)$/i, '') + (isMp4 ? '.mp4' : '.webm');

  const stream = recCanvas.captureStream(60);
  const recorder = new MediaRecorder(stream, {
    ...(mimeType ? { mimeType } : {}),
    videoBitsPerSecond: 10_000_000,
  });

  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const prevAuto = motion.state.autoPlay;
  const prevSettings = getSettings();
  const startTime = performance.now();
  let curRx = 0;
  let curRy = 0;

  // Choreographed 7s multi-angle collector showcase (NO layer explode — pure smooth angle sweeps!)
  motion.setChoreography(() => {
    const t = Math.min(1, (performance.now() - startTime) / durationMs);
    const tau = t * Math.PI * 2;
    // Silky multi-angle Lissajous hand tilt: sweeps left, right, up, down & diagonals seamlessly
    const envelope = Math.sin(Math.min(1, t * 5) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - t) * 5) * Math.PI * 0.5);
    const ry = (Math.sin(tau) * 23 + Math.sin(tau * 2) * 5) * (0.25 + 0.75 * envelope);
    const rx = (Math.cos(tau * 2) * 11 + Math.sin(tau) * 4) * (0.25 + 0.75 * envelope);
    curRx = rx;
    curRy = ry;
    setExplode(0);
    onProgress?.(t);
    return { rx, ry, explode: 0 };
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

    // Draw WebGL card centered generously in 9:16 safe zone with foreshortening matching rx/ry tilt
    const drawW = 1040;
    const drawH = Math.round(drawW * (sourceCanvas.height / sourceCanvas.width));
    const cosY = Math.cos((curRy * Math.PI) / 180);
    const cosX = Math.cos((curRx * Math.PI) / 180);
    const skewY = Math.sin((curRy * Math.PI) / 180) * Math.sin((curRx * Math.PI) / 180) * 0.25;

    ctx.save();
    ctx.translate(540, 950);
    ctx.transform(cosY, skewY, -skewY * 0.5, cosX, 0, 0);
    ctx.drawImage(sourceCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    // Subtle collector watermark footer
    ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
    ctx.font = '600 24px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PRISM BINDER · WebGL HDR 2.5D', 540, 1825);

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
      resolve({ blob, filename: finalFilename, isMp4 });
    };

    recorder.start(100);
    compositeFrame();
    setTimeout(() => {
      if (recorder.state === 'recording') recorder.stop();
    }, durationMs);
  });
}
