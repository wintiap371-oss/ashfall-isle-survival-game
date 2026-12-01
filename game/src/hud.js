// hud.js — the DOM heads-up display: health and hunger bars, the
// clock, the 6-resource inventory, the quest log, the craft panel,
// contextual prompts and toasts. The HUD lives in index.html as static
// panels; this module fills them in from the game state every frame.
import { RECIPES, canCraft, ownedCount, missingCost } from './craft.js';
import { clockLabel } from './daynight.js';

const RES_META = [
  { key: 'wood', icon: '🪵', name: 'Wood' },
  { key: 'stone', icon: '🪨', name: 'Stone' },
  { key: 'berry', icon: '🫐', name: 'Berry' },
  { key: 'fiber', icon: '🌾', name: 'Fiber' },
  { key: 'flint', icon: '⛏️', name: 'Flint' },
  { key: 'herb', icon: '🌿', name: 'Herbs' },
  { key: 'stew', icon: '🍲', name: 'Stew' },
  { key: 'bandage', icon: '🩹', name: 'Bandage' },
];

const COST_ICON = { wood: '🪵', stone: '🪨', berry: '🫐', fiber: '🌾', flint: '⛏️', herb: '🌿' };

// Build the craft panel's buttons once from the recipe list.
export function buildCraftPanel(state) {
  const panel = document.getElementById('craft-list');
  if (!panel) return;
  panel.innerHTML = '';
  for (const r of RECIPES) {
    const btn = document.createElement('button');
    btn.className = 'craft-btn';
    btn.dataset.recipe = r.id;
    btn.addEventListener('click', () => state.craftQueue.push(r.id));
    panel.appendChild(btn);
  }
}

// Refresh every HUD element from the state. Cheap enough to run each frame.
export function updateHud(state) {
  const p = state.player;
  const $ = (id) => document.getElementById(id);

  // Health and hunger bars (top-left) with numbers.
  const hpBar = $('hp-fill');
  if (hpBar) {
    hpBar.style.width = `${Math.max(0, (p.hp / p.maxHp) * 100)}%`;
    const hpText = $('hp-text');
    if (hpText) hpText.textContent = `❤️ ${Math.ceil(p.hp)} / ${p.maxHp}`;
  }
  const huBar = $('hunger-fill');
  if (huBar) {
    huBar.style.width = `${Math.max(0, (p.hunger / p.maxHunger) * 100)}%`;
    const huText = $('hunger-text');
    if (huText) huText.textContent = `🍖 ${Math.ceil(p.hunger)} / ${p.maxHunger}`;
  }
  // Clock and score (top-center).
  const clock = $('clock');
  if (clock) clock.textContent = clockLabel(state.daynight);
  const score = $('score');
  if (score) score.textContent = `Score ${state.score}`;

  // Inventory slots (bottom bar).
  for (const m of RES_META) {
    const el = $(`inv-${m.key}`);
    if (el) el.querySelector('.inv-count').textContent = String(p[m.key] || 0);
  }
  const gear = $('gear');
  if (gear) {
    const bits = [];
    if (p.torch === 'torch') bits.push('🔥 Torch');
    if (p.torch === 'bigtorch') bits.push('🔥 Big Torch');
    if (p.spear) bits.push('🔱 Spear');
    gear.textContent = bits.length ? bits.join(' · ') : 'No gear yet — craft a torch!';
  }

  // Quest log (right side): name, progress line, checkmark when done.
  const ql = $('quest-list');
  if (ql) {
    let html = '';
    for (const q of state.quests) {
      const cls = q.done ? 'quest done' : 'quest';
      const mark = q.done ? '✅' : '○';
      html += `<div class="${cls}">${mark} <b>${q.name}</b><span>${q.progress}</span><em>Reward: ${q.rewardText}</em></div>`;
    }
    if (ql._last !== html) {
      ql.innerHTML = html;
      ql._last = html;
    }
  }

  // Craft panel: affordability, owned counts, costs.
  const panel = document.getElementById('craft-panel');
  if (panel) {
    panel.classList.toggle('open', state.craftOpen);
    for (const r of RECIPES) {
      const btn = panel.querySelector(`[data-recipe="${r.id}"]`);
      if (!btn) continue;
      const owned = ownedCount(state, r);
      const missing = missingCost(p, r);
      const cost = Object.entries(r.cost)
        .map(([res, n]) => `${COST_ICON[res]}${n}`)
        .join(' ');
      const capped = owned >= r.max || (r.id === 'torch' && p.torch === 'bigtorch');
      btn.innerHTML =
        `<span class="craft-key">${r.key}</span> <b>${r.name}</b>` +
        `<span class="craft-cost">${cost}</span>` +
        `<span class="craft-desc">${r.desc}</span>` +
        `<span class="craft-owned">${capped ? 'OWNED' : owned > 0 ? `x${owned}` : ''}</span>`;
      btn.classList.toggle('cant', !canCraft(state, r));
    }
  }

  // Contextual prompt: what E does right now.
  const prompt = $('prompt');
  if (prompt) {
    if (state.nearNode) {
      prompt.textContent = `Press E — Gather ${state.nearNodeLabel}`;
      prompt.style.opacity = '1';
    } else {
      prompt.style.opacity = '0';
    }
  }

  // Toasts: newest first, fade out after a few seconds. Entries may be
  // plain strings (from gameplay code) or { text, at } objects.
  const toastBox = $('toasts');
  if (toastBox) {
    const now = performance.now();
    state.toasts = state.toasts
      .map((t) => (typeof t === 'string' ? { text: t, at: now } : t))
      .filter((t) => now - t.at < 4200);
    let html = '';
    for (const t of state.toasts.slice(-3)) html += `<div class="toast">${t.text}</div>`;
    if (toastBox._last !== html) {
      toastBox.innerHTML = html;
      toastBox._last = html;
    }
  }

  // Win / lose overlay.
  const overlay = $('overlay');
  if (overlay) {
    if (state.status === 'won') {
      overlay.className = 'show win';
      overlay.innerHTML =
        `<h1>🏆 YOU SURVIVED!</h1><p>Three nights on Ashfall Isle — the volcano quiets, and dawn breaks warm.</p>` +
        `<p class="big">Score: ${state.score}</p>` +
        `<p>Days: ${state.daynight.day} · Foes defeated: ${state.stats.kills} · Gathered: ${state.stats.gathered}</p>` +
        `<p>Press R to play again.</p>`;
    } else if (state.status === 'lost') {
      overlay.className = 'show lose';
      overlay.innerHTML =
        `<h1>💀 THE ASH CLAIMS YOU</h1><p>The wraiths close in as your fire dies.</p>` +
        `<p class="big">Score: ${state.score}</p>` +
        `<p>Days: ${state.daynight.day} · Foes defeated: ${state.stats.kills} · Gathered: ${state.stats.gathered}</p>` +
        `<p>Press R to try again.</p>`;
    } else {
      overlay.className = '';
      overlay.innerHTML = '';
    }
  }
}

// Push a toast message (state.toasts holds { text, at }).
export function pushToast(state, text) {
  state.toasts.push({ text, at: performance.now() });
  if (state.toasts.length > 6) state.toasts.shift();
}
