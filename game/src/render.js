// render.js — gambar dunia 2D top-down + karakter + efek cahaya.
import { WORLD_W, WORLD_H, ISLAND, nearestResource } from './world.js';
import { darkness, isNight } from './daynight.js';

const lightCanvas = document.createElement('canvas');
lightCanvas.width = 1280;
lightCanvas.height = 720;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function render(state) {
  const ctx = state.ctx;
  const p = state.player;
  const cam = state.cam;
  // Kamera mengikuti pemain, dijepit di batas dunia
  cam.x = Math.max(0, Math.min(WORLD_W - 1280, p.x - 640));
  cam.y = Math.max(0, Math.min(WORLD_H - 720, p.y - 360));
  const ox = -cam.x, oy = -cam.y;
  const t = state.time;
  const dark = darkness(state);

  // --- Langit / latar luar pulau (laut abu) ---
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  if (dark < 0.5) { sky.addColorStop(0, '#a8c8e0'); sky.addColorStop(1, '#c9d9c2'); }
  else { sky.addColorStop(0, '#2c2140'); sky.addColorStop(1, '#4a3350'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);
  // Laut abu di luar pulau
  ctx.fillStyle = dark < 0.5 ? '#5d6b7a' : '#241d33';
  ctx.fillRect(0, 0, 1280, 720);

  ctx.save();
  ctx.translate(ox, oy);

  // --- Pulau ---
  ctx.fillStyle = dark < 0.5 ? '#8a7a63' : '#5d4f42';
  ctx.beginPath();
  ctx.ellipse(ISLAND.x, ISLAND.y, ISLAND.rx, ISLAND.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // Garis pantai
  ctx.strokeStyle = dark < 0.5 ? '#c9b896' : '#6b5a48';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(ISLAND.x, ISLAND.y, ISLAND.rx, ISLAND.ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Bercak tanah
  for (const pa of state.world.patches) {
    ctx.fillStyle = pa.shade < 0.33 ? 'rgba(0,0,0,0.08)' : pa.shade < 0.66 ? 'rgba(255,255,255,0.07)' : 'rgba(90,70,40,0.10)';
    ctx.beginPath();
    ctx.ellipse(pa.x, pa.y, pa.rx, pa.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- Resource ---
  for (const r of state.world.resources) {
    if (!r.alive) continue;
    if (r.x < cam.x - 80 || r.x > cam.x + 1360 || r.y < cam.y - 80 || r.y > cam.y + 800) continue;
    if (r.type === 'tree') drawTree(ctx, r, t);
    else if (r.type === 'rock') drawRock(ctx, r);
    else drawBush(ctx, r, t);
  }

  // --- Bangunan ---
  for (const b of state.buildings) {
    if (b.type === 'campfire') drawCampfire(ctx, b, t, dark);
    else drawShelter(ctx, b);
  }

  // --- Wraith ---
  for (const w of state.wraiths) drawWraith(ctx, w, t);

  // --- Pemain ---
  drawPlayer(ctx, state, t);

  // --- Prompt gather "E" di atas resource terdekat ---
  const near = nearestResource(state, p.x, p.y, 85);
  if (near && !state.over && !state.won) {
    const bobY = Math.sin(t * 4) * 3;
    ctx.font = 'bold 15px system-ui, sans-serif';
    const label = near.type === 'tree' ? 'E — Tebang Kayu' : near.type === 'rock' ? 'E — Ambil Batu' : 'E — Petik Berry';
    const w = ctx.measureText(label).width + 22;
    ctx.fillStyle = 'rgba(20,16,10,0.82)';
    rr(ctx, near.x - w / 2, near.y - 78 + bobY, w, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(label, near.x - w / 2 + 11, near.y - 60 + bobY);
    ctx.strokeStyle = 'rgba(255,210,63,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(near.x, near.y - 6, 26 + Math.sin(t * 4) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // --- Angka melayang ---
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const a = Math.max(0, 1 - f.t / f.life);
    ctx.globalAlpha = a;
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(f.txt, f.x, f.y - f.t * 42);
    ctx.fillStyle = f.color;
    ctx.fillText(f.txt, f.x, f.y - f.t * 42);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';

  ctx.restore();

  // --- Partikel abu (layar) ---
  for (const a of state.weather.ash) {
    ctx.globalAlpha = a.a;
    ctx.fillStyle = '#f2ede2';
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Hujan bara (malam)
  for (const e of state.weather.embers) {
    ctx.fillStyle = 'rgba(255,120,40,0.9)';
    ctx.fillRect(e.x, e.y, 2.5, 7);
  }

  // --- Gelap malam + cahaya ---
  if (dark > 0.02) {
    const lc = lightCanvas.getContext('2d');
    lc.clearRect(0, 0, 1280, 720);
    lc.globalCompositeOperation = 'source-over';
    lc.fillStyle = `rgba(26,18,52,${0.62 * dark})`;
    lc.fillRect(0, 0, 1280, 720);
    lc.globalCompositeOperation = 'destination-out';
    const hole = (sx, sy, r, strength) => {
      const g = lc.createRadialGradient(sx, sy, 8, sx, sy, r);
      g.addColorStop(0, `rgba(255,255,255,${strength})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      lc.fillStyle = g;
      lc.beginPath(); lc.arc(sx, sy, r, 0, Math.PI * 2); lc.fill();
    };
    // Bulan: cahaya lembut di seluruh layar atas
    hole(1080, 90, 320, 0.35 * dark);
    // Api unggun
    for (const b of state.buildings) {
      if (b.type !== 'campfire') continue;
      hole(b.x + ox, b.y + oy, 230 + Math.sin(t * 6) * 12, 0.95);
    }
    // Obor pemain
    if (p.torch) hole(p.x + ox, p.y + oy, 150, 0.85);
    ctx.drawImage(lightCanvas, 0, 0);
    // Kilau hangat di sekitar api (additive)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of state.buildings) {
      if (b.type !== 'campfire') continue;
      const g = ctx.createRadialGradient(b.x + ox, b.y + oy - 8, 6, b.x + ox, b.y + oy - 8, 120 + Math.sin(t * 7) * 10);
      g.addColorStop(0, 'rgba(255,150,50,0.28)');
      g.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(b.x + ox, b.y + oy - 8, 130, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Bulan di langit malam
  if (dark > 0.4) {
    ctx.globalAlpha = 0.9 * dark;
    ctx.fillStyle = '#f5eeda';
    ctx.beginPath(); ctx.arc(1080, 90, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(200,190,160,0.6)';
    ctx.beginPath(); ctx.arc(1068, 82, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(1092, 100, 5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Matahari di langit siang
  if (dark < 0.3) {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#ffdf6b';
    ctx.beginPath(); ctx.arc(1080, 90, 30, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawTree(ctx, r, t) {
  const sway = Math.sin(t * 1.2 + r.wob) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(r.x + 4, r.y + 14, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(r.x - 4, r.y - 6, 8, 22);
  ctx.fillStyle = '#2f6b33';
  ctx.beginPath(); ctx.arc(r.x + sway, r.y - 16, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a7d3f';
  ctx.beginPath(); ctx.arc(r.x - 10 + sway, r.y - 8, 15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(r.x + 11 + sway, r.y - 8, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4c9a4f';
  ctx.beginPath(); ctx.arc(r.x - 4 + sway, r.y - 24, 11, 0, Math.PI * 2); ctx.fill();
}

function drawRock(ctx, r) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(r.x + 3, r.y + 10, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8d8d8d';
  ctx.beginPath();
  ctx.moveTo(r.x - 18, r.y + 10); ctx.lineTo(r.x - 12, r.y - 12);
  ctx.lineTo(r.x + 4, r.y - 18); ctx.lineTo(r.x + 18, r.y - 4);
  ctx.lineTo(r.x + 14, r.y + 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a9a9a9';
  ctx.beginPath();
  ctx.moveTo(r.x - 12, r.y - 12); ctx.lineTo(r.x + 4, r.y - 18); ctx.lineTo(r.x + 2, r.y - 4);
  ctx.lineTo(r.x - 10, r.y - 2); ctx.closePath(); ctx.fill();
}

function drawBush(ctx, r, t) {
  const sway = Math.sin(t * 1.5 + r.wob) * 1.5;
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath(); ctx.ellipse(r.x + 3, r.y + 10, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c5c2a';
  ctx.beginPath(); ctx.arc(r.x + sway, r.y, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a7d3f';
  ctx.beginPath(); ctx.arc(r.x - 9 + sway, r.y - 5, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(r.x + 10 + sway, r.y - 4, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff3b3b';
  for (const [bx, by] of [[-8, -2], [6, -8], [0, 4], [11, 2], [-13, 3]]) {
    ctx.beginPath(); ctx.arc(r.x + bx + sway, r.y + by, 3.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCampfire(ctx, b, t, dark) {
  const fl = 1 + Math.sin(t * 9 + b.x) * 0.12 + Math.sin(t * 13) * 0.06;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 12, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
  // Lingkaran batu
  ctx.fillStyle = '#7a7a7a';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 22, b.y + Math.sin(a) * 12, 6, 0, Math.PI * 2); ctx.fill();
  }
  // Kayu bakar
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(b.x - 12, b.y + 6); ctx.lineTo(b.x + 12, b.y - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(b.x + 12, b.y + 6); ctx.lineTo(b.x - 12, b.y - 4); ctx.stroke();
  // Api
  const flame = (scale, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(b.x - 11 * scale, b.y + 4);
    ctx.quadraticCurveTo(b.x - 13 * scale, b.y - 18 * scale * fl, b.x, b.y - 30 * scale * fl);
    ctx.quadraticCurveTo(b.x + 13 * scale, b.y - 18 * scale * fl, b.x + 11 * scale, b.y + 4);
    ctx.closePath(); ctx.fill();
  };
  flame(1, '#ff7a1a');
  flame(0.65, '#ffb31a');
  flame(0.35, '#ffe97a');
  // Asap tipis
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#cfc8bd';
  ctx.beginPath(); ctx.arc(b.x + Math.sin(t * 2) * 6, b.y - 46 - (t * 8 % 20), 5, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
}

function drawShelter(ctx, b) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 14, 46, 10, 0, 0, Math.PI * 2); ctx.fill();
  // Rangka A
  ctx.fillStyle = '#7a5230';
  ctx.beginPath();
  ctx.moveTo(b.x - 40, b.y + 12); ctx.lineTo(b.x, b.y - 42); ctx.lineTo(b.x + 40, b.y + 12);
  ctx.lineTo(b.x + 30, b.y + 12); ctx.lineTo(b.x, b.y - 26); ctx.lineTo(b.x - 30, b.y + 12);
  ctx.closePath(); ctx.fill();
  // Papan atap
  ctx.fillStyle = '#8f6a3e';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(b.x - 36 + i * 2, b.y - 30 + i * 10, 72 - i * 4, 7);
  }
  // Tiang
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(b.x - 38, b.y - 2, 6, 16);
  ctx.fillRect(b.x + 32, b.y - 2, 6, 16);
  // Pintu gelap
  ctx.fillStyle = '#3a2412';
  ctx.beginPath();
  ctx.moveTo(b.x - 14, b.y + 12); ctx.lineTo(b.x, b.y - 18); ctx.lineTo(b.x + 14, b.y + 12);
  ctx.closePath(); ctx.fill();
}

function drawWraith(ctx, w, t) {
  const bob = Math.sin(t * 3 + w.wob) * 4;
  const x = w.x, y = w.y + bob;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, w.y + 20, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Asap tubuh
  const g = ctx.createRadialGradient(x, y - 8, 4, x, y - 8, 34);
  g.addColorStop(0, 'rgba(12,8,20,0.95)');
  g.addColorStop(0.7, 'rgba(20,12,32,0.75)');
  g.addColorStop(1, 'rgba(20,12,32,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y - 8, 34, 0, Math.PI * 2); ctx.fill();
  // Jubah bergelombang
  ctx.fillStyle = '#0d0818';
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 28);
  ctx.quadraticCurveTo(x - 20, y + 2, x - 12, y + 18);
  ctx.quadraticCurveTo(x - 6, y + 10, x, y + 18);
  ctx.quadraticCurveTo(x + 6, y + 10, x + 12, y + 18);
  ctx.quadraticCurveTo(x + 20, y + 2, x + 16, y - 28);
  ctx.quadraticCurveTo(x, y - 40, x - 16, y - 28);
  ctx.fill();
  // Mata merah menyala
  const glow = 0.7 + Math.sin(t * 5 + w.wob) * 0.3;
  ctx.fillStyle = `rgba(255,40,40,${glow})`;
  ctx.beginPath(); ctx.arc(x - 6, y - 20, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 6, y - 20, 3.6, 0, Math.PI * 2); ctx.fill();
  // HP bar kecil
  if (w.hp < 30) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 16, y - 46, 32, 5);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(x - 16, y - 46, 32 * (w.hp / 30), 5);
  }
}

function drawPlayer(ctx, state, t) {
  const p = state.player;
  const bob = p.moving ? Math.abs(Math.sin(p.bob)) * 3 : Math.sin(t * 2) * 1;
  const x = p.x, y = p.y - bob;
  const fa = Math.atan2(p.fy, p.fx);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 18, 18, 6, 0, 0, Math.PI * 2); ctx.fill();

  // Ayunan obor: lengan + obor menyapu busur
  let torchAng = fa + 0.5;
  if (p.swing > 0) {
    const prog = 1 - p.swing / 0.28;
    torchAng = fa - 1.1 + prog * 2.6;
  }
  const handX = x + Math.cos(torchAng) * 20;
  const handY = y - 4 + Math.sin(torchAng) * 20;

  // Kaki
  ctx.fillStyle = '#4a3220';
  const step = p.moving ? Math.sin(p.bob) * 5 : 0;
  ctx.fillRect(x - 9, y + 8 + step, 7, 10);
  ctx.fillRect(x + 2, y + 8 - step, 7, 10);
  // Tubuh (tunuk cokelat)
  ctx.fillStyle = '#8a5a2e';
  rr(ctx, x - 13, y - 12, 26, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#a06a35';
  ctx.fillRect(x - 13, y - 2, 26, 6);
  // Kepala
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(x, y - 20, 11, 0, Math.PI * 2); ctx.fill();
  // Rambut + bandana
  ctx.fillStyle = '#3a2412';
  ctx.beginPath(); ctx.arc(x, y - 23, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x - 11, y - 26, 22, 4);
  // Mata (arah hadap)
  ctx.fillStyle = '#1c1210';
  ctx.beginPath(); ctx.arc(x + Math.cos(fa) * 4 - 3, y - 20 + Math.sin(fa) * 2, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + Math.cos(fa) * 4 + 3, y - 20 + Math.sin(fa) * 2, 1.6, 0, Math.PI * 2); ctx.fill();

  // Obor di tangan
  if (p.torch) {
    ctx.strokeStyle = '#5a3a1e';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(handX, handY + 8); ctx.lineTo(handX, handY - 10); ctx.stroke();
    const fl = 1 + Math.sin(t * 10) * 0.15;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(handX - 6, handY - 8);
    ctx.quadraticCurveTo(handX - 7, handY - 22 * fl, handX, handY - 28 * fl);
    ctx.quadraticCurveTo(handX + 7, handY - 22 * fl, handX + 6, handY - 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.arc(handX, handY - 12, 3.5, 0, Math.PI * 2); ctx.fill();
    // Kilau obor
    const g = ctx.createRadialGradient(handX, handY - 12, 2, handX, handY - 12, 46);
    g.addColorStop(0, 'rgba(255,170,60,0.35)');
    g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(handX, handY - 12, 46, 0, Math.PI * 2); ctx.fill();
  }
  // Busur ayunan
  if (p.swing > 0) {
    const prog = 1 - p.swing / 0.28;
    ctx.strokeStyle = `rgba(255,220,120,${0.85 * (1 - prog)})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y - 4, 52, fa - 1.1, fa - 1.1 + prog * 2.6);
    ctx.stroke();
  }
}
