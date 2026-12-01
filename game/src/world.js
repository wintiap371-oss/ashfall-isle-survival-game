// world.js — the volcanic island: resource nodes, buildings and the
// ground they stand on. The island is a fixed-size world (2600 x 1800)
// grown once from a seed, so every playthrough starts on the same
// island and the screenshot scenes are reproducible.
//
// Resources (6 kinds):
//   tree     -> Wood  (+2)   rock    -> Stone (+2)
//   bush     -> Berry (+3)   grass   -> Fiber (+2)
//   boulder  -> Flint (+2)   herb    -> Herbs (+2, glows at night)
import { makeRng } from './random.js';

export const WORLD_W = 2600;
export const WORLD_H = 1800;
export const NODE_YIELD = { tree: 2, rock: 2, bush: 3, grass: 2, boulder: 2, herb: 2 };
export const NODE_LABEL = {
  tree: 'Wood',
  rock: 'Stone',
  bush: 'Berry',
  grass: 'Fiber',
  boulder: 'Flint',
  herb: 'Herbs',
};
export const NODE_INV = {
  tree: 'wood',
  rock: 'stone',
  bush: 'berry',
  grass: 'fiber',
  boulder: 'flint',
  herb: 'herb',
};
// Respawn delay (seconds) after a node is harvested.
export const NODE_RESPAWN = { tree: 30, rock: 30, bush: 30, grass: 24, boulder: 36, herb: 45 };

const NODE_COUNTS = { tree: 26, rock: 18, bush: 16, grass: 14, boulder: 10, herb: 10 };

export function createWorld(seed) {
  const rng = makeRng(seed);
  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;
  const nodes = [];
  // Scatter each kind, keeping a clear patch around the spawn point.
  for (const [kind, count] of Object.entries(NODE_COUNTS)) {
    for (let i = 0; i < count; i++) {
      let x = 0;
      let y = 0;
      let tries = 0;
      do {
        x = rng.range(80, WORLD_W - 80);
        y = rng.range(80, WORLD_H - 80);
        tries++;
        // Keep the spawn clearing, and keep nodes from stacking on each other.
      } while (
        tries < 20 &&
        (Math.hypot(x - cx, y - cy) < 190 ||
          nodes.some((m) => Math.hypot(m.x - x, m.y - y) < 55))
      );
      nodes.push({
        kind,
        x,
        y,
        r: kind === 'tree' ? 26 : kind === 'boulder' ? 30 : 20,
        amount: NODE_YIELD[kind],
        // 0 = ready to gather; > 0 = seconds until it regrows.
        regrow: 0,
        // A little visual variety per node.
        variant: rng.int(0, 2),
      });
    }
  }
  // Gentle ground patches (drawn as warm blotches, no gameplay effect).
  const patches = [];
  for (let i = 0; i < 46; i++) {
    patches.push({
      x: rng.range(0, WORLD_W),
      y: rng.range(0, WORLD_H),
      r: rng.range(50, 150),
      tone: rng.pick(['#8a6f52', '#7d6549', '#96805f', '#6f5b43']),
    });
  }
  return { nodes, patches, buildings: [] };
}

// The nearest gatherable node within `reach` of (x, y), or null.
export function nearestNode(world, x, y, reach) {
  let best = null;
  let bestD = reach;
  for (const n of world.nodes) {
    if (n.regrow > 0) continue;
    const d = Math.hypot(n.x - x, n.y - y) - n.r;
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

// Tick regrowth timers on harvested nodes.
export function updateWorld(world, dt) {
  for (const n of world.nodes) {
    if (n.regrow > 0) n.regrow = Math.max(0, n.regrow - dt);
  }
}

// Buildings the player has raised. A building is { kind, x, y, hp }.
//   campfire: light + safe radius, max 3.   shelter: heals nearby, max 2.
//   wall: blocks enemies, 60 HP, max 6.
export function addBuilding(world, kind, x, y) {
  const b = { kind, x, y, hp: kind === 'wall' ? 60 : 100 };
  world.buildings.push(b);
  return b;
}

export function countBuildings(world, kind) {
  let n = 0;
  for (const b of world.buildings) if (b.kind === kind) n++;
  return n;
}

// Is (x, y) inside any campfire's safe light?
export function insideCampfireLight(world, x, y) {
  for (const b of world.buildings) {
    if (b.kind !== 'campfire') continue;
    if (Math.hypot(b.x - x, b.y - y) < 175) return true;
  }
  return false;
}

// Is (x, y) close enough to a shelter to heal?
export function nearShelter(world, x, y) {
  for (const b of world.buildings) {
    if (b.kind !== 'shelter') continue;
    if (Math.hypot(b.x - x, b.y - y) < 100) return true;
  }
  return false;
}

// Push a circle (x, y, r) out of solid walls. Returns corrected [x, y].
export function collideWalls(world, x, y, r) {
  let nx = x;
  let ny = y;
  for (const b of world.buildings) {
    if (b.kind !== 'wall') continue;
    const hw = 34;
    const hh = 12;
    const cx = Math.max(b.x - hw, Math.min(nx, b.x + hw));
    const cy = Math.max(b.y - hh, Math.min(ny, b.y + hh));
    const dx = nx - cx;
    const dy = ny - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 < r * r) {
      if (d2 > 0.001) {
        const d = Math.sqrt(d2);
        nx = cx + (dx / d) * r;
        ny = cy + (dy / d) * r;
      } else {
        ny = b.y - hh - r;
      }
    }
  }
  return [nx, ny];
}
