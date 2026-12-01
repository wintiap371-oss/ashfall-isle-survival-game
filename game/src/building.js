// building.js — bangunan: api unggun, shelter, obor. Bahan bakar, zona aman, gambar.

export function updateBuildings(state, dt) {
  for (const b of state.buildings) {
    if (b.kind === 'campfire' && b.fuel > 0) {
      b.fuel -= dt * (state.phase === 'night' ? 1.1 : 0.55);
      if (b.fuel < 0) b.fuel = 0;
    }
  }
}

export function campfireSafeRadiusAt(building) {
  return building.fuel > 0 ? building.safeRadius : 0;
}

function drawCampfire(ctx, b, cam, t) {
  const sx = b.x - cam.x, sy = b.y - cam.y;
  if (sx < -260 || sy < -260 || sx > ctx.canvas.width + 260 || sy > ctx.canvas.height + 260) return;
  const lit = b.fuel > 0;
  const fl = lit ? 1 + Math.sin(t * 9 + b.seed) * 0.16 + Math.sin(t * 21 + b.seed) * 0.07 : 0.25;
  // Lingkaran zona aman (samar, hanya saat menyala).
  if (lit) {
    ctx.strokeStyle = 'rgba(255,150,50,0.20)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 12]);
    ctx.beginPath(); ctx.arc(sx, sy, b.safeRadius, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Tumpukan batu.
  ctx.fillStyle = '#3a3230';
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + b.seed;
    ctx.beginPath(); ctx.arc(sx + Math.cos(a) * 26, sy + Math.sin(a) * 12, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Kayu bakar.
  ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx - 16, sy + 4); ctx.lineTo(sx + 16, sy - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx + 16, sy + 4); ctx.lineTo(sx - 16, sy - 6); ctx.stroke();
  if (lit) {
    // Api: tiga lapis nyala beranimasi.
    ctx.fillStyle = '#ff5a1f';
    ctx.beginPath();
    ctx.moveTo(sx - 15, sy - 2);
    ctx.quadraticCurveTo(sx - 12, sy - 34 * fl, sx, sy - 46 * fl);
    ctx.quadraticCurveTo(sx + 12, sy - 34 * fl, sx + 15, sy - 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(sx - 9, sy - 2);
    ctx.quadraticCurveTo(sx - 7, sy - 24 * fl, sx, sy - 32 * fl);
    ctx.quadraticCurveTo(sx + 7, sy - 24 * fl, sx + 9, sy - 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.moveTo(sx - 5, sy - 2);
    ctx.quadraticCurveTo(sx - 3, sy - 14 * fl, sx, sy - 20 * fl);
    ctx.quadraticCurveTo(sx + 3, sy - 14 * fl, sx + 5, sy - 2);
    ctx.closePath(); ctx.fill();
    // Bara beterbangan.
    ctx.fillStyle = 'rgba(255,179,71,0.9)';
    for (let i = 0; i < 4; i++) {
      const ey = sy - 30 - ((t * 42 + i * 23 + b.seed * 10) % 46);
      ctx.beginPath(); ctx.arc(sx + Math.sin(t * 3 + i * 2) * 12, ey, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('fire out — feed wood (5)', sx, sy - 44);
  }
}

function drawShelter(ctx, b, cam, t) {
  const sx = b.x - cam.x, sy = b.y - cam.y;
  if (sx < -160 || sy < -160 || sx > ctx.canvas.width + 160 || sy > ctx.canvas.height + 160) return;
  const scale = 1 + (b.level - 1) * 0.14;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(scale, scale);
  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 26, 62, 14, 0, 0, Math.PI * 2); ctx.fill();
  // Dinding kayu.
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(-52, -18, 104, 44);
  ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(i * 21, -18); ctx.lineTo(i * 21, 26); ctx.stroke();
  }
  // Atap segitiga dari daun + ranting.
  ctx.fillStyle = '#2e7d4f';
  ctx.beginPath();
  ctx.moveTo(-62, -16); ctx.lineTo(0, -72); ctx.lineTo(62, -16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3fae6a';
  ctx.beginPath();
  ctx.moveTo(-40, -16); ctx.lineTo(0, -58); ctx.lineTo(40, -16); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-62, -16); ctx.lineTo(0, -72); ctx.lineTo(62, -16); ctx.stroke();
  // Pintu + cahaya hangat dari dalam.
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(0, 2, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2412';
  ctx.fillRect(-11, -4, 22, 30);
  ctx.fillStyle = 'rgba(255,215,106,0.85)';
  ctx.fillRect(-7, 0, 14, 10);
  // Level penguat.
  if (b.level > 1) {
    ctx.fillStyle = '#7dff8a';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`Lv.${b.level}`, 0, -80);
  }
  ctx.restore();
}

export function drawBuildings(ctx, state, cam, t) {
  for (const b of state.buildings) {
    if (b.kind === 'campfire') drawCampfire(ctx, b, cam, t);
    else if (b.kind === 'shelter') drawShelter(ctx, b, cam, t);
  }
}
