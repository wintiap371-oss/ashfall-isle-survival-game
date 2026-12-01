// player.js — karakter castaway: gerak, animasi, serang obor, gather, damage.
// Karakter digambar BESAR (1,6x dari v1) agar langsung jadi pusat perhatian.

export const PLAYER_SPEED = 215;
export const PLAYER_RADIUS = 24;

export function createCastawayPlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, face: 1, moving: false,
    animT: 0, swingT: 0, swingDir: 1, gatherT: 0, hurtT: 0,
    torchOn: true, torchFuel: 100, attackCooldown: 0
  };
}

export function updateCastawayPlayer(state, dt) {
  const p = state.player;
  if (state.over) return;
  const k = state.keys;
  let mx = 0, my = 0;
  if (k['KeyW'] || k['ArrowUp']) my -= 1;
  if (k['KeyS'] || k['ArrowDown']) my += 1;
  if (k['KeyA'] || k['ArrowLeft']) mx -= 1;
  if (k['KeyD'] || k['ArrowRight']) mx += 1;
  const len = Math.hypot(mx, my) || 1;
  p.moving = (mx !== 0 || my !== 0);
  p.vx = (mx / len) * PLAYER_SPEED;
  p.vy = (my / len) * PLAYER_SPEED;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(60, Math.min(2540, p.x));
  p.y = Math.max(330, Math.min(1840, p.y));
  if (mx !== 0) p.face = mx > 0 ? 1 : -1;
  p.animT += dt * (p.moving ? 11 : 4);
  if (p.swingT > 0) p.swingT -= dt;
  if (p.gatherT > 0) p.gatherT -= dt;
  if (p.hurtT > 0) p.hurtT -= dt;
  if (p.attackCooldown > 0) p.attackCooldown -= dt;
  if (p.torchOn && p.torchFuel > 0) {
    p.torchFuel -= dt * 0.55;
    if (p.torchFuel <= 0) { p.torchFuel = 0; p.torchOn = false; }
  }
}

export function playerTorchSwing(state) {
  const p = state.player;
  if (state.over || p.attackCooldown > 0) return false;
  p.swingT = 0.34; p.attackCooldown = 0.42;
  p.swingDir = p.face;
  return true;
}

export function playerTakeDamage(state, amount) {
  const p = state.player;
  if (state.over || p.hurtT > 0.25) return;
  p.hurtT = 0.6;
  state.health = Math.max(0, state.health - amount);
  state.shake = Math.max(state.shake, 7);
  state.flash = 0.45;
}

export function drawCastawayPlayer(ctx, state, cam, t) {
  const p = state.player;
  const sx = p.x - cam.x, sy = p.y - cam.y;
  const bob = p.moving ? Math.sin(p.animT) * 3 : Math.sin(p.animT * 0.7) * 1.2;
  const hurt = p.hurtT > 0;
  ctx.save();
  ctx.translate(sx, sy);
  if (hurt && Math.floor(t * 18) % 2 === 0) ctx.globalAlpha = 0.45;
  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 20, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Kaki (animasi jalan).
  const step = p.moving ? Math.sin(p.animT) * 7 : 0;
  ctx.fillStyle = '#3a2412';
  ctx.fillRect(-11 + step, 8, 9, 14);
  ctx.fillRect(2 - step, 8, 9, 14);
  // Badan: tunik cokelat hangat + sabuk.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(-17, -16); ctx.quadraticCurveTo(0, -24 + bob * 0.4, 17, -16);
  ctx.lineTo(15, 10); ctx.lineTo(-15, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(-16, -2, 32, 5);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(-4, -2, 8, 5);
  // Kepala + rambut + bandana merah (ciri khas).
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(0, -26 + bob * 0.4, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e1a0c';
  ctx.beginPath(); ctx.arc(0, -29 + bob * 0.4, 12, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#d92b2b';
  ctx.fillRect(-12, -32 + bob * 0.4, 24, 5);
  ctx.fillRect(10 * p.face, -32 + bob * 0.4, 9, 4);
  // Mata (menghadap arah gerak).
  ctx.fillStyle = '#1a1210';
  ctx.beginPath(); ctx.arc(4 * p.face, -26 + bob * 0.4, 2, 0, Math.PI * 2); ctx.fill();
  // Lengan + obor (selalu di tangan, cahaya oranye).
  const armSwing = p.swingT > 0 ? Math.sin((0.34 - p.swingT) / 0.34 * Math.PI) * 1.1 : 0;
  const torchX = 20 * p.face, torchY = -12 + bob * 0.4 - armSwing * 8;
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(8 * p.face, -12 + bob * 0.4); ctx.lineTo(torchX, torchY); ctx.stroke();
  if (p.torchOn) {
    const fl = 1 + Math.sin(t * 9) * 0.18 + Math.sin(t * 23) * 0.08;
    ctx.fillStyle = '#ff7a1f';
    ctx.beginPath(); ctx.arc(torchX, torchY - 10, 9 * fl, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(torchX, torchY - 9, 5 * fl, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,122,31,0.35)';
    ctx.beginPath(); ctx.arc(torchX, torchY - 10, 20 * fl, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#3a3a3a';
    ctx.beginPath(); ctx.arc(torchX, torchY - 8, 6, 0, Math.PI * 2); ctx.fill();
  }
  // Ayunan serang: busur obor.
  if (p.swingT > 0) {
    const prog = 1 - p.swingT / 0.34;
    ctx.strokeStyle = `rgba(255,190,80,${0.9 - prog * 0.7})`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, -8, 52, -0.9 + prog * 1.8 * p.swingDir, -0.2 + prog * 1.8 * p.swingDir);
    ctx.stroke();
  }
  // Animasi gather: membungkuk + partikel handled by effects.
  if (p.gatherT > 0) {
    ctx.strokeStyle = 'rgba(255,215,0,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -6, 34, -0.6 + t * 4, 0.9 + t * 4); ctx.stroke();
  }
  ctx.restore();
}
