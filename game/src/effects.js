// effects.js — partikel abu/bara/asap, teks melayang, cahaya api, guncangan layar.

export function createParticleField(count) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    parts.push({
      x: Math.random() * 1280, y: Math.random() * 720,
      vx: -12 - Math.random() * 22, vy: 8 + Math.random() * 16,
      size: 1 + Math.random() * 2.4, kind: Math.random() < 0.75 ? 'ash' : 'ember',
      drift: Math.random() * 10
    });
  }
  return parts;
}

export function updateAmbientParticles(state, dt) {
  for (const p of state.particles) {
    p.x += (p.vx + Math.sin(state.time * 0.8 + p.drift) * 8) * dt;
    p.y += p.vy * dt;
    if (p.y > 730) { p.y = -10; p.x = Math.random() * 1300; }
    if (p.x < -20) p.x = 1300;
  }
  for (const f of state.floats) {
    f.t += dt;
    f.y -= 34 * dt;
  }
  state.floats = state.floats.filter(f => f.t < f.life);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 22);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.4);
}

export function drawAmbientParticles(ctx, state) {
  for (const p of state.particles) {
    if (p.kind === 'ash') {
      ctx.fillStyle = 'rgba(230,225,220,0.55)';
    } else {
      ctx.fillStyle = 'rgba(255,140,50,0.8)';
    }
    ctx.fillRect(p.x, p.y, p.size, p.size);
  }
}

export function drawFloatingTexts(ctx, state, cam) {
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    const a = 1 - f.t / f.life;
    ctx.globalAlpha = a;
    ctx.font = `bold ${f.size}px Trebuchet MS, sans-serif`;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x - cam.x, f.y - cam.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
  }
  ctx.globalAlpha = 1;
}

export function drawVolcanicLighting(ctx, state, cam) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  // Cahaya api: api unggun, lava, jamur, obor (mode lighter).
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  function glowAt(x, y, r, color, alpha) {
    const sx = x - cam.x, sy = y - cam.y;
    if (sx < -r || sy < -r || sx > w + r || sy > h + r) return;
    const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, r);
    g.addColorStop(0, color.replace('A', alpha.toFixed(2)));
    g.addColorStop(1, color.replace('A', '0'));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
  }
  for (const b of state.buildings) {
    if (b.kind === 'campfire' && b.fuel > 0) {
      const flick = 1 + Math.sin(state.time * 9 + b.seed) * 0.08;
      glowAt(b.x, b.y - 10, b.safeRadius * flick, 'rgba(255,122,31,A)', 0.30);
    }
  }
  const p = state.player;
  if (p.torchOn) glowAt(p.x + 20 * p.face, p.y - 12, 190, 'rgba(255,150,50,A)', 0.22);
  // Sungai lava + air terjun lava.
  for (const lp of state.world.lavaRiver) glowAt(lp.x, lp.y, 120, 'rgba(255,90,31,A)', 0.16);
  glowAt(state.world.lavafall.x + 75, state.world.lavafall.y + 90, 170, 'rgba(255,90,31,A)', 0.22);
  const g = state.world.glowMushroomGrove;
  glowAt(g.x, g.y, g.r, 'rgba(89,242,208,A)', 0.14);
  ctx.restore();
  // Tint waktu: siang hangat terang, senja oranye-ungu, malam gelap ungu (tetap terlihat).
  let tint, alpha;
  if (state.phase === 'day') { tint = '255,214,140'; alpha = 0.13; }
  else if (state.phase === 'dusk') { tint = '255,110,60'; alpha = 0.16; }
  else { tint = '38,16,68'; alpha = 0.42; }
  ctx.fillStyle = `rgba(${tint},${alpha})`;
  ctx.fillRect(0, 0, w, h);
  // Vignette malam.
  if (state.phase !== 'day') {
    const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
    vg.addColorStop(0, 'rgba(10,4,20,0)');
    vg.addColorStop(1, 'rgba(10,4,20,0.5)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }
  // Kilat merah saat kena damage.
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,30,30,${state.flash * 0.28})`;
    ctx.fillRect(0, 0, w, h);
  }
}

export function applyScreenShake(ctx, state) {
  if (state.shake > 0.3) {
    const s = state.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
}
