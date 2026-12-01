// crafting.js — resep craft, makan berry, dan menu craft.
// Trade-off resource: kayu untuk api/shelter, batu untuk pertahanan, berry untuk lapar.

import { hasResources, spendResources } from './inventory.js';

export const CRAFT_RECIPES = [
  { key: '1', id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, desc: 'Safe zone — Wraiths cannot enter. Max 3.' },
  { key: '2', id: 'shelter', name: 'Shelter', cost: { wood: 8, stone: 2 }, desc: 'Regen Health. Craft again to upgrade.' },
  { key: '3', id: 'torch', name: 'Torch', cost: { wood: 2, berry: 1 }, desc: 'Light follows player, repels Wraiths.' },
  { key: '4', id: 'eat', name: 'Eat Berry', cost: { berry: 1 }, desc: 'Restores 25 Hunger.' },
  { key: '5', id: 'feed', name: 'Feed Firewood', cost: { wood: 2 }, desc: 'Campfire fuel +40.' }
];

export function craftRecipe(state, recipeId) {
  if (state.over) return false;
  const recipe = CRAFT_RECIPES.find(r => r.id === recipeId);
  if (!recipe) return false;
  if (recipeId === 'eat') {
    if (!spendResources(state, recipe.cost)) return false;
    state.hunger = Math.min(100, state.hunger + 25);
    state.floats.push({ x: state.player.x, y: state.player.y - 52, text: '+25 Hunger', color: '#7dff8a', t: 0, life: 1.1, size: 19 });
    return true;
  }
  if (recipeId === 'feed') {
    if (!spendResources(state, recipe.cost)) return false;
    let best = null, bestD = 1e9;
    for (const b of state.buildings) {
      if (b.kind !== 'campfire') continue;
      const d = Math.hypot(b.x - state.player.x, b.y - state.player.y);
      if (d < bestD) { bestD = d; best = b; }
    }
    if (!best) { state.inv.wood += 2; return false; }
    best.fuel = Math.min(100, best.fuel + 40);
    state.floats.push({ x: best.x, y: best.y - 60, text: 'Fire burning again!', color: '#ffb347', t: 0, life: 1.1, size: 18 });
    return true;
  }
  if (!hasResources(state, recipe.cost)) return false;
  if (recipeId === 'campfire') {
    const count = state.buildings.filter(b => b.kind === 'campfire').length;
    if (count >= 3) return false;
    spendResources(state, recipe.cost);
    const a = Math.random() * Math.PI * 2;
    state.buildings.push({
      kind: 'campfire', x: state.player.x + Math.cos(a) * 90, y: state.player.y + Math.sin(a) * 70,
      fuel: 100, safeRadius: 215, seed: Math.random() * 10
    });
    state.floats.push({ x: state.player.x, y: state.player.y - 52, text: 'Campfire built!', color: '#ffb347', t: 0, life: 1.2, size: 19 });
    return true;
  }
  if (recipeId === 'shelter') {
    // Craft di dekat shelter yang ada = perkuat (level naik, regen makin cepat).
    let near = null;
    for (const b of state.buildings) {
      if (b.kind === 'shelter' && Math.hypot(b.x - state.player.x, b.y - state.player.y) < 200) { near = b; break; }
    }
    spendResources(state, recipe.cost);
    if (near && near.kind === 'shelter') {
      near.level = Math.min(3, near.level + 1);
      state.floats.push({ x: near.x, y: near.y - 80, text: `Shelter upgraded Lv.${near.level}!`, color: '#7dff8a', t: 0, life: 1.2, size: 18 });
    } else {
      const a = Math.random() * Math.PI * 2;
      state.buildings.push({
        kind: 'shelter', x: state.player.x + Math.cos(a) * 120, y: state.player.y + Math.sin(a) * 90,
        level: 1, seed: Math.random() * 10
      });
      state.floats.push({ x: state.player.x, y: state.player.y - 52, text: 'Shelter built!', color: '#7dff8a', t: 0, life: 1.2, size: 19 });
    }
    return true;
  }
  if (recipeId === 'torch') {
    spendResources(state, recipe.cost);
    state.player.torchOn = true;
    state.player.torchFuel = 100;
    state.inv.torch += 1;
    state.floats.push({ x: state.player.x, y: state.player.y - 52, text: 'Torch lit!', color: '#ffd76a', t: 0, life: 1.1, size: 19 });
    return true;
  }
  return false;
}

export function gatherNearestNode(state) {
  const p = state.player;
  if (state.over || p.gatherT > 0) return false;
  let best = null, bestD = 78;
  for (const n of state.world.nodes) {
    if (n.amount <= 0) continue;
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  if (!best) return false;
  p.gatherT = 0.5;
  best.amount -= 1;
  if (best.amount <= 0) best.respawnT = 30;
  const label = best.kind === 'tree' ? 'Wood' : best.kind === 'rock' ? 'Stone' : 'Berry';
  const kind = best.kind === 'tree' ? 'wood' : best.kind === 'rock' ? 'stone' : 'berry';
  const gain = best.kind === 'bush' ? 3 : 2;
  state.inv[kind] = (state.inv[kind] || 0) + gain;
  state.gathered += gain;
  state.score += gain * 2;
  state.floats.push({ x: best.x, y: best.y - 40, text: `+${gain} ${label}`, color: '#ffd76a', t: 0, life: 1.1, size: 19 });
  return true;
}
