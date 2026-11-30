// audio.js — suara WebAudio sederhana, tanpa file eksternal.
let ctx = null;

function ac() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}

export function unlockAudio() { ac(); }

function blip(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
  const c = ac();
  if (!c) return;
  try {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  } catch { /* abaikan */ }
}

export const sfx = {
  pickup() { blip(620, 0.09, 'triangle', 0.14, 880); },
  chop() { blip(180, 0.08, 'square', 0.10, 120); },
  swing() { blip(900, 0.12, 'sine', 0.07, 240); },
  hit() { blip(220, 0.10, 'sawtooth', 0.12, 90); },
  wraithDie() { blip(320, 0.35, 'sine', 0.14, 60); },
  craft() { blip(440, 0.12, 'triangle', 0.13, 660); blip(660, 0.15, 'triangle', 0.10, 880); },
  eat() { blip(500, 0.10, 'sine', 0.12, 700); },
  hurt() { blip(140, 0.20, 'sawtooth', 0.14, 70); },
  night() { blip(196, 0.5, 'sine', 0.08, 130); },
  win() { [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, 0.25, 'triangle', 0.13), i * 140)); },
  lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'sine', 0.12), i * 160)); },
};
