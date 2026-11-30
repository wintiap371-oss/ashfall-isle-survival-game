// player.js — gerak, serang (ayun obor), gather, makan berry.
import { nearestResource, resourceLabel, WORLD_W, WORLD_H, ISLAND } from './world.js';
import { sfx } from './audio.js';

export function createPlayer() {
  return {
    x: ISLAND.x, y: ISLAND.y + 40,
    fx: 1, fy: 0, // arah hadap
    speed: 190,
    swing: 0,      // sisa waktu animasi ayunan
    swingCd: 0,    // cooldown serang
    moving: false,
    bob: 0,
    torch: true,
  };
}

export function addFloater(state, x, y, txt, color) {
  state.floaters.push({ x, y, txt, color, t: 0, life: 1.1 });
}

export function updatePlayer(state, dt, mv) {
  const p = state.player;
  p.swing = Math.max(0, p.swing - dt);
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.moving = mv.x !== 0 || mv.y !== 0;
  if (p.moving) {
    p.fx = mv.x; p.fy = mv.y;
    const len = Math.hypot(p.fx, p.fy) || 1;
    p.fx /= len; p.fy /= len;
    p.x += mv.x * p.speed * dt;
    p.y += mv.y * p.speed * dt;
    p.bob += dt * 10;
  }
  // Batasi di dalam pulau (elips)
  const dx = (p.x - ISLAND.x) / ISLAND.rx;
  const dy = (p.y - ISLAND.y) / ISLAND.ry;
  const d = Math.hypot(dx, dy);
  if (d > 0.97) {
    p.x = ISLAND.x + (dx / d) * ISLAND.rx * 0.97;
    p.y = ISLAND.y + (dy / d) * ISLAND.ry * 0.97;
  }
  p.x = Math.max(40, Math.min(WORLD_W - 40, p.x));
  p.y = Math.max(40, Math.min(WORLD_H - 40, p.y));
}

export function attack(state) {
  const p = state.player;
  if (p.swingCd > 0 || state.over || state.won) return;
  p.swing = 0.28;
  p.swingCd = 0.42;
  sfx.swing();
  const range = 95;
  const hitArc = 1.9; // radian
  for (const w of state.wraiths) {
    const dx = w.x - p.x, dy = w.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > range + 18) continue;
    const ang = Math.atan2(dy, dx);
    const fa = Math.atan2(p.fy, p.fx);
    let diff = Math.abs(ang - fa);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > hitArc / 2 && dist > 30) continue;
    w.hp -= 10;
    w.kx = dx / (dist || 1) * 160; w.ky = dy / (dist || 1) * 160; // knockback
    addFloater(state, w.x, w.y - 34, '-10', '#ffd23f');
    sfx.hit();
    if (w.hp <= 0) killWraith(state, w);
  }
}

export function killWraith(state, w) {
  w.dead = true;
  state.kills++;
  state.inv.berry += 1;
  state.score += 25;
  addFloater(state, w.x, w.y - 52, '+1 Berry', '#ff5a5a');
  sfx.wraithDie();
}

export function tryGather(state) {
  const p = state.player;
  const r = nearestResource(state, p.x, p.y, 85);
  if (!r) return false;
  r.alive = false;
  r.respawn = 30;
  let gain = 0, label = '';
  if (r.type === 'tree') { state.inv.wood += 2; gain = 2; label = 'Kayu'; }
  else if (r.type === 'rock') { state.inv.stone += 2; gain = 2; label = 'Batu'; }
  else { state.inv.berry += 3; gain = 3; label = 'Berry'; }
  state.gathered++;
  state.score += 5;
  addFloater(state, r.x, r.y - 30, `+${gain} ${label}`, '#ffe9a8');
  sfx.pickup();
  return true;
}

export function eatBerry(state) {
  if (state.inv.berry <= 0) { setMsg(state, 'Tidak ada Berry! Kumpulkan dari semak.'); return false; }
  if (state.hunger >= 100) { setMsg(state, 'Lapar sudah penuh.'); return false; }
  state.inv.berry -= 1;
  state.hunger = Math.min(100, state.hunger + 25);
  addFloater(state, state.player.x, state.player.y - 44, '+25 Lapar', '#ff9f43');
  sfx.eat();
  return true;
}

export function setMsg(state, txt) {
  state.msg = txt; state.msgT = 3;
}

export function updateVitals(state, dt) {
  // Lapar turun lebih cepat di malam hari
  const night = state.dayTime >= 75;
  state.hunger = Math.max(0, state.hunger - (night ? 2 : 1) * dt);
  const nearShelter = state.buildings.some(
    (b) => b.type === 'shelter' && Math.hypot(b.x - state.player.x, b.y - state.player.y) < 130
  );
  if (state.hunger <= 0) {
    state.health = Math.max(0, state.health - 2 * dt);
  } else {
    if (state.hunger > 70) state.health = Math.min(100, state.health + 1 * dt);
    if (nearShelter) state.health = Math.min(100, state.health + 2 * dt);
  }
  if (state.health <= 0 && !state.over) {
    state.over = true;
    state.overReason = 'Kesehatanmu habis di Ashfall Isle.';
    sfx.lose();
  }
}
