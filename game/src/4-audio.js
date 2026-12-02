// 4-audio.js — Moonpetal Garden: tiny WebAudio synth sounds, no audio files.
// Every sound is an oscillator + gain envelope built in code: pluck, droplet,
// chime, sparkle and a soft full-moon pad. Nothing is loaded from the network.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

/** Create the AudioContext lazily on the first user gesture. */
export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  } catch { ctx = null; }
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Soft pluck when a seed is planted. */
export function soundPlant() { ensureAudio(); tone(392, 0.25, 'triangle', 0.18); tone(587, 0.3, 'sine', 0.1, 0.06); }

/** Water droplet: a falling blip. */
export function soundWater() { ensureAudio(); tone(880, 0.18, 'sine', 0.16, 0, 320); tone(660, 0.22, 'sine', 0.1, 0.09, 240); }

/** Harvest chime: a bright little arpeggio. */
export function soundHarvest() {
  ensureAudio();
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.14, i * 0.07));
}

/** Fairy sparkle when shooing a pest. */
export function soundSparkle() { ensureAudio(); tone(1568, 0.2, 'sine', 0.12); tone(2093, 0.3, 'sine', 0.08, 0.08); }

/** Deep soft pad for the full moon / new day. */
export function soundMoon() {
  ensureAudio();
  tone(220, 1.2, 'sine', 0.07);
  tone(330, 1.2, 'sine', 0.05, 0.1);
  tone(440, 1.0, 'sine', 0.04, 0.2);
}

/** Click blip for buttons. */
export function soundClick() { ensureAudio(); tone(700, 0.08, 'square', 0.05); }

/** Sad low note when a plant withers. */
export function soundWither() { ensureAudio(); tone(196, 0.5, 'sawtooth', 0.05, 0, 110); }
