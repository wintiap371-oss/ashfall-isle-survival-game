// hud.js — HUD DOM: health/hunger, jam, inventory, misi, menu craft, pesan.
import { RECIPES, canAfford } from './craft.js';
import { isNight, timeLabel } from './daynight.js';

let els = null;

export function initHUD() {
  els = {
    healthBar: document.getElementById('health-bar'),
    healthNum: document.getElementById('health-num'),
    hungerBar: document.getElementById('hunger-bar'),
    hungerNum: document.getElementById('hunger-num'),
    dayLabel: document.getElementById('day-label'),
    clockLabel: document.getElementById('clock-label'),
    scoreLabel: document.getElementById('score-label'),
    invWood: document.getElementById('inv-wood'),
    invStone: document.getElementById('inv-stone'),
    invBerry: document.getElementById('inv-berry'),
    invTorch: document.getElementById('inv-torch'),
    missions: document.getElementById('missions'),
    craftPanel: document.getElementById('craft-panel'),
    craftList: document.getElementById('craft-list'),
    msg: document.getElementById('toast'),
    overlay: document.getElementById('overlay'),
    overlayTitle: document.getElementById('overlay-title'),
    overlayText: document.getElementById('overlay-text'),
    overlayScore: document.getElementById('overlay-score'),
  };
  // Tombol craft (klik)
  els.craftList.innerHTML = '';
  for (const r of RECIPES) {
    const btn = document.createElement('button');
    btn.className = 'craft-btn';
    btn.dataset.recipe = r.id;
    btn.innerHTML = `<b>[${r.key}] ${r.name}</b><span class="cost"></span><span class="cdesc">${r.desc}</span>`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      window.__ashfallCraft && window.__ashfallCraft(r.id);
    });
    els.craftList.appendChild(btn);
  }
  const eatBtn = document.createElement('button');
  eatBtn.className = 'craft-btn';
  eatBtn.innerHTML = `<b>[4] Makan Berry</b><span class="cost">1 Berry → +25 Lapar</span>`;
  eatBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    window.__ashfallEat && window.__ashfallEat();
  });
  els.craftList.appendChild(eatBtn);
}

function costText(r) {
  return Object.entries(r.cost)
    .map(([k, v]) => `${v} ${k === 'wood' ? 'Kayu' : k === 'stone' ? 'Batu' : 'Berry'}`)
    .join(' + ');
}

export function updateHUD(state) {
  if (!els) return;
  const hp = Math.max(0, Math.round(state.health));
  const hg = Math.max(0, Math.round(state.hunger));
  els.healthBar.style.width = hp + '%';
  els.healthNum.textContent = hp;
  els.hungerBar.style.width = hg + '%';
  els.hungerNum.textContent = hg;
  els.dayLabel.textContent = `Hari ${state.day} / 3`;
  els.clockLabel.textContent = `${isNight(state) ? 'MALAM' : 'SIANG'} ${timeLabel(state)}`;
  els.clockLabel.className = isNight(state) ? 'night' : 'day';
  els.scoreLabel.textContent = `Skor ${state.score}`;
  els.invWood.textContent = state.inv.wood;
  els.invStone.textContent = state.inv.stone;
  els.invBerry.textContent = state.inv.berry;
  els.invTorch.textContent = state.inv.torch;

  const campfires = state.buildings.filter((b) => b.type === 'campfire').length;
  const missions = [
    { done: state.nightsSurvived >= 3 || state.won, txt: 'Bertahan 3 malam' },
    { done: campfires >= 1, txt: 'Bangun 1 Api Unggun' },
    { done: state.kills >= 5, txt: `Kalahkan 5 Wraith (${Math.min(state.kills, 5)}/5)` },
  ];
  els.missions.innerHTML = missions
    .map((m) => `<div class="mission ${m.done ? 'done' : ''}">${m.done ? '✓' : '○'} ${m.txt}</div>`)
    .join('');

  // Menu craft
  els.craftPanel.classList.toggle('open', state.craftOpen);
  for (const btn of els.craftList.querySelectorAll('.craft-btn[data-recipe]')) {
    const r = RECIPES.find((x) => x.id === btn.dataset.recipe);
    btn.querySelector('.cost').textContent = costText(r);
    btn.classList.toggle('cant', !canAfford(state, r));
  }

  // Pesan toast
  if (state.msgT > 0) {
    els.msg.textContent = state.msg;
    els.msg.classList.add('show');
  } else {
    els.msg.classList.remove('show');
  }

  // Overlay menang / kalah
  if (state.won || state.over) {
    els.overlay.classList.add('show');
    els.overlayTitle.textContent = state.won ? 'KAMU BERTAHAN!' : 'GAME OVER';
    els.overlayTitle.className = state.won ? 'win' : 'lose';
    els.overlayText.textContent = state.won
      ? 'Kamu bertahan 3 malam di Ashfall Isle. Fajar menyingsing — kapal penyelamat terlihat di kejauhan!'
      : state.overReason;
    els.overlayScore.textContent = `Skor ${state.score}  •  Hari ${state.day}  •  Wraith dikalahkan ${state.kills}  •  Resource ${state.gathered}`;
  } else {
    els.overlay.classList.remove('show');
  }
}
