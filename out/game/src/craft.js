// craft.js — resep craft + bangunan (api unggun, shelter, obor).
import { setMsg } from './player.js';
import { sfx } from './audio.js';

export const RECIPES = [
  { key: '1', id: 'campfire', name: 'Api Unggun', cost: { wood: 5, stone: 3 }, desc: 'Cahaya aman — Wraith tak berani masuk. Max 3.' },
  { key: '2', id: 'shelter', name: 'Shelter', cost: { wood: 8, stone: 2 }, desc: 'Berdiri di dekatnya: Health +2/detik.' },
  { key: '3', id: 'torch', name: 'Obor', cost: { wood: 2, berry: 1 }, desc: 'Cahaya kecil mengikuti pemain.' },
];

export function canAfford(state, recipe) {
  for (const [k, v] of Object.entries(recipe.cost)) {
    if ((state.inv[k] || 0) < v) return false;
  }
  return true;
}

export function craft(state, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  if (recipe.id === 'campfire') {
    const n = state.buildings.filter((b) => b.type === 'campfire').length;
    if (n >= 3) { setMsg(state, 'Api Unggun sudah maksimal (3).'); return false; }
  }
  if (!canAfford(state, recipe)) {
    setMsg(state, `Bahan kurang untuk ${recipe.name}!`);
    return false;
  }
  for (const [k, v] of Object.entries(recipe.cost)) state.inv[k] -= v;
  const p = state.player;
  if (recipe.id === 'torch') {
    state.inv.torch += 1;
    state.player.torch = true;
    setMsg(state, 'Obor dibuat! Cahayamu menyala.');
  } else {
    // Bangun di depan pemain, sedikit menjauh supaya tidak menumpuk
    const a = Math.atan2(p.fy, p.fx);
    const dist = recipe.id === 'campfire' ? 95 : 120;
    state.buildings.push({
      type: recipe.id,
      x: p.x + Math.cos(a) * dist,
      y: p.y + Math.sin(a) * dist,
      born: state.time,
    });
    setMsg(state, `${recipe.name} dibangun!`);
  }
  state.score += 10;
  sfx.craft();
  return true;
}

export function nearCampfire(state) {
  const p = state.player;
  return state.buildings.some((b) => b.type === 'campfire' && Math.hypot(b.x - p.x, b.y - p.y) < 215);
}
