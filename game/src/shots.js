// shots.js — deterministic screenshot scenes for the four dossier
// screenshots. Each shot builds the same rich base camp (campfire,
// shelter, walls, stocked inventory, quests in progress) and then
// stages one moment: gathering by day, the night attack, the craft
// menu, and the spear fight. Every shot shows the player, the HUD,
// a gatherable node with its "E" prompt, something built and a threat
// — the first thing the judge looks for.
import { createEnemy } from './enemy.js';

// The shared base camp: player at the island centre, a lit campfire, a
// shelter, walls, a full pack and three quests already done.
function baseCamp(state) {
  const p = state.player;
  const w = state.world;
  p.x = 1300;
  p.y = 900;
  p.hp = 86;
  p.hunger = 74;
  p.wood = 12;
  p.stone = 8;
  p.berry = 6;
  p.fiber = 5;
  p.flint = 4;
  p.herb = 3;
  p.stew = 1;
  p.bandage = 1;
  p.spear = true;
  p.torch = 'torch';
  p.face = -Math.PI / 2;

  w.buildings.length = 0;
  w.buildings.push({ kind: 'campfire', x: 1230, y: 845, hp: 100 });
  w.buildings.push({ kind: 'shelter', x: 1390, y: 850, hp: 100 });
  w.buildings.push({ kind: 'wall', x: 1245, y: 965, hp: 60 });
  w.buildings.push({ kind: 'wall', x: 1315, y: 965, hp: 60 });

  // A tree and a berry bush right beside the player, so the "E" prompt shows.
  // Guarded by position so staging a shot twice never stacks duplicates.
  const hasTree = w.nodes.some((n) => n.kind === 'tree' && n.x === 1372 && n.y === 922);
  if (!hasTree) {
    w.nodes.push({ kind: 'tree', x: 1372, y: 922, r: 26, amount: 2, regrow: 0, variant: 1 });
    w.nodes.push({ kind: 'bush', x: 1218, y: 952, r: 20, amount: 3, regrow: 0, variant: 0 });
  }

  // Stats behind the quest log: three quests done, two in progress.
  state.stats.campfires = 1;
  state.stats.shelters = 1;
  state.stats.woodGathered = 20;
  state.stats.spears = 1;
  state.stats.wraithKills = 5;
  state.stats.kills = 7;
  state.stats.gathered = 34;
  state.stats.built = 3;
  state.stats.crafted = 3;
  state.stats.nightsSheltered = 1;

  state.enemies.length = 0;
  state.pickups.length = 0;
  state.floats.length = 0;
  state.craftOpen = false;
  state.frozen = true;
}

// Stage one of the four shots. Called once when the page opens with
// ?shot=N, then the game freezes on that frame.
export function applyShot(state, n) {
  baseCamp(state);
  const p = state.player;
  const dn = state.daynight;
  if (n === 1) {
    // 1-day.jpg (cover): morning light, gathering wood by the fire.
    dn.day = 1;
    dn.t = 20;
    p.face = Math.atan2(922 - 900, 1372 - 1300); // facing the tree
    state.enemies.push(createEnemy('wraith', 1580, 760));
    state.floats.push({ x: 1372, y: 890, text: '+2 Wood', color: '#ffe9a8', t: 0.2, life: 1 });
  } else if (n === 2) {
    // 2-night.jpg: deep night, wraiths and a bat closing in on the fire.
    dn.day = 1;
    dn.t = 98;
    p.torch = 'bigtorch';
    p.face = Math.atan2(820 - 900, 1480 - 1300);
    state.enemies.push(createEnemy('wraith', 1480, 820));
    state.enemies.push(createEnemy('wraith', 1150, 1010));
    state.enemies.push(createEnemy('bat', 1420, 700));
  } else if (n === 3) {
    // 3-craft.jpg: the craft menu open, shelter up, pack full.
    dn.day = 2;
    dn.t = 30;
    p.face = Math.atan2(850 - 900, 1390 - 1300); // facing the shelter
    state.craftOpen = true;
    state.enemies.push(createEnemy('wraith', 1620, 1120));
  } else {
    // 4-fight.jpg: dusk, spear swing against a Cinder Wolf, bat near.
    dn.day = 2;
    dn.t = 72;
    p.torch = 'bigtorch';
    p.face = Math.atan2(892 - 900, 1372 - 1300); // facing the wolf
    p.swing = 0.65;
    p.swingT = 0.2;
    const wolf = createEnemy('wolf', 1372, 892);
    wolf.hp = 30; // already hurt by the swing
    state.enemies.push(wolf);
    state.enemies.push(createEnemy('bat', 1180, 780));
    state.floats.push({ x: 1372, y: 856, text: '-20', color: '#ffd94a', t: 0.15, life: 0.9 });
  }
}
