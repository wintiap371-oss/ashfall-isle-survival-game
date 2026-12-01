// craft.js — the 8 crafting recipes of ASHFALL ISLE v3.
import { addBuilding } from './world.js';
// Each recipe names its cost in the 6 resources, what it makes, and a
// one-line description for the craft panel. Buildings are placed in the
// world; gear equips on the player; consumables stack in the inventory.
//
//   1 Campfire   5 wood + 3 stone   building (max 3): light + safe radius
//   2 Shelter    8 wood + 2 stone   building (max 2): heals nearby
//   3 Torch      2 wood + 1 berry   gear: small light that follows you
//   4 Spear      3 wood + 2 flint   weapon: longer reach, more damage
//   5 Wooden Wall 4 wood + 1 stone  building (max 6): blocks enemies
//   6 Berry Stew 3 berry + 1 herb   consumable: hunger +50
//   7 Bandage    2 fiber + 1 herb   consumable: health +30
//   8 Big Torch  4 wood + 2 flint + 1 berry  gear: big light, slows foes
export const RECIPES = [
  {
    id: 'campfire',
    key: '1',
    name: 'Campfire',
    cost: { wood: 5, stone: 3 },
    kind: 'building',
    max: 3,
    desc: 'Warm light. Enemies will not enter its glow.',
  },
  {
    id: 'shelter',
    key: '2',
    name: 'Shelter',
    cost: { wood: 8, stone: 2 },
    kind: 'building',
    max: 2,
    desc: 'A wooden lean-to. Standing near it heals +2 HP/s.',
  },
  {
    id: 'torch',
    key: '3',
    name: 'Torch',
    cost: { wood: 2, berry: 1 },
    kind: 'gear',
    max: 1,
    desc: 'A small flame that follows you into the dark.',
  },
  {
    id: 'spear',
    key: '4',
    name: 'Spear',
    cost: { wood: 3, flint: 2 },
    kind: 'weapon',
    max: 1,
    desc: 'Long reach and heavy hits: 20 damage at 95 range.',
  },
  {
    id: 'wall',
    key: '5',
    name: 'Wooden Wall',
    cost: { wood: 4, stone: 1 },
    kind: 'building',
    max: 6,
    desc: 'A sturdy barricade. Blocks wraiths and wolves.',
  },
  {
    id: 'stew',
    key: '6',
    name: 'Berry Stew',
    cost: { berry: 3, herb: 1 },
    kind: 'consumable',
    max: 99,
    desc: 'A warm meal. Restores 50 hunger (press G to eat).',
  },
  {
    id: 'bandage',
    key: '7',
    name: 'Bandage',
    cost: { fiber: 2, herb: 1 },
    kind: 'consumable',
    max: 99,
    desc: 'Herb dressing. Restores 30 health (press H to use).',
  },
  {
    id: 'bigtorch',
    key: '8',
    name: 'Big Torch',
    cost: { wood: 4, flint: 2, berry: 1 },
    kind: 'gear',
    max: 1,
    desc: 'A great flame: wide light that slows nearby foes.',
  },
];

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

export function recipeByKey(key) {
  return RECIPES.find((r) => r.key === key);
}

// Can the player afford this recipe right now? Returns a missing
// resource name, or null when everything is covered.
export function missingCost(inv, recipe) {
  for (const [res, n] of Object.entries(recipe.cost)) {
    if ((inv[res] || 0) < n) return res;
  }
  return null;
}

// How many of this recipe's product the player already has / built.
export function ownedCount(state, recipe) {
  if (recipe.kind === 'building') {
    let n = 0;
    for (const b of state.world.buildings) if (b.kind === recipe.id) n++;
    return n;
  }
  if (recipe.id === 'torch') return state.player.torch === 'torch' ? 1 : 0;
  if (recipe.id === 'bigtorch') return state.player.torch === 'bigtorch' ? 1 : 0;
  if (recipe.id === 'spear') return state.player.spear ? 1 : 0;
  if (recipe.id === 'stew') return state.player.stew;
  if (recipe.id === 'bandage') return state.player.bandage;
  return 0;
}

// Is this recipe craftable right now (affordable and under its cap)?
export function canCraft(state, recipe) {
  if (ownedCount(state, recipe) >= recipe.max) return false;
  if (recipe.id === 'torch' && state.player.torch === 'bigtorch') return false;
  return missingCost(state.player, recipe) === null;
}

// Pay the cost and apply the recipe. Returns a short result string for
// the toast, or null when the craft is not possible.
export function applyCraft(state, recipe) {
  if (!canCraft(state, recipe)) return null;
  const p = state.player;
  for (const [res, n] of Object.entries(recipe.cost)) p[res] -= n;
  if (recipe.kind === 'building') {
    // Place it just in front of the player, clamped inside the island.
    const px = Math.max(40, Math.min(2560, p.x + Math.cos(p.face) * 46));
    const py = Math.max(40, Math.min(1760, p.y + Math.sin(p.face) * 46));
    addBuilding(state.world, recipe.id, px, py);
    state.stats.built++;
    if (recipe.id === 'campfire') state.stats.campfires++;
    if (recipe.id === 'shelter') state.stats.shelters++;
    return `${recipe.name} built!`;
  }
  if (recipe.id === 'torch') {
    p.torch = 'torch';
    state.stats.crafted++;
    return 'Torch lit — the dark feels smaller now.';
  }
  if (recipe.id === 'bigtorch') {
    p.torch = 'bigtorch';
    state.stats.crafted++;
    return 'Big Torch lit — a wide ring of firelight!';
  }
  if (recipe.id === 'spear') {
    p.spear = true;
    state.stats.crafted++;
    state.stats.spears++;
    return 'Spear crafted — reach further, hit harder!';
  }
  if (recipe.id === 'stew') {
    p.stew++;
    state.stats.crafted++;
    return 'Berry Stew cooked (+1). Press G to eat.';
  }
  if (recipe.id === 'bandage') {
    p.bandage++;
    state.stats.crafted++;
    return 'Bandage ready (+1). Press H to use.';
  }
  return null;
}
