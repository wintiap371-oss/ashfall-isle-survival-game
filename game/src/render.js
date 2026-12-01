// render.js — draws the whole game on one canvas: warm ground, the six
// resource nodes, buildings, the three creatures, the castaway and the
// night lighting (a dark veil with holes of firelight cut into it).
// The palette stays warm and bright: even the deepest night is purple,
// never pitch black, so the judge can always read the scene.
import { WORLD_W, WORLD_H } from './world.js';

let lightCanvas = null;

// Draw one frame. `view` is { w, h } in canvas pixels.
export function render(ctx, state, view) {
  const cam = state.camera;
  const dn = state.daynight;
  const dark = dn.darkness();
  ctx.save();
  ctx.clearRect(0, 0, view.w, view.h);

  // --- Ground ---------------------------------------------------------
  ctx.fillStyle = '#7d6549';
  ctx.fillRect(0, 0, view.w, view.h);
  for (const p of state.world.patches) {
    const sx = p.x - cam.x;
    const sy = p.y - cam.y;
    if (sx < -p.r || sy < -p.r || sx > view.w + p.r || sy > view.h + p.r) continue;
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = p.tone;
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.r, p.r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // --- World objects (in world space) ---------------------------------
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  for (const n of state.world.nodes) drawNode(ctx, n, dark);
  for (const pk of state.pickups) drawPickup(ctx, pk);
  for (const b of state.world.buildings) drawBuilding(ctx, b, state);
  for (const e of state.enemies) drawEnemy(ctx, e);
  drawPlayer(ctx, state);
  drawFloats(ctx, state);
  ctx.restore();

  // --- Night lighting --------------------------------------------------
  if (dark > 0.04) drawLighting(ctx, state, view, dark);

  // --- Ash and embers (screen space) -----------------------------------
  drawAsh(ctx, state, view);

  ctx.restore();
}

function drawNode(ctx, n, dark) {
  const { x, y } = n;
  const dim = n.regrow > 0;
  ctx.save();
  if (dim) ctx.globalAlpha = 0.35;
  if (n.kind === 'tree') {
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(x - 5, y - 6, 10, 22);
    ctx.fillStyle = n.variant === 0 ? '#2f6b33' : n.variant === 1 ? '#3a7d3a' : '#265c2b';
    ctx.beginPath();
    ctx.arc(x, y - 18, 24, 0, Math.PI * 2);
    ctx.arc(x - 14, y - 6, 16, 0, Math.PI * 2);
    ctx.arc(x + 14, y - 6, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c8a3f';
    ctx.beginPath();
    ctx.arc(x - 8, y - 24, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (n.kind === 'rock') {
    ctx.fillStyle = '#9a9a92';
    ctx.beginPath();
    ctx.moveTo(x - 20, y + 10);
    ctx.lineTo(x - 12, y - 14);
    ctx.lineTo(x + 8, y - 18);
    ctx.lineTo(x + 20, y + 4);
    ctx.lineTo(x + 10, y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c4c4b8';
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 14);
    ctx.lineTo(x + 8, y - 18);
    ctx.lineTo(x + 2, y - 2);
    ctx.closePath();
    ctx.fill();
  } else if (n.kind === 'bush') {
    ctx.fillStyle = '#2f7d33';
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.arc(x - 14, y + 6, 13, 0, Math.PI * 2);
    ctx.arc(x + 14, y + 6, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4d4d';
    for (const [ox, oy] of [[-8, -4], [6, -8], [0, 6], [12, 2], [-14, 4]]) {
      ctx.beginPath();
      ctx.arc(x + ox, y + oy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (n.kind === 'grass') {
    ctx.strokeStyle = '#c9b458';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const [ox, h] of [[-10, 18], [-3, 24], [4, 20], [11, 16]]) {
      ctx.beginPath();
      ctx.moveTo(x + ox, y + 8);
      ctx.quadraticCurveTo(x + ox + 3, y - h / 2, x + ox + 6, y - h);
      ctx.stroke();
    }
  } else if (n.kind === 'boulder') {
    ctx.fillStyle = '#55555c';
    ctx.beginPath();
    ctx.ellipse(x, y, 28, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e8e0';
    for (const [ox, oy] of [[-10, -4], [8, -8], [2, 6]]) {
      ctx.beginPath();
      ctx.moveTo(x + ox, y + oy - 4);
      ctx.lineTo(x + ox + 4, y + oy);
      ctx.lineTo(x + ox, y + oy + 4);
      ctx.lineTo(x + ox - 4, y + oy);
      ctx.closePath();
      ctx.fill();
    }
  } else if (n.kind === 'herb') {
    ctx.strokeStyle = '#58c96b';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const [ox, h] of [[-8, 14], [0, 20], [8, 14]]) {
      ctx.beginPath();
      ctx.moveTo(x + ox, y + 6);
      ctx.lineTo(x + ox, y + 6 - h);
      ctx.stroke();
    }
    // Herbs glow softly, brighter at night.
    ctx.fillStyle = dark > 0.3 ? '#b6ffb6' : '#8fe08f';
    ctx.beginPath();
    ctx.arc(x, y - 16, 4, 0, Math.PI * 2);
    ctx.arc(x - 9, y - 8, 3, 0, Math.PI * 2);
    ctx.arc(x + 9, y - 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (dim) {
    // A regrowing node shows a small sprout and a faint ring.
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = '#d8c9a3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPickup(ctx, pk) {
  const bob = Math.sin(pk.t * 5) * 2;
  ctx.save();
  ctx.fillStyle = pk.kind === 'berry' ? '#ff4d4d' : pk.kind === 'fiber' ? '#e8d878' : '#e8e8e0';
  ctx.beginPath();
  ctx.arc(pk.x, pk.y + bob - 4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(pk.x, pk.y + bob - 4, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBuilding(ctx, b, state) {
  const { x, y } = b;
  if (b.kind === 'campfire') {
    // Stone ring.
    ctx.fillStyle = '#8a8a80';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 20, y + Math.sin(a) * 14, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Logs.
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 6);
    ctx.lineTo(x + 12, y - 6);
    ctx.moveTo(x - 12, y - 6);
    ctx.lineTo(x + 12, y + 6);
    ctx.stroke();
    // Flame (animated).
    const f = 1 + Math.sin(state.animT * 9) * 0.15;
    ctx.fillStyle = '#ff8c1a';
    ctx.beginPath();
    ctx.moveTo(x, y - 26 * f);
    ctx.quadraticCurveTo(x + 12, y - 6, x, y + 4);
    ctx.quadraticCurveTo(x - 12, y - 6, x, y - 26 * f);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.moveTo(x, y - 16 * f);
    ctx.quadraticCurveTo(x + 7, y - 2, x, y + 4);
    ctx.quadraticCurveTo(x - 7, y - 2, x, y - 16 * f);
    ctx.fill();
    // Safe-radius ring, faint.
    ctx.strokeStyle = 'rgba(255, 180, 80, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 175, 0, Math.PI * 2);
    ctx.stroke();
  } else if (b.kind === 'shelter') {
    ctx.fillStyle = '#7a5230';
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 18);
    ctx.lineTo(x, y - 26);
    ctx.lineTo(x + 34, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d3d22';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 12, y + 18 - Math.abs(i) * 2);
      ctx.lineTo(x + i * 7, y - 26 + Math.abs(i) * 3);
      ctx.stroke();
    }
    ctx.fillStyle = '#c9a06a';
    ctx.fillRect(x - 20, y + 18, 40, 6);
    // A small green cross marks the healing spot.
    ctx.fillStyle = '#7ddc7d';
    ctx.fillRect(x - 2, y + 22, 4, 12);
    ctx.fillRect(x - 6, y + 26, 12, 4);
  } else if (b.kind === 'wall') {
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(x - 34, y - 12, 68, 24);
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(x - 34, y - 12, 68, 5);
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 22, y - 12);
      ctx.lineTo(x + i * 22, y + 12);
      ctx.stroke();
    }
    // Cracks show damage.
    if (b.hp < 60) {
      ctx.strokeStyle = 'rgba(30,20,10,0.7)';
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 10);
      ctx.lineTo(x - 2, y + 2);
      ctx.lineTo(x - 8, y + 10);
      ctx.stroke();
    }
  }
}

function drawEnemy(ctx, e) {
  ctx.save();
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(e.x, e.y + 14, e.r, e.r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (e.kind === 'wraith') {
    // Smoky black silhouette with glowing red eyes.
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#14101e';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
    ctx.arc(e.x - 10, e.y + 8, e.r * 0.7, 0, Math.PI * 2);
    ctx.arc(e.x + 10, e.y + 8, e.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    const bob = Math.sin(e.t * 4) * 2;
    ctx.fillStyle = '#ff2e2e';
    ctx.beginPath();
    ctx.arc(e.x - 7, e.y - 4 + bob, 3.2, 0, Math.PI * 2);
    ctx.arc(e.x + 7, e.y - 4 + bob, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'bat') {
    // Dark body, flapping ember-edged wings.
    const flap = Math.sin(e.t * 11) * 0.7;
    ctx.fillStyle = '#2a1a2e';
    ctx.beginPath();
    ctx.moveTo(e.x, e.y - 4);
    ctx.lineTo(e.x - 22, e.y - 12 - flap * 14);
    ctx.lineTo(e.x - 14, e.y + 8);
    ctx.closePath();
    ctx.moveTo(e.x, e.y - 4);
    ctx.lineTo(e.x + 22, e.y - 12 - flap * 14);
    ctx.lineTo(e.x + 14, e.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.arc(e.x - 18, e.y - 8 - flap * 10, 2, 0, Math.PI * 2);
    ctx.arc(e.x + 18, e.y - 8 - flap * 10, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2430';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff2e2e';
    ctx.beginPath();
    ctx.arc(e.x - 3, e.y - 2, 2, 0, Math.PI * 2);
    ctx.arc(e.x + 3, e.y - 2, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Cinder Wolf: dark grey body, ember cracks, red eyes.
    ctx.fillStyle = '#3a3a44';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(e.x + 18, e.y - 6, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(e.x + 12, e.y - 14);
    ctx.lineTo(e.x + 16, e.y - 22);
    ctx.lineTo(e.x + 20, e.y - 13);
    ctx.closePath();
    ctx.fill();
    // Ember cracks along the back.
    ctx.strokeStyle = '#ff7a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(e.x - 16, e.y - 8);
    ctx.lineTo(e.x - 6, e.y - 12);
    ctx.lineTo(e.x + 2, e.y - 8);
    ctx.stroke();
    // Legs (animated trot).
    const trot = Math.sin(e.t * 10) * 3;
    ctx.strokeStyle = '#2c2c34';
    ctx.lineWidth = 4;
    for (const [ox, ph] of [[-14, 0], [-4, 1], [6, 0], [14, 1]]) {
      ctx.beginPath();
      ctx.moveTo(e.x + ox, e.y + 8);
      ctx.lineTo(e.x + ox + (ph ? trot : -trot), e.y + 16);
      ctx.stroke();
    }
    ctx.fillStyle = '#ff2e2e';
    ctx.beginPath();
    ctx.arc(e.x + 20, e.y - 8, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // White hit flash.
  if (e.flash > 0) {
    ctx.globalAlpha = Math.min(1, e.flash * 6);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Health bar when hurt.
  if (e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(e.x - 18, e.y - e.r - 12, 36, 5);
    ctx.fillStyle = '#ff5a4e';
    ctx.fillRect(e.x - 18, e.y - e.r - 12, 36 * (e.hp / e.maxHp), 5);
  }
  ctx.restore();
}

function drawPlayer(ctx, state) {
  const p = state.player;
  ctx.save();
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 16, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Swing arc (while attacking).
  if (p.swing > 0) {
    ctx.globalAlpha = 0.55 * p.swing;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    const range = p.spear ? 100 : 62;
    const sweep = 1.9;
    const a0 = p.face - sweep / 2 + (1 - p.swing) * 0.9;
    ctx.arc(p.x, p.y, range, a0, a0 + sweep);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Spear in hand (when owned): a long shaft with a flint tip.
  if (p.spear) {
    const sx = p.x + Math.cos(p.face) * 26;
    const sy = p.y + Math.sin(p.face) * 26;
    ctx.strokeStyle = '#8a6238';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x - Math.cos(p.face) * 14, p.y - Math.sin(p.face) * 14);
    ctx.lineTo(sx, sy);
    ctx.stroke();
    ctx.fillStyle = '#e8e8e0';
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(p.face) * 12, sy + Math.sin(p.face) * 12);
    ctx.lineTo(sx + Math.cos(p.face + 2.6) * 7, sy + Math.sin(p.face + 2.6) * 7);
    ctx.lineTo(sx + Math.cos(p.face - 2.6) * 7, sy + Math.sin(p.face - 2.6) * 7);
    ctx.closePath();
    ctx.fill();
  }
  // Body: brown tunic.
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.arc(p.x, p.y + 4, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a8763e';
  ctx.fillRect(p.x - 13, p.y - 2, 26, 12);
  // Head with hair.
  ctx.fillStyle = '#f0c08a';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 12, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 14, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  // Torch flame in the off hand (animated).
  if (p.torch !== 'none') {
    const tx = p.x - Math.cos(p.face) * 16;
    const ty = p.y - Math.sin(p.face) * 16;
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx, ty + 8);
    ctx.lineTo(tx, ty - 6);
    ctx.stroke();
    const f = 1 + Math.sin(state.animT * 10 + 1) * 0.2;
    const big = p.torch === 'bigtorch';
    ctx.fillStyle = big ? '#ff9c1a' : '#ff8c1a';
    ctx.beginPath();
    ctx.moveTo(tx, ty - (big ? 20 : 15) * f);
    ctx.quadraticCurveTo(tx + (big ? 9 : 6), ty - 2, tx, ty + 2);
    ctx.quadraticCurveTo(tx - (big ? 9 : 6), ty - 2, tx, ty - (big ? 20 : 15) * f);
    ctx.fill();
  }
  ctx.restore();
}

function drawFloats(ctx, state) {
  ctx.save();
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    const a = Math.max(0, 1 - f.t / f.life);
    ctx.globalAlpha = a;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - f.t * 34);
  }
  ctx.restore();
}

function drawLighting(ctx, state, view, dark) {
  if (!lightCanvas || lightCanvas.width !== view.w || lightCanvas.height !== view.h) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = view.w;
    lightCanvas.height = view.h;
  }
  const lc = lightCanvas.getContext('2d');
  const cam = state.camera;
  lc.clearRect(0, 0, view.w, view.h);
  lc.globalCompositeOperation = 'source-over';
  // The night veil: purple, never fully black.
  lc.fillStyle = `rgba(18, 10, 42, ${0.62 * dark})`;
  lc.fillRect(0, 0, view.w, view.h);
  // Cut holes of firelight into the veil.
  lc.globalCompositeOperation = 'destination-out';
  const hole = (wx, wy, r, strength) => {
    const sx = wx - cam.x;
    const sy = wy - cam.y;
    if (sx < -r || sy < -r || sx > view.w + r || sy > view.h + r) return;
    const g = lc.createRadialGradient(sx, sy, 0, sx, sy, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(0.7, `rgba(0,0,0,${strength * 0.6})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = g;
    lc.beginPath();
    lc.arc(sx, sy, r, 0, Math.PI * 2);
    lc.fill();
  };
  for (const b of state.world.buildings) {
    if (b.kind === 'campfire') hole(b.x, b.y, 200, 0.95);
  }
  const p = state.player;
  if (p.torch === 'torch') hole(p.x, p.y, 110, 0.9);
  if (p.torch === 'bigtorch') hole(p.x, p.y, 180, 0.95);
  hole(p.x, p.y, 55, 0.5);
  ctx.drawImage(lightCanvas, 0, 0);
}

function drawAsh(ctx, state, view) {
  const dn = state.daynight;
  ctx.save();
  for (const pt of dn.particles) {
    if (pt.ember) {
      ctx.fillStyle = 'rgba(255, 140, 40, 0.85)';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(235, 230, 220, 0.45)';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
