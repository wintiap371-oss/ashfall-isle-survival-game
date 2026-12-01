// main.js — the game loop and the shared state of ASHFALL ISLE v3.
// Wires the modules together: input, day/night, world, player, enemies,
// crafting, HUD and rendering. Owns the vitals (hunger/health), the six
// quests, the win/lose conditions and the deterministic screenshot mode
// (?shot=1..4 freezes the game on a staged scene).
import { createInput } from './input.js';
import { sfx, setMuted } from './audio.js';
import { createDayNight } from './daynight.js';
import {
  createWorld,
  WORLD_W,
  WORLD_H,
  NODE_LABEL,
  nearestNode,
  updateWorld,
  countBuildings,
  insideCampfireLight,
  nearShelter,
} from './world.js';
import { createPlayer, updatePlayer, GATHER_REACH } from './player.js';
import { spawnNightEnemies, updateEnemies } from './enemy.js';
import { recipeById, applyCraft } from './craft.js';
import { buildCraftPanel, updateHud, pushToast } from './hud.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

// The six quests. Each names its check, its reward and its progress line.
const QUEST_DEFS = [
  {
    id: 'first-fire',
    name: 'Light the First Fire',
    rewardText: '+3 Stone',
    progress: (s) => `${Math.min(s.stats.campfires, 1)}/1 campfire`,
    check: (s) => s.stats.campfires >= 1,
    reward: (s) => {
      s.player.stone += 3;
    },
  },
  {
    id: 'gatherer',
    name: 'Gatherer',
    rewardText: '+2 Fiber',
    progress: (s) => `${Math.min(s.stats.woodGathered, 20)}/20 wood`,
    check: (s) => s.stats.woodGathered >= 20,
    reward: (s) => {
      s.player.fiber += 2;
    },
  },
  {
    id: 'spearman',
    name: 'Spearman',
    rewardText: '+1 Flint',
    progress: (s) => `${s.stats.spears >= 1 ? 1 : 0}/1 spear`,
    check: (s) => s.stats.spears >= 1,
    reward: (s) => {
      s.player.flint += 1;
    },
  },
  {
    id: 'hunter',
    name: 'Wraith Hunter',
    rewardText: '+3 Berries',
    progress: (s) => `${Math.min(s.stats.wraithKills, 5)}/5 wraiths`,
    check: (s) => s.stats.wraithKills >= 5,
    reward: (s) => {
      s.player.berry += 3;
    },
  },
  {
    id: 'haven',
    name: 'Safe Haven',
    rewardText: '+1 Bandage',
    progress: (s) => `${Math.min(s.stats.nightsSheltered, 1)}/1 night`,
    check: (s) => s.stats.nightsSheltered >= 1,
    reward: (s) => {
      s.player.bandage += 1;
    },
  },
  {
    id: 'survivor',
    name: 'Survive 3 Nights',
    rewardText: 'Victory!',
    progress: (s) => `Night ${Math.min(s.daynight.day - 1, 3)}/3`,
    check: (s) => s.status === 'won',
    reward: () => {},
  },
];

function createState() {
  return {
    status: 'playing', // 'playing' | 'won' | 'lost'
    paused: false,
    muted: false,
    frozen: false, // screenshot mode: render but never advance
    animT: 1.3,
    score: 0,
    player: createPlayer(),
    world: createWorld(20261201),
    daynight: createDayNight(77),
    enemies: [],
    pickups: [],
    floats: [],
    toasts: [],
    quests: QUEST_DEFS.map((q) => ({ ...q, progressFn: q.progress, progress: '', done: false })),
    stats: {
      gathered: 0,
      kills: 0,
      wraithKills: 0,
      crafted: 0,
      built: 0,
      campfires: 0,
      shelters: 0,
      woodGathered: 0,
      spears: 0,
      nightsSheltered: 0,
    },
    camera: { x: 0, y: 0, w: 1280, h: 720 },
    craftOpen: false,
    craftQueue: [],
    nearNode: null,
    nearNodeLabel: '',
    sfx,
  };
}

// Fill in the quest progress lines from each quest's progress function.
function refreshQuestProgress(state) {
  for (const q of state.quests) {
    q.progress = q.progressFn(state);
  }
}

// Check every quest; grant rewards (with a toast and a chime) unless
// `quiet` (used while staging screenshots).
function updateQuests(state, quiet = false) {
  for (const q of state.quests) {
    q.progress = q.progressFn(state);
    if (!q.done && q.check(state)) {
      q.done = true;
      q.reward(state);
      if (!quiet) {
        pushToast(state, `✅ Quest complete: ${q.name} (${q.rewardText})`);
        state.sfx.quest();
      }
    }
  }
}

// --- Boot ---------------------------------------------------------------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const state = createState();
refreshQuestProgress(state);
buildCraftPanel(state);
const craftToggle = document.getElementById('craft-toggle');
if (craftToggle) {
  craftToggle.addEventListener('click', () => {
    state.craftOpen = !state.craftOpen;
  });
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  state.camera.w = canvas.width;
  state.camera.h = canvas.height;
}
window.addEventListener('resize', resize);
resize();

// Screenshot mode: ?shot=1..4 stages a scene and freezes the game.
const params = new URLSearchParams(window.location.search);
const shotN = Number(params.get('shot') || 0);
if (shotN >= 1 && shotN <= 4) {
  applyShot(state, shotN);
  updateQuests(state, true);
  pushToast(state, 'ASHFALL ISLE — Survive the Volcano');
}

function restart() {
  const fresh = createState();
  Object.assign(state, fresh);
  refreshQuestProgress(state);
  if (shotN >= 1 && shotN <= 4) {
    applyShot(state, shotN);
    updateQuests(state, true);
  }
  pushToast(state, 'A new dawn on Ashfall Isle. Gather, craft, survive!');
}

// --- One simulation step --------------------------------------------------
function update(dt) {
  const p = state.player;
  const dn = state.daynight;

  // The clock: nightfall spawns the night's creatures, dawn ends a night.
  const event = dn.update(dt, state.camera.w, state.camera.h);
  if (event === 'night-start') {
    spawnNightEnemies(state, dn.day);
    state.sfx.night();
  } else if (event === 'dawn') {
    if (countBuildings(state.world, 'shelter') > 0) state.stats.nightsSheltered++;
    if (dn.day >= 4) {
      state.status = 'won';
      state.sfx.win();
    }
  }

  updateWorld(state.world, dt);
  updatePlayer(state, input, dt);
  const hitPlayer = updateEnemies(state, dt);
  if (hitPlayer) state.sfx.hurt();

  // Crafting queued from the panel's buttons.
  while (state.craftQueue.length > 0) {
    const id = state.craftQueue.shift();
    const msg = applyCraft(state, recipeById(id));
    if (msg) {
      pushToast(state, msg);
      state.sfx.craft();
    } else {
      pushToast(state, 'Cannot craft that yet — check the cost.');
    }
  }

  // Pickups drift a little; floating texts rise and fade.
  for (const pk of state.pickups) {
    pk.t += dt;
    pk.x += pk.vx * dt;
    pk.y += pk.vy * dt;
  }
  state.pickups = state.pickups.filter((pk) => pk.t < 25);
  for (const f of state.floats) f.t += dt;
  state.floats = state.floats.filter((f) => f.t < f.life);

  // Vitals: hunger drains faster at night; health follows hunger, fire
  // and shelter.
  const night = dn.phase() === 'night';
  p.hunger = Math.max(0, p.hunger - (night ? 2 : 1) * dt);
  if (p.hunger <= 0) {
    p.hp -= 2 * dt;
  } else if (p.hunger > 70) {
    p.hp += 1 * dt;
  }
  if (nearShelter(state.world, p.x, p.y)) p.hp += 2 * dt;
  if (insideCampfireLight(state.world, p.x, p.y)) p.hp += 1 * dt;
  p.hp = Math.max(0, Math.min(p.maxHp, p.hp));
  if (p.hp <= 0 && state.status === 'playing') {
    state.status = 'lost';
    state.sfx.lose();
  }

  // Quests update every frame in live play (frozen shots set them at boot).
  updateQuests(state);

  // Global keys.
  if (input.pressed('KeyC')) state.craftOpen = !state.craftOpen;
  if (input.pressed('KeyM')) {
    setMuted(!state.muted);
    state.muted = !state.muted;
    pushToast(state, state.muted ? '🔇 Sound off' : '🔊 Sound on');
  }
  if (input.pressed('Escape') || input.pressed('KeyP')) {
    state.paused = !state.paused;
    pushToast(state, state.paused ? '⏸ Paused' : '▶ Playing');
  }
}

// Camera, score and the gather prompt run every frame — even when the
// world is frozen for a screenshot — so a shot always frames the player.
function frameHud() {
  const p = state.player;
  const node = nearestNode(state.world, p.x, p.y, GATHER_REACH);
  state.nearNode = node;
  state.nearNodeLabel = node ? NODE_LABEL[node.kind] : '';
  const questsDone = state.quests.filter((q) => q.done).length;
  state.score =
    (state.daynight.day - 1) * 100 + state.stats.kills * 15 + state.stats.gathered * 2 + questsDone * 50 + (state.status === 'won' ? Math.ceil(p.hp) : 0);
  const vw = state.camera.w;
  const vh = state.camera.h;
  state.camera.x = Math.max(0, Math.min(WORLD_W - vw, p.x - vw / 2));
  state.camera.y = Math.max(0, Math.min(WORLD_H - vh, p.y - vh / 2));
  if (vw >= WORLD_W) state.camera.x = (WORLD_W - vw) / 2;
  if (vh >= WORLD_H) state.camera.y = (WORLD_H - vh) / 2;
}

// --- The loop --------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // Restart works on every screen, so check it before the world updates.
  if (input.pressed('KeyR')) restart();
  if (!state.frozen && !state.paused && state.status === 'playing') {
    state.animT += dt;
    update(dt);
  }
  frameHud();
  render(ctx, state, { w: state.camera.w, h: state.camera.h });
  updateHud(state);
  input.endFrame();
  requestAnimationFrame(frame);
}
if (!shotN) pushToast(state, 'Welcome to Ashfall Isle — gather by day, survive the night!');
requestAnimationFrame(frame);
