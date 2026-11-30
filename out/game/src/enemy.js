// enemy.js — Ash Wraith: muncul malam, kejar pemain, takut cahaya api.
import { mulberry32 } from './random.js';
import { addFloater, setMsg } from './player.js';
import { sfx } from './audio.js';

export function wraithsForNight(night) {
  return 2 * night; // malam 1: 2, malam 2: 4, dst
}

export function spawnNightWraiths(state) {
  const rng = mulberry32(state.seed + state.day * 7919);
  const n = wraithsForNight(state.day);
  const p = state.player;
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const dist = 480 + rng() * 220;
    state.wraiths.push({
      x: p.x + Math.cos(a) * dist,
      y: p.y + Math.sin(a) * dist,
      hp: 30, speed: 62 + rng() * 22,
      atkCd: 0, kx: 0, ky: 0,
      wob: rng() * Math.PI * 2,
      dead: false,
    });
  }
}

function campfireLightRadius(state, x, y) {
  for (const b of state.buildings) {
    if (b.type === 'campfire' && Math.hypot(b.x - x, b.y - y) < 215) return true;
  }
  return false;
}

export function updateWraiths(state, dt) {
  const p = state.player;
  for (const w of state.wraiths) {
    if (w.dead) continue;
    w.atkCd = Math.max(0, w.atkCd - dt);
    w.wob += dt * 2;
    // Knockback meluruh
    w.x += w.kx * dt; w.y += w.ky * dt;
    w.kx *= Math.pow(0.02, dt); w.ky *= Math.pow(0.02, dt);
    const dx = p.x - w.x, dy = p.y - w.y;
    const dist = Math.hypot(dx, dy) || 1;
    const inLight = campfireLightRadius(state, w.x, w.y);
    if (inLight) {
      // Wraith tidak masuk radius cahaya — mundur ke tepi
      w.x -= (dx / dist) * w.speed * 0.8 * dt;
      w.y -= (dy / dist) * w.speed * 0.8 * dt;
    } else if (dist > 46) {
      w.x += (dx / dist) * w.speed * dt;
      w.y += (dy / dist) * w.speed * dt;
    } else if (w.atkCd <= 0) {
      // Serang jarak dekat
      w.atkCd = 1.3;
      state.health = Math.max(0, state.health - 12);
      addFloater(state, p.x, p.y - 46, '-12', '#ff3b3b');
      sfx.hurt();
      if (state.health <= 0 && !state.over) {
        state.over = true;
        state.overReason = 'Kamu disergap Ash Wraith di kegelapan.';
        sfx.lose();
      }
    }
  }
  state.wraiths = state.wraiths.filter((w) => !w.dead);
}

// Saat fajar: Wraith yang tersisa larut jadi abu
export function dissolveWraiths(state) {
  for (const w of state.wraiths) {
    addFloater(state, w.x, w.y - 30, 'Wraith larut...', '#c9b8ff');
  }
  state.wraiths = [];
}
