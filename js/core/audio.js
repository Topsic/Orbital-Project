// atelier-orbital/js/core/audio.js
let audioCtx = null;
let enabled = false;

function ensureContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isAudioEnabled() {
  return enabled;
}

export function setAudioEnabled(nextState) {
  enabled = Boolean(nextState);
  if (enabled) {
    ensureContext();
    playUiTick();
  }
  return enabled;
}

export function toggleAudio() {
  return setAudioEnabled(!enabled);
}

export function playUiTick() {
  if (!enabled) return;
  const ctx = ensureContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(920, now);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.032);

  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.036);
}

export function playDieBounce(intensity = 1) {
  if (!enabled) return;
  const ctx = ensureContext();
  if (!ctx) return;

  const clamped = Math.max(0.2, Math.min(1, intensity));
  const now = ctx.currentTime;
  const bounces = [0, 0.075, 0.135];

  bounces.forEach((offset, idx) => {
    const t = now + offset;
    const amp = clamped * (0.14 / (idx + 1));
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(260 + idx * 70, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.055);

    gain.gain.setValueAtTime(amp, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.062);
  });
}

export function playThrusterPulse(duration = 0.28) {
  if (!enabled) return;
  const ctx = ensureContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const dur = Math.max(0.1, Math.min(1.2, duration));
  const sampleCount = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < sampleCount; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(140, now);
  filter.frequency.exponentialRampToValueAtTime(420, now + dur * 0.4);
  filter.frequency.exponentialRampToValueAtTime(95, now + dur);
  filter.Q.value = 2.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.16, now + dur * 0.2);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  noise.start(now);
  noise.stop(now + dur);
}