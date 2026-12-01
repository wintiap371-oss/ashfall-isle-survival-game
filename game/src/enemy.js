// enemy.js — the three night threats of ASHFALL ISLE v3.
//   Ash Wraith: slow shadow, HP 30, hits for 12. Afraid of campfire light.
//   Ember Bat:  fast flyer, HP 15, hits for 6. Ignores walls, circles a big torch.
//   Cinder Wolf: fast hunter, HP 50, hits for 16. Charges from a distance.
// Wraiths and wolves will not step into a campfire's glow; walls block
// wraiths and wolves but not bats. A big torch slows every foe nearby.
import { makeRng } from './random.js';
import { WORLD_W, WORLD_H, collideWalls, insideCampfireLight } from './world.js';

export const ENEMY_STATS = {
  wraith: { hp: 30, speed: 55, dmg: 12, r: 20, attackCd: 1.1, reach: 30 },
  bat: { hp: 15, speed: 95, dmg: 6, r: 14, attackCd: 0.9, reach: 26 },
  wolf: { hp: 50, speed: 85, dmg: 16, r: 22, attackCd: 1.2, reach: 34 },
};
export const ENEMY_DROP = { wraith: 'berry', bat: 'fiber', wolf: 'flint' };

// How many of each kind rise on a given night (night 1, 2, 3, ...).
export function nightSpawnCounts(night) {
  return {
    wraith: Math.min(2 + (night - 1) * 2, 8),
    bat: night >= 1 ? Math.min(2 + (night - 1), 4) : 0,
    wolf: night >= 2 ? Math.min(night - 1, 3) : 0,
  };
}

export function createEnemy(kind, x, y) {
  const s = ENEMY_STATS[kind];
  return {
    kind,
    x,
    y,
    hp: s.hp,
    maxHp: s.hp,
    speed: s.speed,
    dmg: s.dmg,
    r: s.r,
    attackCd: 0,
    // Bat swoop / wolf charge state machine.
    mode: 'chase',
    modeT: 0,
    vx: 0,
    vy: 0,
    // Animation clock.
    t: Math.random() * 10,
    flash: 0, // white flash timer after being hit
  };
}

// Rise a night's worth of enemies at the fog's edge, around the player.
export function spawnNightEnemies(state, night) {
  const rng = makeRng(9000 + night * 131);
  const counts = nightSpawnCounts(night);
  const p = state.player;
  for (const [kind, count] of Object.entries(counts)) {
    for (let i = 0; i < count; i++) {
      const ang = rng.range(0, Math.PI * 2);
      const dist = rng.range(520, 720);
      let x = p.x + Math.cos(ang) * dist;
      let y = p.y + Math.sin(ang) * dist;
      x = Math.max(60, Math.min(WORLD_W - 60, x));
      y = Math.max(60, Math.min(WORLD_H - 60, y));
      state.enemies.push(createEnemy(kind, x, y));
    }
  }
  state.toasts.push(
    `Night ${night}: ${counts.wraith} wraiths${counts.bat ? `, ${counts.bat} ember bats` : ''}${counts.wolf ? `, ${counts.wolf} cinder wolves` : ''} rise from the fog!`,
  );
}

// One step of enemy AI. Returns 'player-hit' when an enemy lands a blow.
export function updateEnemies(state, dt) {
  const p = state.player;
  const world = state.world;
  let hitPlayer = false;
  for (const e of state.enemies) {
    e.t += dt;
    if (e.flash > 0) e.flash -= dt;
    if (e.attackCd > 0) e.attackCd -= dt;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    // A big torch dazzles foes that get close: they slow by 30%.
    let speed = e.speed;
    if (p.torch === 'bigtorch' && dist < 150) speed *= 0.7;

    if (e.kind === 'bat') {
      // Bats circle a big torch instead of diving into its light.
      if (p.torch === 'bigtorch' && dist < 140) {
        e.mode = 'circle';
      } else if (e.mode === 'circle' && dist > 200) {
        e.mode = 'chase';
      }
      if (e.mode === 'circle') {
        const ang = Math.atan2(dy, dx) + Math.PI / 2;
        e.x += Math.cos(ang) * speed * dt;
        e.y += Math.sin(ang) * speed * dt;
      } else if (e.mode === 'swoop') {
        e.modeT -= dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.modeT <= 0) e.mode = 'chase';
      } else {
        // Chase with a wobble; swoop when close.
        e.x += (dx / dist) * speed * dt + Math.sin(e.t * 6) * 30 * dt;
        e.y += (dy / dist) * speed * dt + Math.cos(e.t * 5) * 30 * dt;
        if (dist < 240) {
          e.mode = 'swoop';
          e.modeT = 0.45;
          e.vx = (dx / dist) * 200;
          e.vy = (dy / dist) * 200;
        }
      }
      // Bats fly over walls: no wall collision.
    } else {
      // Wraiths and wolves walk; a charge for the wolf.
      if (e.kind === 'wolf' && e.mode === 'charge') {
        e.modeT -= dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.modeT <= 0) e.mode = 'chase';
      } else {
        e.x += (dx / dist) * speed * dt;
        e.y += (dy / dist) * speed * dt;
        if (e.kind === 'wolf' && dist < 280 && dist > 120) {
          e.mode = 'charge';
          e.modeT = 0.4;
          e.vx = (dx / dist) * 210;
          e.vy = (dy / dist) * 210;
        }
      }
      // Walls block walkers.
      const fixed = collideWalls(world, e.x, e.y, e.r);
      e.x = fixed[0];
      e.y = fixed[1];
      // Campfire light is a wall of fire: step back out of its glow.
      if (insideCampfireLight(world, e.x, e.y)) {
        for (const b of world.buildings) {
          if (b.kind !== 'campfire') continue;
          const bx = e.x - b.x;
          const by = e.y - b.y;
          const bd = Math.hypot(bx, by) || 1;
          if (bd < 175) {
            e.x = b.x + (bx / bd) * 176;
            e.y = b.y + (by / bd) * 176;
          }
        }
      }
    }
    // Keep inside the world.
    e.x = Math.max(30, Math.min(WORLD_W - 30, e.x));
    e.y = Math.max(30, Math.min(WORLD_H - 30, e.y));

    // Melee attack on the player.
    const reach = ENEMY_STATS[e.kind].reach;
    if (dist < reach + 16 && e.attackCd <= 0) {
      e.attackCd = ENEMY_STATS[e.kind].attackCd;
      p.hp -= e.dmg;
      hitPlayer = true;
      state.floats.push({
        x: p.x,
        y: p.y - 30,
        text: `-${e.dmg}`,
        color: '#ff5a4e',
        t: 0,
        life: 1,
      });
    }
  }
  return hitPlayer;
}

// Damage one enemy. Returns true when it dies. A hit also shoves the
// creature back a little, so swings read instantly.
export function damageEnemy(state, e, dmg) {
  e.hp -= dmg;
  e.flash = 0.12;
  const p = state.player;
  const dx = e.x - p.x;
  const dy = e.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  e.x += (dx / d) * 12;
  e.y += (dy / d) * 12;
  state.floats.push({
    x: e.x,
    y: e.y - 24,
    text: `-${dmg}`,
    color: '#ffd94a',
    t: 0,
    life: 0.9,
  });
  if (e.hp > 0) return false;
  // It bursts into embers and drops a resource.
  const drop = ENEMY_DROP[e.kind];
  state.pickups.push({
    kind: drop,
    x: e.x,
    y: e.y,
    vx: (Math.random() - 0.5) * 40,
    vy: (Math.random() - 0.5) * 40,
    t: 0,
  });
  state.stats.kills++;
  if (e.kind === 'wraith') state.stats.wraithKills++;
  return true;
}

// Remove dead enemies from the list (called after damage is applied).
export function sweepDeadEnemies(state) {
  state.enemies = state.enemies.filter((e) => e.hp > 0);
}
