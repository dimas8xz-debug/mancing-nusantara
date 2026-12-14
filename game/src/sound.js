// SFX synth WebAudio — tanpa file audio eksternal, jalan offline.
// Semua bunyi dibuat dari oscillator + noise buffer + envelope gain.

let ctx = null;
let master = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  master = ctx.createGain();
  master.gain.value = 0.55;
  master.connect(comp);
  comp.connect(ctx.destination);
  return ctx;
}

export function unlockAudio() {
  const a = audio();
  if (a && a.state === 'suspended') a.resume();
}

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (muted) return;
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  const jitter = 1 + (Math.random() - 0.5) * 0.08;
  osc.frequency.setValueAtTime(freq * jitter, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.18, freq = 900, q = 0.8, delay = 0, slideTo = null } = {}) {
  if (muted) return;
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buffer = a.createBuffer(1, len, a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  filter.Q.value = q;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.45, { gain: 0.10, freq: 1600, slideTo: 500, q: 1.4 }); },
  plop() { tone(420, 0.16, { slideTo: 120, gain: 0.22 }); noise(0.18, { gain: 0.12, freq: 700 }); },
  nibble() { tone(880, 0.07, { type: 'triangle', gain: 0.08 }); },
  bite() { tone(1180, 0.12, { type: 'square', gain: 0.10 }); tone(1560, 0.16, { type: 'square', gain: 0.10, delay: 0.09 }); noise(0.25, { gain: 0.16, freq: 900 }); },
  reelTick() { tone(1900, 0.03, { type: 'square', gain: 0.03 }); },
  splash() { noise(0.35, { gain: 0.20, freq: 800, slideTo: 300 }); },
  snap() { noise(0.12, { gain: 0.28, freq: 2600, q: 2 }); tone(300, 0.25, { slideTo: 70, gain: 0.16, delay: 0.03 }); },
  escape() { tone(520, 0.3, { slideTo: 180, gain: 0.14 }); },
  // rarity: 0-1 biasa, 2 epik, 3 legendaris, 4 secret (jingle makin megah)
  catchFanfare(rarity = 0) {
    const level = rarity === true ? 2 : rarity;
    const notes = level >= 4
      ? [392, 523, 659, 784, 1046, 1318, 1568, 2093]
      : level >= 3 ? [523, 659, 784, 1046, 1318, 1568]
        : level >= 2 ? [523, 659, 784, 1046, 1318]
          : [523, 659, 784, 1046];
    notes.forEach((n, i) => tone(n, 0.4, { type: 'triangle', gain: 0.18, delay: i * 0.1 }));
    if (level >= 3) { // kilau shimmer di atas fanfare
      [2093, 2637, 3136].forEach((n, i) => tone(n, 0.5, { type: 'sine', gain: 0.07, delay: 0.45 + i * 0.13 }));
    }
    if (level >= 4) { // dentang mistis secret
      tone(196, 1.1, { type: 'sine', gain: 0.16 });
      tone(294, 1.1, { type: 'sine', gain: 0.10, delay: 0.12 });
    }
    noise(0.4, { gain: 0.10, freq: 1000, delay: 0.05 });
  },
  coin() { tone(1320, 0.09, { type: 'square', gain: 0.07 }); tone(1760, 0.18, { type: 'square', gain: 0.07, delay: 0.07 }); },
  buy() { sfx.coin(); tone(784, 0.2, { type: 'triangle', gain: 0.14, delay: 0.14 }); },
  click() { tone(700, 0.05, { type: 'triangle', gain: 0.08 }); },
  dayEnd() { [392, 523, 659, 784].forEach((n, i) => tone(n, 0.4, { type: 'triangle', gain: 0.15, delay: i * 0.13 })); },
};
