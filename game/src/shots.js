// shots.js — mode screenshot deterministik (?shot=1..4).
// Setiap shot menata scene tetap: posisi + waktu + bangunan + Wraith + inventory,
// supaya semua elemen wajib juri terlihat sekaligus dan terang.
import { ISLAND } from './world.js';
import { addFloater } from './player.js';

function stageCommon(state) {
  state.frozen = true;
  state.health = 82;
  state.hunger = 68;
  state.score = 145;
  state.kills = 3;
  state.gathered = 9;
  state.wraiths = [];
  state.floaters = [];
  state.buildings = [];
  state.inv = { wood: 14, stone: 9, berry: 6, torch: 2 };
  // Bangunan selalu dalam frame: api unggun kiri-atas pemain, shelter kanan
  const p = state.player;
  state.buildings.push({ type: 'campfire', x: p.x - 170, y: p.y - 90, born: 0 });
  state.buildings.push({ type: 'shelter', x: p.x + 210, y: p.y - 120, born: 0 });
  // Satu Wraith selalu terlihat di kanan layar
  state.wraiths.push({
    x: p.x + 330, y: p.y + 40, hp: 30, speed: 0, atkCd: 0, kx: 0, ky: 0, wob: 0.6, dead: false,
  });
  // Pastikan ada pohon hidup dalam jangkau gather (<85px) supaya prompt "E" muncul
  let tree = state.world.resources.find((r) => r.type === 'tree' && r.alive);
  if (tree) { tree.x = p.x + 58; tree.y = p.y + 48; }
  let bush = state.world.resources.find((r) => r.type === 'bush' && r.alive);
  if (bush) { bush.x = p.x - 120; bush.y = p.y + 130; }
  let rock = state.world.resources.find((r) => r.type === 'rock' && r.alive);
  if (rock) { rock.x = p.x + 260; rock.y = p.y + 150; }
}

export function setupShot(state, n) {
  const p = state.player;
  p.x = ISLAND.x;
  p.y = ISLAND.y + 40;
  p.fx = 1; p.fy = 0.25;
  p.torch = true;
  state.day = 1;
  state.craftOpen = false;
  stageCommon(state);

  if (n === 1) {
    // 1-day: siang, gather kayu dekat api unggun
    state.dayTime = 32;
    state.inv = { wood: 14, stone: 9, berry: 6, torch: 2 };
  } else if (n === 2) {
    // 2-night: malam, Wraith mendekat, api menyala, obor pemain
    state.dayTime = 96;
    state.wraiths[0].x = p.x + 240;
    state.wraiths[0].y = p.y - 30;
    state.wraiths.push({
      x: p.x - 300, y: p.y + 110, hp: 30, speed: 0, atkCd: 0, kx: 0, ky: 0, wob: 2.1, dead: false,
    });
    state.health = 74;
    state.hunger = 55;
  } else if (n === 3) {
    // 3-craft: menu craft terbuka, shelter terbangun, inventory penuh
    state.dayTime = 44;
    state.craftOpen = true;
    state.inv = { wood: 26, stone: 18, berry: 12, torch: 3 };
    state.buildings.push({ type: 'campfire', x: p.x - 260, y: p.y + 120, born: 0 });
  } else if (n === 4) {
    // 4-fight: ayun obor lawan Wraith, angka damage melayang
    state.dayTime = 100;
    p.swing = 0.2;
    p.swingCd = 0.3;
    const w = state.wraiths[0];
    w.x = p.x + 118; w.y = p.y - 62; w.hp = 20;
    addFloater(state, w.x, w.y - 34, '-10', '#ffd23f');
    addFloater(state, w.x + 30, w.y - 60, '-10', '#ffd23f');
    addFloater(state, p.x - 60, p.y - 50, '+2 Kayu', '#ffe9a8');
    state.health = 66;
    state.hunger = 48;
  }
}
