// game.js — loop utama + koordinasi: state, input, kamera, scene screenshot, autotest.

import { generateVolcanicWorld, drawVolcanicWorld, updateWorldNodes, WORLD_WIDTH, WORLD_HEIGHT } from './world.js';
import { createCastawayPlayer, updateCastawayPlayer, drawCastawayPlayer, playerTorchSwing } from './player.js';
import { spawnAshWraith, updateAshWraiths, drawAshWraiths, wraithTorchHit, spawnNightWraiths } from './enemies.js';
import { updateSurvivalClock, applyHungerAndHealthDrain, DAY_LENGTH } from './survival.js';
import { createInventory } from './inventory.js';
import { craftRecipe, gatherNearestNode } from './crafting.js';
import { updateBuildings, drawBuildings } from './building.js';
import { createParticleField, updateAmbientParticles, drawAmbientParticles, drawFloatingTexts, drawVolcanicLighting, applyScreenShake } from './effects.js';
import { drawSurvivalHud, drawGatherPrompt, drawCraftMenuPanel, drawWinLoseOverlay, drawIntroHint } from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export function createGameState(scene) {
  const state = {
    scene: scene || 'play',
    time: 0, dayTime: 0, day: 1, night: 1, phase: 'day',
    health: 100, hunger: 100, score: 0, kills: 0, gathered: 0,
    inv: createInventory(),
    world: generateVolcanicWorld(20261201),
    player: createCastawayPlayer(1300, 900),
    wraiths: [], buildings: [], floats: [],
    particles: createParticleField(90),
    keys: {}, mouse: { x: 640, y: 360, down: false },
    craftOpen: false, over: null, spawnQueue: 0, spawnT: 0,
    shake: 0, flash: 0, nightStarted: false,
    cam: { x: 660, y: 540 }
  };
  return state;
}

function nearestNodeOfKind(state, kind) {
  let best = null, bestD = 1e9;
  for (const n of state.world.nodes) {
    if (n.kind !== kind) continue;
    const d = Math.hypot(n.x - state.player.x, n.y - state.player.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

function moveNodeNear(state, kind, x, y) {
  const n = nearestNodeOfKind(state, kind);
  if (n) { n.x = x; n.y = y; n.amount = n.maxAmount; n.respawnT = 0; }
}

function applySceneStaging(state) {
  const p = state.player;
  if (state.scene === 'cover') {
    // SENJA hero: semua elemen dalam satu frame dramatis.
    state.dayTime = 80; state.phase = 'dusk';
    p.x = 1300; p.y = 470; p.face = 1;
    state.inv = { wood: 14, stone: 9, berry: 6, torch: 2 };
    state.score = 145; state.kills = 3;
    state.buildings.push({ kind: 'campfire', x: 1150, y: 590, fuel: 85, safeRadius: 215, seed: 2 });
    state.buildings.push({ kind: 'shelter', x: 1560, y: 540, level: 1, seed: 4 });
    spawnAshWraith(state, 1700, 540, true);
    moveNodeNear(state, 'tree', 1060, 650);
    moveNodeNear(state, 'bush', 1440, 670);
    moveNodeNear(state, 'rock', 1240, 730);
  } else if (state.scene === 'day') {
    // SIANG: gathering di dekat rumpun jamur bercahaya.
    state.dayTime = 30; state.phase = 'day';
    p.x = 560; p.y = 1400; p.face = 1; p.gatherT = 0.4;
    state.inv = { wood: 8, stone: 5, berry: 4, torch: 1 };
    state.score = 85;
    state.buildings.push({ kind: 'campfire', x: 760, y: 1520, fuel: 70, safeRadius: 215, seed: 1 });
    state.buildings.push({ kind: 'shelter', x: 900, y: 1330, level: 1, seed: 3 });
    moveNodeNear(state, 'bush', 615, 1380);
    moveNodeNear(state, 'tree', 420, 1290);
    moveNodeNear(state, 'rock', 760, 1560);
  } else if (state.scene === 'night') {
    // MALAM: dua Wraith besar mengancam, api + obor menyala.
    state.dayTime = 105; state.phase = 'night';
    p.x = 1300; p.y = 900; p.face = -1; p.torchOn = true; p.torchFuel = 100;
    state.inv = { wood: 11, stone: 7, berry: 5, torch: 2 };
    state.score = 145; state.kills = 2;
    state.health = 74; state.hunger = 55;
    state.buildings.push({ kind: 'campfire', x: 1170, y: 990, fuel: 92, safeRadius: 215, seed: 5 });
    state.buildings.push({ kind: 'shelter', x: 1500, y: 1010, level: 2, seed: 6 });
    spawnAshWraith(state, 1020, 800, true);
    spawnAshWraith(state, 1580, 760, true);
    moveNodeNear(state, 'tree', 1080, 1080);
    moveNodeNear(state, 'bush', 1520, 1140);
  } else if (state.scene === 'craft') {
    // CRAFT: menu craft terbuka, inventory penuh, bangunan terlihat.
    state.dayTime = 45; state.phase = 'day';
    p.x = 1300; p.y = 900; p.face = 1;
    state.inv = { wood: 26, stone: 18, berry: 12, torch: 3 };
    state.score = 210;
    state.craftOpen = true;
    state.buildings.push({ kind: 'campfire', x: 1190, y: 1000, fuel: 88, safeRadius: 215, seed: 7 });
    state.buildings.push({ kind: 'shelter', x: 1510, y: 950, level: 1, seed: 8 });
    moveNodeNear(state, 'tree', 1060, 1060);
    moveNodeNear(state, 'rock', 1560, 1120);
    moveNodeNear(state, 'bush', 1420, 1140);
  }
  // Scene staged: kamera langsung pas (tanpa lerp) agar komposisi screenshot stabil.
  if (state.scene !== 'play') {
    state.cam.x = Math.max(0, Math.min(WORLD_WIDTH - 1280, state.player.x - 640));
    state.cam.y = Math.max(0, Math.min(WORLD_HEIGHT - 720, state.player.y - 360));
  }
}

function updateCamera(state, dt) {
  const tx = Math.max(0, Math.min(WORLD_WIDTH - 1280, state.player.x - 640));
  const ty = Math.max(0, Math.min(WORLD_HEIGHT - 720, state.player.y - 360));
  const k = 1 - Math.pow(0.001, dt);
  state.cam.x += (tx - state.cam.x) * k;
  state.cam.y += (ty - state.cam.y) * k;
}

export function updateGame(state, dt) {
  state.time += dt;
  if (state.over) { updateAmbientParticles(state, dt); return; }
  updateSurvivalClock(state, dt);
  applyHungerAndHealthDrain(state, dt);
  updateCastawayPlayer(state, dt);
  updateAshWraiths(state, dt);
  updateBuildings(state, dt);
  updateWorldNodes(state, dt);
  updateAmbientParticles(state, dt);
  updateCamera(state, dt);
  if (state.spawnQueue > 0) {
    state.spawnT -= dt;
    if (state.spawnT <= 0) {
      state.spawnT = 1.6;
      state.spawnQueue -= 1;
      spawnNightWraiths(state, 1);
    }
  }
}

function renderGame(state) {
  const cam = state.cam;
  ctx.save();
  ctx.clearRect(0, 0, 1280, 720);
  applyScreenShake(ctx, state);
  drawVolcanicWorld(ctx, state, cam, state.time);
  drawBuildings(ctx, state, cam, state.time);
  drawAshWraiths(ctx, state, cam, state.time);
  drawCastawayPlayer(ctx, state, cam, state.time);
  drawAmbientParticles(ctx, state);
  drawVolcanicLighting(ctx, state, cam);
  drawFloatingTexts(ctx, state, cam);
  drawGatherPrompt(ctx, state, cam);
  ctx.restore();
  drawSurvivalHud(ctx, state);
  drawCraftMenuPanel(ctx, state);
  if (state.scene === 'play') drawIntroHint(ctx, state);
  drawWinLoseOverlay(ctx, state);
}

function attackTowardMouse(state) {
  const p = state.player;
  const wx = state.mouse.x + state.cam.x, wy = state.mouse.y + state.cam.y;
  p.face = wx >= p.x ? 1 : -1;
  if (playerTorchSwing(state)) {
    wraithTorchHit(state, 150, 10);
  }
}

function bindInput(state) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    state.keys[e.code] = true;
    if (e.code === 'KeyE') gatherNearestNode(state);
    if (e.code === 'Space') attackTowardMouse(state);
    if (e.code === 'KeyC') state.craftOpen = !state.craftOpen;
    if (e.code === 'KeyR') restartGame();
    if (e.code === 'Digit1') craftRecipe(state, 'campfire');
    if (e.code === 'Digit2') craftRecipe(state, 'shelter');
    if (e.code === 'Digit3') craftRecipe(state, 'torch');
    if (e.code === 'Digit4') craftRecipe(state, 'eat');
    if (e.code === 'Digit5') craftRecipe(state, 'feed');
  });
  window.addEventListener('keyup', (e) => { state.keys[e.code] = false; });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouse.x = (e.clientX - r.left) * (1280 / r.width);
    state.mouse.y = (e.clientY - r.top) * (720 / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouse.x = (e.clientX - r.left) * (1280 / r.width);
    state.mouse.y = (e.clientY - r.top) * (720 / r.height);
    attackTowardMouse(state);
  });
}

let currentState = null;
function restartGame() {
  const params = new URLSearchParams(location.search);
  currentState = createGameState(params.get('scene') || 'play');
  applySceneStaging(currentState);
}

function runAutotest() {
  const out = [];
  const log = (name, ok, detail) => {
    const line = `AUTOTEST ${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`;
    out.push(line);
    console.log(line);
  };
  try {
    // 1. Gerak.
    let s = createGameState('play');
    s.keys['KeyD'] = true;
    const x0 = s.player.x;
    for (let i = 0; i < 30; i++) updateGame(s, 1 / 60);
    log('move-right', s.player.x > x0 + 50, `x ${x0.toFixed(0)} -> ${s.player.x.toFixed(0)}`);
    // 2. Gather.
    const node = s.world.nodes.find(n => n.amount > 0);
    s.player.x = node.x; s.player.y = node.y + 30;
    const wood0 = s.inv.wood, stone0 = s.inv.stone, berry0 = s.inv.berry;
    const got = gatherNearestNode(s);
    log('gather', got && (s.inv.wood + s.inv.stone + s.inv.berry) > (wood0 + stone0 + berry0), `inv ${wood0}/${stone0}/${berry0} -> ${s.inv.wood}/${s.inv.stone}/${s.inv.berry}`);
    // 3. Craft campfire + shelter + torch + makan.
    s.inv = { wood: 30, stone: 20, berry: 10, torch: 0 };
    const b0 = s.buildings.length;
    const c1 = craftRecipe(s, 'campfire');
    const c2 = craftRecipe(s, 'shelter');
    const c3 = craftRecipe(s, 'torch');
    log('craft-campfire-shelter-torch', c1 && c2 && c3 && s.buildings.length === b0 + 2, `buildings ${b0} -> ${s.buildings.length}, torchOn=${s.player.torchOn}`);
    s.hunger = 40;
    const c4 = craftRecipe(s, 'eat');
    log('eat-berry', c4 && s.hunger === 65, `hunger ${s.hunger}`);
    // 4. Wraith AI: mengejar + menyerang.
    s = createGameState('play');
    const w = spawnAshWraith(s, s.player.x + 400, s.player.y, false);
    const d0 = Math.hypot(w.x - s.player.x, w.y - s.player.y);
    for (let i = 0; i < 120; i++) updateGame(s, 1 / 60);
    const d1 = Math.hypot(w.x - s.player.x, w.y - s.player.y);
    log('wraith-chases', d1 < d0 - 50, `distance ${d0.toFixed(0)} -> ${d1.toFixed(0)}`);
    const hp0 = s.health;
    w.x = s.player.x + 40; w.y = s.player.y; w.attackCooldown = 0;
    for (let i = 0; i < 30; i++) updateGame(s, 1 / 60);
    log('wraith-attacks', s.health < hp0, `health ${hp0} -> ${s.health}`);
    // 5. Serang balik: obor membunuh Wraith.
    w.hp = 10; w.x = s.player.x + 60; w.y = s.player.y;
    s.player.face = 1;
    wraithTorchHit(s, 150, 10);
    log('torch-kills-wraith', w.hp <= 0 && s.kills === 1, `hp ${w.hp}, kills ${s.kills}`);
    // 6. Hunger 0 -> health turun.
    s = createGameState('play');
    s.hunger = 0; s.health = 50;
    for (let i = 0; i < 120; i++) updateGame(s, 1 / 60);
    log('hunger-drains-health', s.health < 50, `health ${s.health.toFixed(1)}`);
    // 7. Siklus siang-malam berjalan.
    s = createGameState('play');
    s.dayTime = 119;
    for (let i = 0; i < 120; i++) updateGame(s, 1 / 60);
    log('day-cycle', s.day === 2 && s.phase === 'day', `day ${s.day}, phase ${s.phase}`);
    // 8. Menang setelah 3 malam.
    s = createGameState('play');
    s.night = 3; s.dayTime = 119.5; s.phase = 'night';
    for (let i = 0; i < 120; i++) updateGame(s, 1 / 60);
    log('win-3-nights', s.over === 'win', `over=${s.over}`);
    // 9. Kalah saat health 0.
    s = createGameState('play');
    s.health = 1; s.hunger = 0;
    for (let i = 0; i < 180; i++) updateGame(s, 1 / 60);
    log('lose-health-0', s.over === 'lose', `over=${s.over}`);
    // 10. Tidak ada request network: semua script/link/img lokal.
    const bad = [];
    document.querySelectorAll('script[src], link[href], img[src]').forEach(el => {
      const u = el.getAttribute('src') || el.getAttribute('href') || '';
      if (/^https?:\/\//.test(u)) bad.push(u);
    });
    log('no-external-network', bad.length === 0, bad.join(', ') || 'all local');
    // 11. Campfire zona aman menahan Wraith.
    s = createGameState('play');
    s.buildings.push({ kind: 'campfire', x: s.player.x + 100, y: s.player.y, fuel: 100, safeRadius: 215, seed: 1 });
    const w2 = spawnAshWraith(s, s.player.x + 400, s.player.y, false);
    const wd0 = Math.hypot(w2.x - s.player.x, w2.y - s.player.y);
    for (let i = 0; i < 600; i++) updateGame(s, 1 / 60);
    const wd1 = Math.hypot(w2.x - s.player.x, w2.y - s.player.y);
    log('fire-holds-wraith', wd1 > 150 && s.health === 100, `distance ${wd0.toFixed(0)} -> ${wd1.toFixed(0)}, health ${s.health}`);
  } catch (err) {
    const line = `AUTOTEST ERROR ${err.message}`;
    out.push(line);
    console.log(line);
  }
  const el = document.getElementById('test-results');
  if (el) { el.style.display = 'block'; el.textContent = out.join('\n'); }
  document.title = out.some(l => l.includes('FAIL') || l.includes('ERROR')) ? 'AUTOTEST-FAIL' : 'AUTOTEST-PASS';
  console.log(`AUTOTEST DONE ${out.filter(l => l.includes('PASS')).length}/${out.length}`);
}

function startGameLoop() {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    updateGame(currentState, dt);
    renderGame(currentState);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const params = new URLSearchParams(location.search);
currentState = createGameState(params.get('scene') || 'play');
applySceneStaging(currentState);
bindInput(currentState);
startGameLoop();
if (params.get('autotest') === '1') {
  setTimeout(runAutotest, 800);
}
window.__ashfall = { get state() { return currentState; }, createGameState, updateGame, craftRecipe, gatherNearestNode };
