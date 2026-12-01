// survival.js — jam siang/senja/malam, health, hunger, skor, misi, menang/kalah.
// Siklus 1 hari = 120 detik: siang 70 dtk, senja 20 dtk, malam 30 dtk.

export const DAY_LENGTH = 120;
export const WIN_NIGHTS = 3;

export function phaseOfDay(dayTime) {
  if (dayTime < 70) return 'day';
  if (dayTime < 90) return 'dusk';
  return 'night';
}

export function phaseLabel(phase) {
  return phase === 'day' ? 'DAY' : phase === 'dusk' ? 'DUSK' : 'NIGHT';
}

export function clockText(state) {
  const total = (state.day - 1) * DAY_LENGTH + state.dayTime;
  const h = 6 + Math.floor((total % DAY_LENGTH) / 5);
  const m = Math.floor(((total % DAY_LENGTH) % 5) * 12);
  const hh = String(h % 24).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function updateSurvivalClock(state, dt) {
  if (state.over) return;
  state.dayTime += dt;
  const prevPhase = state.phase;
  state.phase = phaseOfDay(state.dayTime);
  if (prevPhase !== 'night' && state.phase === 'night') {
    // Malam tiba: Wraith keluar memburu.
    state.nightStarted = true;
    const count = 2 + (state.night - 1) * 2;
    state.spawnQueue = count;
  }
  if (state.dayTime >= DAY_LENGTH) {
    state.dayTime = 0;
    state.day += 1;
    if (state.phase === 'night' || prevPhase === 'night') {
      state.night += 1;
      state.score += 100;
      if (state.night > WIN_NIGHTS) {
        state.over = 'win';
        return;
      }
    }
    state.phase = 'day';
  }
}

export function applyHungerAndHealthDrain(state, dt) {
  if (state.over) return;
  const night = state.phase === 'night';
  const dusk = state.phase === 'dusk';
  state.hunger -= dt * (night ? 2 : dusk ? 1.4 : 1);
  if (state.hunger <= 0) {
    state.hunger = 0;
    state.health -= dt * 2;
  }
  // Regen pelan saat lapar kenyang.
  if (state.hunger > 70 && state.health > 0 && state.health < 100) {
    state.health = Math.min(100, state.health + dt * 1);
  }
  // Regen di dekat shelter.
  for (const b of state.buildings) {
    if (b.kind === 'shelter') {
      const d = Math.hypot(state.player.x - b.x, state.player.y - b.y);
      if (d < 150 && state.health > 0 && state.health < 100) {
        state.health = Math.min(100, state.health + dt * (1 + b.level));
      }
    }
  }
  if (state.health <= 0) {
    state.health = 0;
    state.over = 'lose';
  }
}

export function missionStates(state) {
  const campfires = state.buildings.filter(b => b.kind === 'campfire').length;
  return [
    { text: `Survive ${WIN_NIGHTS} nights`, done: state.night > WIN_NIGHTS || state.over === 'win', prog: `Night ${Math.min(state.night, WIN_NIGHTS)}/${WIN_NIGHTS}` },
    { text: 'Build 1 Campfire', done: campfires >= 1, prog: `${campfires}/1` },
    { text: 'Defeat 5 Wraiths', done: state.kills >= 5, prog: `${Math.min(state.kills, 5)}/5` }
  ];
}
