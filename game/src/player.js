// player.js — the castaway: movement, torch/spear attacks, gathering,
// eating and crafting. The player carries the 6 resources plus the two
// consumables (stew, bandage) and the gear (torch, spear).
import { WORLD_W, WORLD_H, nearestNode, NODE_LABEL, NODE_INV, NODE_RESPAWN, collideWalls } from './world.js';
import { recipeByKey, applyCraft } from './craft.js';
import { damageEnemy, sweepDeadEnemies } from './enemy.js';

export const PLAYER_SPEED = 175;
export const GATHER_REACH = 78;

export function createPlayer() {
  return {
    x: WORLD_W / 2,
    y: WORLD_H / 2,
    hp: 100,
    maxHp: 100,
    hunger: 100,
    maxHunger: 100,
    // The 6 resources.
    wood: 0,
    stone: 0,
    berry: 0,
    fiber: 0,
    flint: 0,
    herb: 0,
    // Consumables and gear.
    stew: 0,
    bandage: 0,
    torch: 'none', // 'none' | 'torch' | 'bigtorch'
    spear: false,
    // Facing angle (radians) and the swing animation timer.
    face: -Math.PI / 2,
    swing: 0,
    swingT: 0,
    moving: false,
    stepT: 0,
  };
}

// Attack reach and damage depend on the weapon in hand.
export function weaponStats(p) {
  return p.spear ? { range: 95, dmg: 20 } : { range: 58, dmg: 10 };
}

// One frame of player action. `input` is the createInput() handle,
// `hud` carries the craft panel's open/closed state.
export function updatePlayer(state, input, dt) {
  const p = state.player;
  if (state.status !== 'playing') return;

  // --- Movement (WASD / arrows) -------------------------------------
  let mx = 0;
  let my = 0;
  if (input.down('KeyW') || input.down('ArrowUp')) my -= 1;
  if (input.down('KeyS') || input.down('ArrowDown')) my += 1;
  if (input.down('KeyA') || input.down('ArrowLeft')) mx -= 1;
  if (input.down('KeyD') || input.down('ArrowRight')) mx += 1;
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) {
    const len = Math.hypot(mx, my);
    p.x += (mx / len) * PLAYER_SPEED * dt;
    p.y += (my / len) * PLAYER_SPEED * dt;
    p.face = Math.atan2(my, mx);
    p.stepT += dt;
  }
  // The mouse aims the swing: face the cursor when it moves.
  const cam = state.camera;
  const wx = cam.x + input.mouse.x;
  const wy = cam.y + input.mouse.y;
  if (input.mouse.over && Math.hypot(wx - p.x, wy - p.y) > 60) {
    p.face = Math.atan2(wy - p.y, wx - p.x);
  }
  // Walls and the island edge stop the player.
  const fixed = collideWalls(state.world, p.x, p.y, 18);
  p.x = fixed[0];
  p.y = fixed[1];
  p.x = Math.max(24, Math.min(WORLD_W - 24, p.x));
  p.y = Math.max(24, Math.min(WORLD_H - 24, p.y));

  // --- Attack (Space or click) --------------------------------------
  // Read the click first so a pending click is never eaten by the Space check.
  const clicked = input.consumeClick();
  if (p.swingT > 0) p.swingT -= dt;
  if ((input.pressed('Space') || clicked) && p.swingT <= 0) {
    p.swing = 1;
    p.swingT = 0.32;
    const w = weaponStats(p);
    let hitAny = false;
    for (const e of state.enemies) {
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d > w.range + e.r) continue;
      const ang = Math.atan2(e.y - p.y, e.x - p.x);
      let diff = Math.abs(ang - p.face);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > 1.15) continue; // outside the swing arc
      hitAny = true;
      damageEnemy(state, e, w.dmg);
    }
    sweepDeadEnemies(state);
    state.sfx.swing();
    if (hitAny) state.sfx.hit();
  }
  if (p.swing > 0) p.swing = Math.max(0, p.swing - dt / 0.32);

  // --- Gather (E) ----------------------------------------------------
  if (input.pressed('KeyE')) {
    const node = nearestNode(state.world, p.x, p.y, GATHER_REACH);
    if (node) {
      const inv = NODE_INV[node.kind];
      p[inv] += node.amount;
      node.regrow = NODE_RESPAWN[node.kind];
      state.stats.gathered += node.amount;
      if (inv === 'wood') state.stats.woodGathered += node.amount;
      state.floats.push({
        x: node.x,
        y: node.y - 26,
        text: `+${node.amount} ${NODE_LABEL[node.kind]}`,
        color: '#ffe9a8',
        t: 0,
        life: 1,
      });
      state.sfx.pickup();
    }
  }

  // --- Eat and heal ---------------------------------------------------
  if (input.pressed('KeyF') && p.berry > 0 && p.hunger < p.maxHunger) {
    p.berry--;
    p.hunger = Math.min(p.maxHunger, p.hunger + 25);
    state.sfx.eat();
    state.floats.push({ x: p.x, y: p.y - 30, text: '+25 Hunger', color: '#ffb347', t: 0, life: 1 });
  }
  if (input.pressed('KeyG') && p.stew > 0 && p.hunger < p.maxHunger) {
    p.stew--;
    p.hunger = Math.min(p.maxHunger, p.hunger + 50);
    state.sfx.eat();
    state.floats.push({ x: p.x, y: p.y - 30, text: '+50 Hunger', color: '#ffb347', t: 0, life: 1 });
  }
  if (input.pressed('KeyH') && p.bandage > 0 && p.hp < p.maxHp) {
    p.bandage--;
    p.hp = Math.min(p.maxHp, p.hp + 30);
    state.sfx.eat();
    state.floats.push({ x: p.x, y: p.y - 30, text: '+30 Health', color: '#7ddc7d', t: 0, life: 1 });
  }

  // --- Craft (keys 1-8, or the panel buttons) ------------------------
  for (let k = 1; k <= 8; k++) {
    if (input.pressed(`Digit${k}`)) {
      const recipe = recipeByKey(String(k));
      const msg = applyCraft(state, recipe);
      if (msg) {
        state.toasts.push(msg);
        state.sfx.craft();
      } else {
        state.toasts.push(`Cannot craft ${recipe.name} yet — check the cost.`);
      }
    }
  }

  // --- Pick up drops lying on the ground ------------------------------
  for (const pk of state.pickups) {
    if (Math.hypot(pk.x - p.x, pk.y - p.y) < 30) {
      p[pk.kind]++;
      pk.taken = true;
      state.floats.push({ x: pk.x, y: pk.y - 20, text: `+1 ${pk.kind}`, color: '#ffe9a8', t: 0, life: 0.9 });
      state.sfx.pickup();
    }
  }
  state.pickups = state.pickups.filter((pk) => !pk.taken && pk.t < 25);
}
