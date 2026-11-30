// main.js — loop game + state ASHFALL ISLE.
import { createWorld, updateWorld, ISLAND } from './world.js';
import { createPlayer, updatePlayer, attack, tryGather, eatBerry, updateVitals, setMsg } from './player.js';
import { updateWraiths } from './enemy.js';
import { craft, RECIPES } from './craft.js';
import { createWeather, updateWeather, updateDayNight } from './daynight.js';
import { initHUD, updateHUD } from './hud.js';
import { render } from './render.js';
import { createInput, bindInput, endFrame, moveAxis } from './input.js';
import { unlockAudio } from './audio.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function newState() {
  const seed = 1337;
  const state = {
    seed,
    ctx,
    time: 0,
    day: 1,
    dayTime: 8, // mulai pagi
    nightsSurvived: 0,
    health: 100,
    hunger: 100,
    score: 0,
    kills: 0,
    gathered: 0,
    player: createPlayer(),
    inv: { wood: 0, stone: 0, berry: 2, torch: 1 },
    world: createWorld(seed),
    weather: createWeather(seed),
    buildings: [],
    wraiths: [],
    floaters: [],
    craftOpen: false,
    msg: '',
    msgT: 0,
    over: false,
    won: false,
    overReason: '',
    frozen: false,
    cam: { x: 0, y: 0 },
  };
  return state;
}

let state = newState();
const input = createInput();

function restart() {
  state = newState();
  const shot = new URLSearchParams(location.search).get('shot');
  if (shot) setupShot(state, Number(shot));
  updateHUD(state);
}

bindInput(input, canvas, (code) => {
  unlockAudio();
  if (code === 'KeyR') { restart(); return; }
  if (state.over || state.won) return;
  if (code === 'KeyE') tryGather(state);
  else if (code === 'Space') attack(state);
  else if (code === 'Digit4') eatBerry(state);
  else if (code === 'KeyC') state.craftOpen = !state.craftOpen;
  else {
    const r = RECIPES.find((x) => x.key === code.replace('Digit', ''));
    if (r) craft(state, r.id);
  }
});

window.__ashfallCraft = (id) => { unlockAudio(); if (!state.over && !state.won) craft(state, id); };
window.__ashfallEat = () => { unlockAudio(); if (!state.over && !state.won) eatBerry(state); };

initHUD();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) setupShot(state, Number(shot));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen && !state.over && !state.won) {
    state.time += dt;
    state.msgT = Math.max(0, state.msgT - dt);
    updateDayNight(state, dt);
    updateWeather(state, dt);
    updateWorld(state, dt);
    updatePlayer(state, dt, moveAxis(input));
    updateWraiths(state, dt);
    updateVitals(state, dt);
    // Klik canvas = serang ke arah klik
    if (input.clicked) {
      const wx = input.mouseX + state.cam.x;
      const wy = input.mouseY + state.cam.y;
      const dx = wx - state.player.x, dy = wy - state.player.y;
      const len = Math.hypot(dx, dy) || 1;
      state.player.fx = dx / len; state.player.fy = dy / len;
      attack(state);
    }
    for (const f of state.floaters) f.t += dt;
    state.floaters = state.floaters.filter((f) => f.t < f.life);
  } else if (state.frozen) {
    // Mode screenshot: waktu render jalan untuk animasi api, tapi state beku
    state.time += dt;
    for (const f of state.floaters) f.t = Math.min(f.t + dt * 0.15, f.life * 0.55);
  }
  render(state);
  updateHUD(state);
  endFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
