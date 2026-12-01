// inventory.js — resource kayu/batu/berry/obor + notifikasi pickup melayang.

export function createInventory() {
  return { wood: 0, stone: 0, berry: 0, torch: 0 };
}

export function addResource(state, kind, amount, label) {
  state.inv[kind] = (state.inv[kind] || 0) + amount;
  state.gathered += amount;
  state.score += amount * 2;
  state.floats.push({
    x: state.player.x, y: state.player.y - 52,
    text: `+${amount} ${label}`, color: '#ffd76a', t: 0, life: 1.1, size: 19
  });
}

export function takeResource(state, kind, amount) {
  if ((state.inv[kind] || 0) < amount) return false;
  state.inv[kind] -= amount;
  return true;
}

export function hasResources(state, cost) {
  for (const k of Object.keys(cost)) {
    if ((state.inv[k] || 0) < cost[k]) return false;
  }
  return true;
}

export function spendResources(state, cost) {
  if (!hasResources(state, cost)) return false;
  for (const k of Object.keys(cost)) state.inv[k] -= cost[k];
  return true;
}
