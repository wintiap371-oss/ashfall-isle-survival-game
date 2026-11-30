// world.js — pulau vulkanik, resource (pohon/batu/semak), respawn.
import { mulberry32, randRange } from './random.js';

export const WORLD_W = 2400;
export const WORLD_H = 1800;
export const ISLAND = { x: 1200, y: 900, rx: 1050, ry: 780 };

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const resources = [];
  const patches = [];
  // Bercak tanah untuk tekstur (posisi tetap dari seed)
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng());
    patches.push({
      x: ISLAND.x + Math.cos(a) * r * ISLAND.rx * 0.96,
      y: ISLAND.y + Math.sin(a) * r * ISLAND.ry * 0.96,
      rx: randRange(rng, 30, 110),
      ry: randRange(rng, 20, 70),
      shade: rng(),
    });
  }
  // Resource tersebar di pulau
  const defs = [
    { type: 'tree', n: 70 },
    { type: 'rock', n: 45 },
    { type: 'bush', n: 38 },
  ];
  for (const d of defs) {
    let placed = 0;
    let guard = 0;
    while (placed < d.n && guard++ < 2000) {
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(rng());
      const x = ISLAND.x + Math.cos(a) * r * ISLAND.rx * 0.94;
      const y = ISLAND.y + Math.sin(a) * r * ISLAND.ry * 0.94;
      if (Math.hypot(x - ISLAND.x, y - ISLAND.y) < 150) continue; // area spawn bersih
      let ok = true;
      for (const res of resources) {
        if (Math.hypot(res.x - x, res.y - y) < 70) { ok = false; break; }
      }
      if (!ok) continue;
      resources.push({ type: d.type, x, y, alive: true, respawn: 0, wob: rng() * Math.PI * 2 });
      placed++;
    }
  }
  return { seed, resources, patches };
}

export function updateWorld(state, dt) {
  for (const r of state.world.resources) {
    if (!r.alive) {
      r.respawn -= dt;
      if (r.respawn <= 0) { r.alive = true; r.respawn = 0; }
    }
  }
}

// Resource hidup terdekat dalam jangkauan gather
export function nearestResource(state, x, y, range) {
  let best = null;
  let bestD = range;
  for (const r of state.world.resources) {
    if (!r.alive) continue;
    const d = Math.hypot(r.x - x, r.y - y);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}

export function resourceLabel(type) {
  return type === 'tree' ? 'Kayu' : type === 'rock' ? 'Batu' : 'Berry';
}
