// ui.js — HUD tema survival vulkanik: health, hunger, inventory, misi, jam, menu craft.

import { phaseLabel, clockText, missionStates } from './survival.js';
import { CRAFT_RECIPES } from './crafting.js';

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(24,14,10,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,90,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, label, value) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * frac), h - 4, 4); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + h - 4);
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.round(value)), x + w - 8, y + h - 4);
  ctx.textAlign = 'left';
}

function drawResourceIcon(ctx, kind, cx, cy) {
  if (kind === 'wood') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(cx - 9, cy - 4, 18, 8);
    ctx.fillStyle = '#c98d4b';
    ctx.beginPath(); ctx.arc(cx + 9, cy, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3a1e';
    ctx.beginPath(); ctx.arc(cx + 9, cy, 2, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'stone') {
    ctx.fillStyle = '#3a3f4a';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 9); ctx.lineTo(cx + 9, cy); ctx.lineTo(cx, cy + 9); ctx.lineTo(cx - 9, cy);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.moveTo(cx, cy - 9); ctx.lineTo(cx + 9, cy); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill();
  } else if (kind === 'berry') {
    ctx.fillStyle = '#ff2e63';
    ctx.beginPath(); ctx.arc(cx - 4, cy + 2, 5.5, 0, Math.PI * 2); ctx.arc(cx + 5, cy - 1, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e7d4f';
    ctx.fillRect(cx - 1, cy - 9, 3, 6);
  } else {
    ctx.fillStyle = '#ff7a1f';
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy + 8);
    ctx.quadraticCurveTo(cx - 6, cy - 6, cx, cy - 11);
    ctx.quadraticCurveTo(cx + 6, cy - 6, cx + 7, cy + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(cx, cy + 3, 3.5, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawSurvivalHud(ctx, state) {
  const w = ctx.canvas.width;
  // Panel kiri atas: judul + health + hunger + hari/jam.
  panel(ctx, 12, 12, 268, 118, 0.82);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 22px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ASHFALL ISLE', 24, 38);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '12px Trebuchet MS, sans-serif';
  ctx.fillText('Volcanic island — survive 3 nights', 24, 56);
  bar(ctx, 24, 64, 244, 14, state.health / 100, '#e5322d', 'HEALTH', state.health);
  bar(ctx, 24, 92, 244, 14, state.hunger / 100, '#ffb400', 'HUNGER', state.hunger);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = 'bold 13px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${state.day} / 3   ${phaseLabel(state.phase)} ${clockText(state)}   Score ${state.score}`, 24, 122);
  // Panel kanan atas: misi.
  const missions = missionStates(state);
  panel(ctx, w - 268, 12, 256, 24 + missions.length * 24 + 10, 0.82);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.fillText('QUESTS', w - 256, 36);
  ctx.font = '13px Trebuchet MS, sans-serif';
  missions.forEach((m, i) => {
    const y = 58 + i * 24;
    ctx.fillStyle = m.done ? '#7dff8a' : '#f5e6c8';
    ctx.fillText(m.done ? '✓' : '○', w - 256, y);
    ctx.fillStyle = m.done ? '#7dff8a' : '#f5e6c8';
    ctx.fillText(m.text, w - 238, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#c9b896';
    ctx.fillText(m.prog, w - 24, y);
    ctx.textAlign = 'left';
  });
  // Inventory bawah tengah: slot ikon + jumlah.
  const slots = [
    { kind: 'wood', label: 'WOOD', val: state.inv.wood, color: '#a9713d' },
    { kind: 'stone', label: 'STONE', val: state.inv.stone, color: '#8a8f98' },
    { kind: 'berry', label: 'BERRY', val: state.inv.berry, color: '#ff2e63' },
    { kind: 'torch', label: 'TORCH', val: state.inv.torch, color: '#ff7a1f' }
  ];
  const iw = 92, gap = 8, totalW = slots.length * iw + (slots.length - 1) * gap;
  const ix0 = (w - totalW) / 2, iy = ctx.canvas.height - 74;
  panel(ctx, ix0 - 10, iy - 10, totalW + 20, 74, 0.82);
  slots.forEach((s, i) => {
    const x = ix0 + i * (iw + gap);
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.roundRect(x, iy, 30, 30, 6); ctx.fill();
    drawResourceIcon(ctx, s.kind, x + 15, iy + 15);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = 'bold 11px Trebuchet MS, sans-serif';
    ctx.fillText(s.label, x + 46, iy + 14);
    ctx.font = 'bold 20px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(String(s.val), x + 46, iy + 36);
    ctx.fillStyle = '#c9b896';
    ctx.font = '10px Trebuchet MS, sans-serif';
    ctx.fillText(i === 0 ? 'wood' : i === 1 ? 'stone' : i === 2 ? 'berry' : 'torch', x + 46, iy + 52);
  });
  // Petunjuk kontrol kiri bawah.
  panel(ctx, 12, ctx.canvas.height - 74, 250, 64, 0.72);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '12px Trebuchet MS, sans-serif';
  ctx.fillText('WASD move   E gather   Click/Space attack', 22, ctx.canvas.height - 50);
  ctx.fillText('1/2/3 craft   4 eat berry   C craft menu   R restart', 22, ctx.canvas.height - 30);
  // Prompt gather (di bawah karakter, tidak menutupi): digambar di dunia, bukan HUD.
}

export function drawGatherPrompt(ctx, state, cam) {
  const p = state.player;
  let best = null, bestD = 78;
  for (const n of state.world.nodes) {
    if (n.amount <= 0) continue;
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  if (!best || state.over) return;
  const label = best.kind === 'tree' ? 'Chop Wood' : best.kind === 'rock' ? 'Take Stone' : 'Pick Berries';
  const sx = p.x - cam.x, sy = p.y - cam.y + 52;
  ctx.fillStyle = 'rgba(24,14,10,0.88)';
  ctx.beginPath(); ctx.roundRect(sx - 72, sy - 18, 144, 30, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,0,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 14px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`E — ${label}`, sx, sy + 3);
}

export function drawCraftMenuPanel(ctx, state) {
  if (!state.craftOpen || state.over) return;
  const w = ctx.canvas.width;
  const x = w - 300, y = 150, mw = 284;
  const mh = 46 + CRAFT_RECIPES.length * 74;
  panel(ctx, x, y, mw, mh, 0.9);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CRAFT — press C to close', x + 14, y + 26);
  CRAFT_RECIPES.forEach((r, i) => {
    const ry = y + 40 + i * 74;
    const afford = Object.keys(r.cost).every(k => (state.inv[k] || 0) >= r.cost[k]);
    ctx.fillStyle = afford ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.roundRect(x + 10, ry, mw - 20, 66, 8); ctx.fill();
    ctx.fillStyle = afford ? '#fff' : '#9a8a72';
    ctx.font = 'bold 14px Trebuchet MS, sans-serif';
    ctx.fillText(`[${r.key}] ${r.name}`, x + 20, ry + 20);
    ctx.font = '12px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffd76a';
    const costText = Object.keys(r.cost).map(k => `${r.cost[k]} ${k === 'wood' ? 'Wood' : k === 'stone' ? 'Stone' : 'Berry'}`).join(' + ');
    ctx.fillText(costText, x + 20, ry + 40);
    ctx.fillStyle = '#c9b896';
    ctx.fillText(r.desc, x + 20, ry + 58);
  });
}

export function drawWinLoseOverlay(ctx, state) {
  if (!state.over) return;
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.fillStyle = 'rgba(10,4,16,0.72)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  if (state.over === 'win') {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 54px Trebuchet MS, sans-serif';
    ctx.fillText('YOU SURVIVED!', w / 2, h / 2 - 40);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = '20px Trebuchet MS, sans-serif';
    ctx.fillText(`3 nights on the Volcanic Island survived — Score ${state.score} — ${state.kills} Wraiths defeated`, w / 2, h / 2 + 4);
  } else {
    ctx.fillStyle = '#ff3b3b';
    ctx.font = 'bold 54px Trebuchet MS, sans-serif';
    ctx.fillText('YOU FELL…', w / 2, h / 2 - 40);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = '20px Trebuchet MS, sans-serif';
    ctx.fillText(`Health ran out on Day ${state.day} — Score ${state.score}`, w / 2, h / 2 + 4);
  }
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 18px Trebuchet MS, sans-serif';
  ctx.fillText('Press R to play again', w / 2, h / 2 + 52);
}

export function drawIntroHint(ctx, state) {
  if (state.time > 6 || state.over) return;
  const w = ctx.canvas.width;
  ctx.fillStyle = 'rgba(24,14,10,0.85)';
  ctx.beginPath(); ctx.roundRect(w / 2 - 320, 170, 640, 64, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,90,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 17px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Survive 3 nights! Gather wood, stone, berries — build a campfire.', w / 2, 196);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '14px Trebuchet MS, sans-serif';
  ctx.fillText('WASD move • E gather • Click / Space attack • 1/2/3 craft • 4 eat berry', w / 2, 220);
}
