// daynight.js — siklus siang/malam (120 dtk/hari) + cuaca abu vulkanik.
import { mulberry32 } from './random.js';
import { spawnNightWraiths, dissolveWraiths } from './enemy.js';
import { sfx } from './audio.js';

export const DAY_LENGTH = 120;
export const DAY_PART = 75; // 0–75 siang, 75–120 malam

export function isNight(state) {
  return state.dayTime >= DAY_PART;
}

// 0 = siang penuh terang, 1 = malam penuh gelap
export function darkness(state) {
  const t = state.dayTime;
  if (t < 70) return 0;
  if (t < 80) return (t - 70) / 10;
  if (t < 115) return 1;
  return 1 - (t - 115) / 5;
}

export function timeLabel(state) {
  const totalMin = Math.floor((state.dayTime / DAY_LENGTH) * 24 * 60);
  const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
  const mm = String(totalMin % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function createWeather(seed) {
  const rng = mulberry32(seed + 4242);
  const ash = [];
  for (let i = 0; i < 90; i++) {
    ash.push({
      x: rng() * 1280, y: rng() * 720,
      s: 1 + rng() * 2.2, v: 12 + rng() * 26,
      drift: (rng() - 0.5) * 18, a: 0.25 + rng() * 0.45,
    });
  }
  return { ash, embers: [] };
}

export function updateWeather(state, dt) {
  const w = state.weather;
  for (const p of w.ash) {
    p.y += p.v * dt;
    p.x += p.drift * dt + Math.sin(state.time * 0.7 + p.s) * 6 * dt;
    if (p.y > 730) { p.y = -10; p.x = Math.random() * 1280; }
    if (p.x < -10) p.x = 1290;
    if (p.x > 1290) p.x = -10;
  }
  // Hujan bara sesekali di malam hari
  if (isNight(state) && Math.random() < dt * 6 && w.embers.length < 24) {
    w.embers.push({ x: Math.random() * 1280, y: -8, v: 120 + Math.random() * 90, life: 2.2 });
  }
  for (const e of w.embers) { e.y += e.v * dt; e.life -= dt; }
  w.embers = w.embers.filter((e) => e.life > 0 && e.y < 730);
}

export function updateDayNight(state, dt) {
  const wasNight = isNight(state);
  state.dayTime += dt;
  if (state.dayTime >= DAY_LENGTH) {
    state.dayTime -= DAY_LENGTH;
    state.day++;
    state.nightsSurvived = state.day - 1;
    dissolveWraiths(state);
    if (state.nightsSurvived >= 3) {
      state.won = true;
      state.score += 300;
      sfx.win();
      return;
    }
  }
  const nowNight = isNight(state);
  if (!wasNight && nowNight && !state.won && !state.over) {
    spawnNightWraiths(state);
    sfx.night();
  }
}
