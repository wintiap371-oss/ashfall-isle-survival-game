// enemies.js — Ash Wraith: AI mengejar, menyerang, aura bayangan, efek damage.
// Wraith digambar BESAR (sekitar 2x pemain) agar terlihat sebagai ancaman nyata.

import { playerTakeDamage } from './player.js';

export const WRAITH_MAX_HP = 30;
export const WRAITH_HIT_DAMAGE = 12;

export function spawnAshWraith(state, x, y, big) {
  const w = {
    x, y, hp: WRAITH_MAX_HP, maxHp: WRAITH_MAX_HP,
    speed: 82 + Math.random() * 22, state: 'chase', stateT: 0,
    attackCooldown: 0, hurtT: 0, dieT: 0, lungeT: 0,
    seed: Math.random() * 10, size: big ? 1.35 : 1.0, flashT: 0
  };
  state.wraiths.push(w);
  return w;
}

export function spawnNightWraiths(state, count) {
  const p = state.player;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random();
    const d = 520 + Math.random() * 160;
    spawnAshWraith(state, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.7, i === 0);
  }
}

function campfireBlocksWraith(state, w) {
  for (const b of state.buildings) {
    if (b.kind !== 'campfire' || b.fuel <= 0) continue;
    if (Math.hypot(w.x - b.x, w.y - b.y) < b.safeRadius) return b;
  }
  return null;
}

export function updateAshWraiths(state, dt) {
  const p = state.player;
  for (const w of state.wraiths) {
    if (w.dieT > 0) { w.dieT -= dt; continue; }
    if (w.hurtT > 0) w.hurtT -= dt;
    if (w.flashT > 0) w.flashT -= dt;
    if (w.attackCooldown > 0) w.attackCooldown -= dt;
    if (w.lungeT > 0) w.lungeT -= dt;
    if (state.over) continue;
    const dx = p.x - w.x, dy = p.y - w.y;
    const dist = Math.hypot(dx, dy) || 1;
    const blocker = campfireBlocksWraith(state, w);
    if (blocker && dist > 90) {
      // Wraith mengintai di tepi cahaya api unggun, tidak berani masuk.
      w.state = 'prowl';
      const bx = blocker.x - w.x, by = blocker.y - w.y;
      const bd = Math.hypot(bx, by) || 1;
      if (bd > blocker.safeRadius + 6) {
        // Mendekat sampai tepi cahaya.
        w.x += (bx / bd) * 46 * dt;
        w.y += (by / bd) * 46 * dt;
      } else {
        // Mengorbit di tepi cahaya.
        const tx = -by / bd, ty = bx / bd;
        const dir = w.seed > 5 ? 1 : -1;
        w.x += tx * dir * 30 * dt;
        w.y += ty * dir * 30 * dt;
      }
      // Api menyala = Wraith tidak boleh mendekati pemain.
      const ddx = w.x - p.x, ddy = w.y - p.y;
      const dd = Math.hypot(ddx, ddy) || 1;
      if (dd < 150) {
        w.x += (ddx / dd) * 90 * dt;
        w.y += (ddy / dd) * 90 * dt;
      }
    } else if (dist > 62) {
      w.state = 'chase';
      w.x += (dx / dist) * w.speed * dt;
      w.y += (dy / dist) * w.speed * dt;
    } else {
      w.state = 'attack';
      if (w.attackCooldown <= 0) {
        w.attackCooldown = 1.25;
        w.lungeT = 0.3;
        playerTakeDamage(state, WRAITH_HIT_DAMAGE);
        state.floats.push({ x: p.x, y: p.y - 46, text: `-${WRAITH_HIT_DAMAGE}`, color: '#ff3b3b', t: 0, life: 1.1, size: 24 });
      }
    }
    w.stateT += dt;
  }
  state.wraiths = state.wraiths.filter(w => !(w.hp <= 0 && w.dieT <= 0));
}

export function wraithTorchHit(state, range, damage) {
  const p = state.player;
  let hitAny = false;
  for (const w of state.wraiths) {
    if (w.hp <= 0) continue;
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    const ang = Math.atan2(w.y - p.y, w.x - p.x);
    const facingAng = p.face > 0 ? 0 : Math.PI;
    let diff = Math.abs(ang - facingAng);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (d < range && diff < 1.5) {
      w.hp -= damage;
      w.hurtT = 0.35; w.flashT = 0.22;
      state.floats.push({ x: w.x, y: w.y - 70, text: `-${damage}`, color: '#ffd76a', t: 0, life: 0.9, size: 22 });
      hitAny = true;
      if (w.hp <= 0) {
        w.dieT = 0.7;
        state.kills += 1;
        state.score += 15;
        state.inv.berry += 1;
        state.floats.push({ x: w.x, y: w.y - 96, text: '+1 Berry', color: '#ff5c8a', t: 0, life: 1.2, size: 18 });
      }
    }
  }
  return hitAny;
}

export function drawAshWraiths(ctx, state, cam, t) {
  for (const w of state.wraiths) {
    if (w.hp <= 0 && w.dieT <= 0) continue;
    const sx = w.x - cam.x, sy = w.y - cam.y;
    if (sx < -160 || sy < -200 || sx > ctx.canvas.width + 160 || sy > ctx.canvas.height + 200) continue;
    const s = 62 * w.size;
    const dying = w.hp <= 0;
    const fade = dying ? Math.max(0, w.dieT / 0.7) : 1;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.globalAlpha = fade;
    const hover = Math.sin(t * 2.2 + w.seed) * 5;
    const lunge = w.lungeT > 0 ? (0.3 - w.lungeT) * 46 : 0;
    const dirX = state.player.x > w.x ? 1 : -1;
    ctx.translate(lunge * dirX, hover);
    // Aura bayangan bergerak.
    const aura = ctx.createRadialGradient(0, -s * 0.4, 6, 0, -s * 0.4, s * 1.25);
    aura.addColorStop(0, 'rgba(123,47,247,0.34)');
    aura.addColorStop(0.6, 'rgba(60,10,90,0.20)');
    aura.addColorStop(1, 'rgba(60,10,90,0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(0, -s * 0.4, s * 1.25, 0, Math.PI * 2); ctx.fill();
    // Sayap asap ungu.
    ctx.fillStyle = 'rgba(90,30,160,0.55)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 8, -s * 0.75);
      ctx.quadraticCurveTo(side * s * 0.95, -s * 1.05 + Math.sin(t * 3 + w.seed) * 8, side * s * 0.8, -s * 0.25);
      ctx.quadraticCurveTo(side * s * 0.5, -s * 0.5, side * 10, -s * 0.3);
      ctx.closePath(); ctx.fill();
    }
    // Tubuh bayangan: jubah berasap dengan ujung bergerigi.
    const bodyGrad = ctx.createLinearGradient(0, -s * 1.05, 0, s * 0.35);
    bodyGrad.addColorStop(0, '#241031');
    bodyGrad.addColorStop(0.6, '#0d0714');
    bodyGrad.addColorStop(1, '#050308');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.05);
    ctx.quadraticCurveTo(s * 0.52, -s * 0.85, s * 0.42, -s * 0.1);
    for (let i = 0; i < 4; i++) {
      const fx = s * 0.42 - i * s * 0.21;
      ctx.lineTo(fx, s * 0.32 - (i % 2) * s * 0.14);
      ctx.lineTo(fx - s * 0.1, s * 0.05);
    }
    ctx.quadraticCurveTo(-s * 0.42, -s * 0.1, -s * 0.52, -s * 0.85);
    ctx.quadraticCurveTo(-s * 0.3, -s * 1.05, 0, -s * 1.05);
    ctx.closePath(); ctx.fill();
    // Cakar panjang.
    ctx.strokeStyle = '#c9a7ff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (let f = 0; f < 3; f++) {
        const cy = -s * 0.42 + f * s * 0.14;
        ctx.beginPath();
        ctx.moveTo(side * s * 0.34, cy);
        ctx.lineTo(side * s * 0.62, cy + 6 + Math.sin(t * 4 + f) * 3);
        ctx.stroke();
      }
    }
    // Mata merah menyala (besar, jelas).
    const eyeGlow = 0.8 + Math.sin(t * 5 + w.seed) * 0.2;
    ctx.fillStyle = `rgba(255,34,34,${eyeGlow})`;
    ctx.beginPath(); ctx.ellipse(-s * 0.14, -s * 0.82, 7.5, 5, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.14, -s * 0.82, 7.5, 5, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-s * 0.14, -s * 0.82, 2, 0, Math.PI * 2); ctx.arc(s * 0.14, -s * 0.82, 2, 0, Math.PI * 2); ctx.fill();
    // Mulut gelap berasap.
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.beginPath(); ctx.ellipse(0, -s * 0.6, 9, 5 + Math.sin(t * 3 + w.seed) * 2, 0, 0, Math.PI * 2); ctx.fill();
    // Kilat saat kena pukul.
    if (w.flashT > 0) {
      ctx.globalAlpha = fade * 0.65;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, -s * 0.45, s * 0.55, 0, Math.PI * 2); ctx.fill();
    }
    // Bar HP kecil di atas Wraith.
    if (w.hp < w.maxHp && !dying) {
      ctx.globalAlpha = fade;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(-26, -s * 1.22, 52, 7);
      ctx.fillStyle = '#ff2222';
      ctx.fillRect(-25, -s * 1.22 + 1, 50 * (w.hp / w.maxHp), 5);
    }
    ctx.restore();
  }
}
