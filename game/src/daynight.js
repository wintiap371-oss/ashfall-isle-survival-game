// daynight.js — the day/night rhythm and the falling volcanic ash.
// One day is 120 seconds: 75 seconds of daylight, then 45 seconds of
// night. Nights get more dangerous (see enemy.js). The module also owns
// the ash particles that drift down all day and the ember rain that
// sometimes falls at night. Ember motes burn out as they land instead
// of piling up forever.
import { makeRng } from './random.js';

export const DAY_LENGTH = 120; // seconds per full day
export const DAY_SECONDS = 75; // daylight within a day
export const NIGHT_SECONDS = 45; // night within a day

export function createDayNight(seed) {
  const rng = makeRng(seed);
  const particles = [];
  for (let i = 0; i < 90; i++) {
    particles.push({
      x: rng.range(0, 1280),
      y: rng.range(0, 720),
      size: rng.range(1, 3.2),
      fall: rng.range(14, 42),
      drift: rng.range(-12, 12),
      ember: false,
      life: Infinity,
    });
  }
  return {
    day: 1, // day number, starting at 1
    t: 0, // seconds elapsed in the current day
    particles,
    emberTimer: 8,
    // 'day' or 'night' for the current moment.
    phase() {
      return this.t < DAY_SECONDS ? 'day' : 'night';
    },
    // 0..1 progress through the current phase.
    phaseProgress() {
      return this.phase() === 'day' ? this.t / DAY_SECONDS : (this.t - DAY_SECONDS) / NIGHT_SECONDS;
    },
    // A human name for the time of day: Morning, Day, Dusk, Night, Dawn.
    phaseName() {
      if (this.phase() === 'day') {
        if (this.t < 30) return 'Morning';
        if (this.t < DAY_SECONDS - 10) return 'Day';
        return 'Dusk';
      }
      const p = (this.t - DAY_SECONDS) / NIGHT_SECONDS;
      return p > 0.86 ? 'Dawn' : 'Night';
    },
    // 0 = noon, 1 = deep night. Drives the sky colour and light level.
    darkness() {
      if (this.phase() === 'day') {
        // Dusk creeps in during the last 10 seconds of daylight.
        const dusk = Math.max(0, (this.t - (DAY_SECONDS - 10)) / 10);
        return dusk * 0.35;
      }
      const p = (this.t - DAY_SECONDS) / NIGHT_SECONDS;
      // Night deepens, then dawn breaks in the last 6 seconds.
      if (p > 0.86) return 1 - ((p - 0.86) / 0.14) * 0.65;
      return 0.35 + p * 0.65;
    },
    // Advance the clock by dt seconds. Returns 'night-start' or
    // 'dawn' when a boundary is crossed, otherwise null.
    update(dt, viewW, viewH) {
      const wasNight = this.phase() === 'night';
      this.t += dt;
      let event = null;
      if (this.t >= DAY_LENGTH) {
        this.t -= DAY_LENGTH;
        this.day += 1;
        event = 'dawn';
      } else if (!wasNight && this.phase() === 'night') {
        event = 'night-start';
      }
      // Ash drifts down across the viewport; embers burn out on landing.
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.y += p.fall * dt;
        p.x += (p.drift + Math.sin(this.t * 0.7 + p.size * 5) * 8) * dt;
        if (p.ember) p.life -= dt;
        if (p.ember && (p.life <= 0 || p.y > viewH + 4)) {
          this.particles.splice(i, 1);
          continue;
        }
        if (p.y > viewH + 4) {
          p.y = -4;
          p.x = rng.range(0, viewW);
        }
        if (p.x < -4) p.x = viewW + 4;
        if (p.x > viewW + 4) p.x = -4;
      }
      // Ember rain: short bursts on some nights.
      this.emberTimer -= dt;
      if (this.emberTimer <= 0) {
        this.emberTimer = rng.range(9, 18);
        const night = this.phase() === 'night';
        for (let i = 0; i < (night ? 14 : 5); i++) {
          this.particles.push({
            x: rng.range(0, viewW),
            y: -6,
            size: rng.range(1.5, 3),
            fall: rng.range(60, 120),
            drift: rng.range(-20, 20),
            ember: true,
            life: rng.range(4, 8),
          });
        }
      }
      return event;
    },
  };
}

// Sun / moon glyph and a short clock label for the HUD.
export function clockLabel(dn) {
  const mins = Math.floor(dn.t * 2); // a 120s day maps to 24h
  const hh = String(Math.floor(mins / 60) % 24).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  const icon = dn.phase() === 'day' ? '☀' : '☾';
  return `${icon} Day ${dn.day} · ${hh}:${mm}`;
}
