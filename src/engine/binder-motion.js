/**
 * PrismBinder Motion & Phone Gyroscope Controller (MIT License)
 * -------------------------------------------------------------
 * Handles:
 * - Spring-damped pointer hover & drag rotation
 * - Tap / Click / Space / Enter 180-degree card flip to card back
 * - Keyboard Arrow-key tilt + WCAG prefers-reduced-motion compliance
 * - iOS Safari & Android DeviceOrientation + DeviceMotion gravity fallback
 * - Automatic screen-orientation compensation & Recenter calibration
 */

export function createMotionController({ cardEl, stageEl, onChange, onFlip }) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = {
    x: -4,
    y: 10,
    tx: -4,
    ty: 10,
    baseY: 0,
    autoPlay: !prefersReduced,
    phase: 0.65,
    gyroEnabled: false,
    origin: null,
    sensorX: 0,
    sensorY: 0,
    orientationSeen: false,
    dragging: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
    hovering: false,
    choreography: null, // Optional deterministic override during 60fps video capture
  };

  let sensorTimer = null;
  const wrapDeg = (v) => ((((v + 180) % 360) + 360) % 360) - 180;
  const clampDeg = (v, lim = 28) => Math.max(-lim, Math.min(lim, v));

  function calibrate() {
    state.origin = null;
    state.sensorX = 0;
    state.sensorY = 0;
    state.tx = 0;
    state.ty = state.baseY;
  }

  function onDeviceOrientation(e) {
    if (!state.gyroEnabled || document.hidden || !Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return;
    state.orientationSeen = true;
    clearTimeout(sensorTimer);
    if (!state.origin) state.origin = { beta: e.beta, gamma: e.gamma };
    const db = wrapDeg(e.beta - state.origin.beta);
    const dg = wrapDeg(e.gamma - state.origin.gamma);
    const screenAngle = ((screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI) / 180;
    state.sensorX = clampDeg(-(db * Math.cos(screenAngle) + dg * Math.sin(screenAngle)) * 0.9, 26);
    state.sensorY = clampDeg((dg * Math.cos(screenAngle) - db * Math.sin(screenAngle)) * 0.9, 28);
  }

  function onDeviceMotion(e) {
    if (state.orientationSeen || !state.gyroEnabled || document.hidden) return;
    const g = e.accelerationIncludingGravity;
    if (!g || ![g.x, g.y, g.z].every(Number.isFinite) || Math.hypot(g.x, g.y, g.z) < 1) return;
    onDeviceOrientation({
      beta: (Math.atan2(-g.y, Math.hypot(g.x, g.z)) * 180) / Math.PI,
      gamma: (Math.atan2(g.x, -g.z) * 180) / Math.PI,
    });
    state.orientationSeen = false;
  }

  async function toggleGyro(onStatus) {
    if (state.gyroEnabled) {
      stopGyro(onStatus);
      return false;
    }
    if (!window.isSecureContext) {
      onStatus?.('gyro_https_required');
      return false;
    }
    if (!globalThis.DeviceOrientationEvent && !globalThis.DeviceMotionEvent) {
      onStatus?.('gyro_unavailable');
      return false;
    }
    try {
      // Request iOS permissions synchronously inside user gesture
      const reqs = [globalThis.DeviceOrientationEvent, globalThis.DeviceMotionEvent]
        .filter(Boolean)
        .map((api) => (typeof api.requestPermission === 'function' ? api.requestPermission() : Promise.resolve('granted')));
      const settled = await Promise.allSettled(reqs);
      const granted = settled.some((r) => r.status === 'fulfilled' && r.value === 'granted');
      if (!granted) {
        onStatus?.('gyro_denied');
        return false;
      }
      state.orientationSeen = false;
      state.gyroEnabled = true;
      state.autoPlay = false;
      calibrate();
      window.addEventListener('deviceorientation', onDeviceOrientation);
      window.addEventListener('devicemotion', onDeviceMotion);
      onStatus?.('gyro_active');
      sensorTimer = setTimeout(() => {
        if (!state.orientationSeen) {
          stopGyro(onStatus, 'gyro_no_data');
        }
      }, 4500);
      return true;
    } catch {
      stopGyro(onStatus, 'gyro_denied');
      return false;
    }
  }

  function stopGyro(onStatus, reason = 'gyro_off') {
    state.gyroEnabled = false;
    clearTimeout(sensorTimer);
    window.removeEventListener('deviceorientation', onDeviceOrientation);
    window.removeEventListener('devicemotion', onDeviceMotion);
    onStatus?.(reason);
  }

  function flip() {
    state.baseY += 180;
    state.tx = 0;
    state.ty = state.baseY;
    onFlip?.(Math.abs(Math.round(state.baseY / 180)) % 2 === 1);
  }

  function resetView() {
    state.baseY = 0;
    state.tx = 0;
    state.ty = 0;
    calibrate();
    onFlip?.(false);
  }

  function setAutoPlay(val) {
    state.autoPlay = Boolean(val);
    if (state.autoPlay && state.gyroEnabled) stopGyro();
  }

  function setChoreography(fn) {
    state.choreography = fn;
  }

  function setExactPose({ rx = 0, ry = 0, autoPlay = false }) {
    state.autoPlay = autoPlay;
    state.baseY = Math.round(ry / 180) * 180;
    state.x = state.tx = rx;
    state.y = state.ty = ry;
    onChange?.({ rx: state.x, ry: state.y, frontVisible: isFrontVisible() });
  }

  function isFrontVisible() {
    return Math.cos((state.y * Math.PI) / 180) * Math.cos((state.x * Math.PI) / 180) > 0.001;
  }

  function step() {
    if (state.choreography) {
      const pose = state.choreography();
      state.x = state.tx = pose.rx;
      state.y = state.ty = pose.ry;
      onChange?.({ rx: state.x, ry: state.y, frontVisible: isFrontVisible(), extra: pose });
      return true;
    }

    if (state.gyroEnabled && !state.dragging) {
      state.tx = state.sensorX;
      state.ty = state.baseY + state.sensorY;
    } else if (state.autoPlay && !state.hovering && !state.dragging) {
      state.phase += 0.022;
      state.tx = Math.cos(state.phase * 0.85) * 12;
      state.ty = state.baseY + Math.sin(state.phase) * 18;
    }

    const ease = prefersReduced ? 0.35 : 0.12;
    state.x += (state.tx - state.x) * ease;
    state.y += (state.ty - state.y) * ease;

    onChange?.({ rx: state.x, ry: state.y, frontVisible: isFrontVisible() });
    return (
      state.autoPlay ||
      state.gyroEnabled ||
      state.dragging ||
      state.hovering ||
      Math.abs(state.tx - state.x) > 0.02 ||
      Math.abs(state.ty - state.y) > 0.02
    );
  }

  // Pointer & keyboard listeners
  const onPointerDown = (e) => {
    if (e.target.closest('button, a, input, select, dialog')) return;
    if (state.pointerId !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
    state.pointerId = e.pointerId;
    state.dragging = true;
    state.moved = false;
    state.startX = state.lastX = e.clientX;
    state.startY = state.lastY = e.clientY;
    stageEl.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (state.dragging && state.pointerId === e.pointerId) {
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      if (Math.hypot(e.clientX - state.startX, e.clientY - state.startY) > 6) state.moved = true;
      state.ty += dx * 0.55;
      state.tx = clampDeg(state.tx - dy * 0.32, 42);
      state.lastX = e.clientX;
      state.lastY = e.clientY;
    } else if (!state.dragging && !state.gyroEnabled && e.pointerType === 'mouse') {
      state.hovering = true;
      const r = stageEl.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      // Camera-look physics: cursor right lifts right edge toward viewer (-ry), cursor top lifts top edge (-rx)
      state.tx = ny * 16;
      state.ty = state.baseY - nx * 22;
    }
  };

  const endDrag = (e) => {
    if (state.pointerId !== e.pointerId) return;
    state.pointerId = null;
    state.dragging = false;
    if (stageEl.hasPointerCapture(e.pointerId)) stageEl.releasePointerCapture(e.pointerId);
    if (!state.moved) {
      flip();
    } else {
      state.baseY = Math.round(state.ty / 180) * 180;
    }
  };

  const onPointerLeave = () => {
    state.hovering = false;
    if (!state.dragging && !state.autoPlay && !state.gyroEnabled) {
      state.tx = 0;
      state.ty = state.baseY;
    }
  };

  const onKeyDown = (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      flip();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      state.ty -= 8;
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      state.ty += 8;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      state.tx = clampDeg(state.tx - 8, 36);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      state.tx = clampDeg(state.tx + 8, 36);
    }
  };

  stageEl.addEventListener('pointerdown', onPointerDown);
  stageEl.addEventListener('pointermove', onPointerMove);
  stageEl.addEventListener('pointerup', endDrag);
  stageEl.addEventListener('pointercancel', endDrag);
  stageEl.addEventListener('pointerleave', onPointerLeave);
  cardEl.addEventListener('keydown', onKeyDown);
  screen.orientation?.addEventListener('change', calibrate);

  function dispose() {
    stopGyro();
    stageEl.removeEventListener('pointerdown', onPointerDown);
    stageEl.removeEventListener('pointermove', onPointerMove);
    stageEl.removeEventListener('pointerup', endDrag);
    stageEl.removeEventListener('pointercancel', endDrag);
    stageEl.removeEventListener('pointerleave', onPointerLeave);
    cardEl.removeEventListener('keydown', onKeyDown);
  }

  return {
    state,
    step,
    flip,
    resetView,
    calibrate,
    toggleGyro,
    stopGyro,
    setAutoPlay,
    setChoreography,
    setExactPose,
    dispose,
  };
}
