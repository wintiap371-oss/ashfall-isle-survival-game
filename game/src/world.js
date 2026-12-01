// world.js — lingkungan Pulau Vulkanik: pulau, sungai lava, landmark, resource.
// Semua gambar digambar langsung di canvas (tanpa file eksternal).

export function createSeededRandom(seed) {
  let a = seed >>> 0;
  return function seededRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1900;

export function generateVolcanicWorld(seed) {
  const rand = createSeededRandom(seed);
  const groundPatches = [];
  const patchColors = ['#5d4a38', '#6e5641', '#4c3b30', '#7a5f45', '#3e2f28', '#54402f'];
  for (let i = 0; i < 520; i++) {
    groundPatches.push({
      x: rand() * WORLD_WIDTH, y: rand() * WORLD_HEIGHT,
      r: 24 + rand() * 90, color: patchColors[(rand() * patchColors.length) | 0],
      alpha: 0.25 + rand() * 0.35
    });
  }
  // Alur sungai lava di utara (landmark utama): garis berkelok dari barat ke timur.
  const lavaRiver = [];
  for (let x = 60; x <= WORLD_WIDTH - 60; x += 120) {
    lavaRiver.push({ x, y: 150 + Math.sin(x * 0.004) * 70 + rand() * 40 });
  }
  // Air terjun lava di ujung barat sungai.
  const lavafall = { x: 120, y: 170, w: 150, h: 190 };
  // Monolit obsidian (landmark): tiga batu hitam raksasa.
  const obsidianMonoliths = [
    { x: 2050, y: 420, w: 90, h: 210 },
    { x: 2180, y: 480, w: 70, h: 160 },
    { x: 2120, y: 300, w: 60, h: 130 }
  ];
  // Rumpun jamur bercahaya (landmark): kontras cyan di barat daya.
  const glowMushroomGrove = { x: 380, y: 1500, r: 230 };
  // Tanaman hijau langka: rumpun semak hijau di beberapa titik.
  const greenPlantClusters = [];
  for (let i = 0; i < 14; i++) {
    greenPlantClusters.push({ x: 150 + rand() * (WORLD_WIDTH - 300), y: 350 + rand() * (WORLD_HEIGHT - 500), r: 40 + rand() * 70 });
  }
  // Node resource: pohon bara, batu obsidian, semak berry.
  const nodes = [];
  function scatterNodes(kind, count, minY) {
    for (let i = 0; i < count; i++) {
      let x, y, ok = false, tries = 0;
      while (!ok && tries++ < 40) {
        x = 120 + rand() * (WORLD_WIDTH - 240);
        y = minY + rand() * (WORLD_HEIGHT - minY - 120);
        ok = true;
        for (const m of obsidianMonoliths) if (Math.hypot(x - m.x, y - m.y) < 150) ok = false;
        if (Math.hypot(x - glowMushroomGrove.x, y - glowMushroomGrove.y) < glowMushroomGrove.r + 40) ok = false;
        if (Math.hypot(x - lavafall.x, y - lavafall.y) < 220) ok = false;
        if (y < 300) ok = false; // jauh dari sungai lava
      }
      nodes.push({ kind, x, y, amount: kind === 'bush' ? 3 : 2, maxAmount: kind === 'bush' ? 3 : 2, respawnT: 0, seed: rand() * 10 });
    }
  }
  scatterNodes('tree', 46, 320);
  scatterNodes('rock', 34, 320);
  scatterNodes('bush', 30, 320);
  return { groundPatches, lavaRiver, lavafall, obsidianMonoliths, glowMushroomGrove, greenPlantClusters, nodes };
}

export function nearestGatherableNode(state) {
  let best = null, bestD = 78;
  for (const n of state.world.nodes) {
    if (n.amount <= 0) continue;
    const d = Math.hypot(n.x - state.player.x, n.y - state.player.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

export function updateWorldNodes(state, dt) {
  for (const n of state.world.nodes) {
    if (n.amount <= 0) {
      n.respawnT -= dt;
      if (n.respawnT <= 0) { n.amount = n.maxAmount; n.respawnT = 0; }
    }
  }
}

function drawGround(ctx, state, cam, t) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.fillStyle = '#6b5643';
  ctx.fillRect(0, 0, w, h);
  for (const p of state.world.groundPatches) {
    const sx = p.x - cam.x, sy = p.y - cam.y;
    if (sx < -120 || sy < -120 || sx > w + 120 || sy > h + 120) continue;
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.ellipse(sx, sy, p.r, p.r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Rumpun tanaman hijau: titik kontras di tanah vulkanik.
  for (const g of state.world.greenPlantClusters) {
    const sx = g.x - cam.x, sy = g.y - cam.y;
    if (sx < -100 || sy < -100 || sx > w + 100 || sy > h + 100) continue;
    ctx.fillStyle = 'rgba(46,125,79,0.55)';
    ctx.beginPath(); ctx.ellipse(sx, sy, g.r, g.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(88,180,110,0.5)';
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + g.r;
      ctx.beginPath(); ctx.ellipse(sx + Math.cos(a) * g.r * 0.5, sy + Math.sin(a) * g.r * 0.3, 10, 5, a, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawLavaRiver(ctx, state, cam, t) {
  const pts = state.world.lavaRiver;
  const w = ctx.canvas.width, h = ctx.canvas.height;
  // Cahaya lava di tanah sekitar.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,90,31,0.20)';
  ctx.lineWidth = 130; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => { const sx = p.x - cam.x, sy = p.y - cam.y; i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); });
  ctx.stroke();
  // Aliran lava.
  ctx.strokeStyle = '#c22e05';
  ctx.lineWidth = 74;
  ctx.beginPath();
  pts.forEach((p, i) => { const sx = p.x - cam.x, sy = p.y - cam.y; i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); });
  ctx.stroke();
  ctx.strokeStyle = '#ff5a1f';
  ctx.lineWidth = 52;
  ctx.beginPath();
  pts.forEach((p, i) => { const sx = p.x - cam.x, sy = p.y - cam.y; i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); });
  ctx.stroke();
  // Garis aliran bergerak (animasi).
  ctx.strokeStyle = 'rgba(255,179,71,0.85)';
  ctx.lineWidth = 6;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const f = (t * 0.35 + i * 0.37) % 1;
    const sx = (a.x + (b.x - a.x) * f) - cam.x, sy = (a.y + (b.y - a.y) * f) - cam.y;
    ctx.beginPath(); ctx.moveTo(sx - 26, sy); ctx.lineTo(sx + 26, sy); ctx.stroke();
  }
  ctx.restore();
  // Air terjun lava.
  const lf = state.world.lavafall;
  const lx = lf.x - cam.x, ly = lf.y - cam.y;
  if (lx > -260 && ly > -260 && lx < w + 260 && ly < h + 260) {
    const grad = ctx.createLinearGradient(lx, ly, lx, ly + lf.h);
    grad.addColorStop(0, '#ffb347'); grad.addColorStop(0.5, '#ff5a1f'); grad.addColorStop(1, '#c22e05');
    ctx.fillStyle = grad;
    ctx.fillRect(lx, ly, lf.w, lf.h);
    ctx.fillStyle = 'rgba(255,240,200,0.75)';
    for (let i = 0; i < 6; i++) {
      const fx = lx + 12 + i * 22, fy = ly + ((t * 90 + i * 47) % lf.h);
      ctx.fillRect(fx, fy, 5, 26);
    }
    ctx.fillStyle = 'rgba(255,90,31,0.35)';
    ctx.beginPath(); ctx.ellipse(lx + lf.w / 2, ly + lf.h + 12, lf.w * 0.8, 22, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawObsidianMonoliths(ctx, state, cam) {
  for (const m of state.world.obsidianMonoliths) {
    const sx = m.x - cam.x, sy = m.y - cam.y;
    if (sx < -160 || sy < -260 || sx > ctx.canvas.width + 160 || sy > ctx.canvas.height + 260) continue;
    ctx.fillStyle = '#17131f';
    ctx.beginPath();
    ctx.moveTo(sx - m.w / 2, sy); ctx.lineTo(sx - m.w * 0.32, sy - m.h);
    ctx.lineTo(sx + m.w * 0.18, sy - m.h - 26); ctx.lineTo(sx + m.w / 2, sy - m.h * 0.72);
    ctx.lineTo(sx + m.w / 2, sy); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,122,42,0.9)'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sx - 8, sy - m.h * 0.85); ctx.lineTo(sx + 4, sy - m.h * 0.55); ctx.lineTo(sx - 6, sy - m.h * 0.3);
    ctx.stroke();
    ctx.fillStyle = 'rgba(123,47,247,0.25)';
    ctx.beginPath(); ctx.ellipse(sx, sy + 4, m.w * 0.62, 10, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawGlowMushroomGrove(ctx, state, cam, t) {
  const g = state.world.glowMushroomGrove;
  const sx = g.x - cam.x, sy = g.y - cam.y;
  if (sx < -320 || sy < -320 || sx > ctx.canvas.width + 320 || sy > ctx.canvas.height + 320) return;
  const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, g.r);
  glow.addColorStop(0, 'rgba(89,242,208,0.30)'); glow.addColorStop(1, 'rgba(89,242,208,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(sx, sy, g.r, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.4, r = 40 + (i % 4) * 48;
    const mx = sx + Math.cos(a) * r, my = sy + Math.sin(a) * r * 0.6;
    const pulse = 0.75 + Math.sin(t * 2 + i) * 0.25;
    ctx.fillStyle = '#2b6f5e';
    ctx.fillRect(mx - 3, my - 12, 6, 14);
    ctx.fillStyle = `rgba(89,242,208,${pulse})`;
    ctx.beginPath(); ctx.arc(mx, my - 14, 11 + (i % 3) * 3, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(mx - 4, my - 18, 2, 0, Math.PI * 2); ctx.arc(mx + 4, my - 16, 1.6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawResourceNode(ctx, state, cam, n, t, nearest) {
  const sx = n.x - cam.x, sy = n.y - cam.y;
  if (sx < -90 || sy < -120 || sx > ctx.canvas.width + 90 || sy > ctx.canvas.height + 120) return;
  const isNear = nearest === n;
  if (isNear) {
    ctx.strokeStyle = 'rgba(255,215,0,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(sx, sy + 6, 46, 18, 0, 0, Math.PI * 2); ctx.stroke();
  }
  if (n.amount <= 0) {
    // Tunggul / sisa node yang sedang respawn.
    ctx.fillStyle = '#4a3826';
    ctx.beginPath(); ctx.ellipse(sx, sy, 20, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = 'bold 12px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('regrowing…', sx, sy - 14);
    return;
  }
  if (n.kind === 'tree') {
    const sway = Math.sin(t * 1.4 + n.seed) * 3;
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(sx - 6, sy - 26, 12, 34);
    ctx.fillStyle = '#e8491d';
    ctx.beginPath(); ctx.arc(sx + sway, sy - 58, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7a3c';
    ctx.beginPath(); ctx.arc(sx - 10 + sway, sy - 66, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(sx + 8 + sway, sy - 50, 10, 0, Math.PI * 2); ctx.fill();
  } else if (n.kind === 'rock') {
    ctx.fillStyle = '#17131f';
    ctx.beginPath();
    ctx.moveTo(sx - 30, sy + 8); ctx.lineTo(sx - 18, sy - 26); ctx.lineTo(sx + 8, sy - 32);
    ctx.lineTo(sx + 30, sy - 6); ctx.lineTo(sx + 22, sy + 10); ctx.lineTo(sx - 20, sy + 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,122,42,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx - 10, sy - 20); ctx.lineTo(sx + 2, sy - 8); ctx.lineTo(sx + 12, sy - 16); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.ellipse(sx - 8, sy - 18, 12, 6, -0.5, 0, Math.PI * 2); ctx.fill();
  } else {
    // Semak berry.
    ctx.fillStyle = '#1e5c34';
    ctx.beginPath(); ctx.arc(sx, sy - 8, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e7d4f';
    ctx.beginPath(); ctx.arc(sx - 14, sy - 2, 16, 0, Math.PI * 2); ctx.arc(sx + 14, sy - 2, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff2e63';
    const bob = Math.sin(t * 2 + n.seed) * 1.5;
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + n.seed;
      ctx.beginPath(); ctx.arc(sx + Math.cos(a) * 16, sy - 8 + Math.sin(a) * 10 + bob, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawVolcanicWorld(ctx, state, cam, t) {
  drawGround(ctx, state, cam, t);
  drawLavaRiver(ctx, state, cam, t);
  drawObsidianMonoliths(ctx, state, cam);
  drawGlowMushroomGrove(ctx, state, cam, t);
  const nearest = nearestGatherableNode(state);
  for (const n of state.world.nodes) drawResourceNode(ctx, state, cam, n, t, nearest);
}
