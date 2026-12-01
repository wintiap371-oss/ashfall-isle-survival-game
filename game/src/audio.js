// audio.js — tiny WebAudio sound effects, all synthesized with
// oscillators (no sound files, no network). The context starts lazily
// on the first user gesture so browsers allow it.
let ctx = null;
let muted = false;
let volume = 1;

// Master volume for all effects (0..1). Stays at full volume by default.
export function setVolume(v) {
  volume = Math.max(0, Math.min(1, v));
}

export function setMuted(m) {
  muted = !!m;
}
export function isMuted() {
  return muted;
}

function ac() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

// One short tone: frequency slides from `from` to `to` over `dur` seconds.
function tone(from, to, dur, type, gain) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
  g.gain.setValueAtTime(gain * volume, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  // A picked-up resource: short woody "tok".
  pickup() {
    tone(520, 340, 0.09, 'triangle', 0.12);
  },
  // A weapon swing: airy "swish".
  swing() {
    tone(900, 220, 0.12, 'sawtooth', 0.05);
  },
  // A hit landing on a creature.
  hit() {
    tone(180, 90, 0.12, 'square', 0.1);
  },
  // A creature bursting into embers.
  enemyDie() {
    tone(420, 60, 0.28, 'sawtooth', 0.09);
    tone(660, 90, 0.2, 'triangle', 0.06);
  },
  // Something crafted or built: two warm notes.
  craft() {
    tone(330, 330, 0.1, 'triangle', 0.1);
    setTimeout(() => tone(495, 495, 0.14, 'triangle', 0.1), 90);
  },
  // A quest completed: a small rising chime.
  quest() {
    tone(523, 523, 0.1, 'sine', 0.1);
    setTimeout(() => tone(659, 659, 0.1, 'sine', 0.1), 100);
    setTimeout(() => tone(784, 784, 0.18, 'sine', 0.1), 200);
  },
  // Eating or drinking: a soft gulp.
  eat() {
    tone(300, 520, 0.12, 'sine', 0.1);
  },
  // The player is hurt: a low thud.
  hurt() {
    tone(140, 70, 0.18, 'square', 0.12);
  },
  // Winning jingle.
  win() {
    [523, 659, 784, 1047].forEach((f, i) =>
      setTimeout(() => tone(f, f, 0.22, 'triangle', 0.1), i * 130),
    );
  },
  // Nightfall: two low, ominous notes as the fog stirs.
  night() {
    tone(196, 185, 0.4, 'sawtooth', 0.07);
    setTimeout(() => tone(147, 138, 0.5, 'sawtooth', 0.07), 220);
  },
  // Losing drone.
  lose() {
    tone(220, 55, 0.8, 'sawtooth', 0.08);
  },
};
