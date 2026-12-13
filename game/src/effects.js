// effects.js — the juice: splash droplets, expanding ripples,
// rising bubbles, sparkle bursts and floating words. Everything is
// pooled in plain arrays and stepped by the main loop; drawing is
// last, over the water, under the HUD.

export function newEffects() {
  return { drops: [], ripples: [], bubbles: [], sparks: [], words: [] };
}

export function splash(fx, rng, x, y, power = 1) {
  const n = Math.round(16 * power);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + rng.range(-0.75, 0.75);
    const v = rng.range(90, 300) * power;
    fx.drops.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      r: rng.range(1.6, 4.2), life: rng.range(0.45, 0.9), age: 0,
    });
  }
  ripple(fx, x, y, 26 * power);
  ripple(fx, x, y, 48 * power, 0.18);
}

export function ripple(fx, x, y, maxR, delay = 0) {
  fx.ripples.push({ x, y, r: 4, maxR, age: -delay, life: 1.15 });
}

export function bubbleTrail(fx, rng, x, y, n = 3) {
  for (let i = 0; i < n; i++) {
    fx.bubbles.push({
      x: x + rng.range(-8, 8), y: y + rng.range(-4, 10),
      r: rng.range(1.5, 4), vy: rng.range(-46, -24),
      wob: rng.range(0, 6.28), age: 0, life: rng.range(0.8, 1.6),
    });
  }
}

export function sparkleBurst(fx, rng, x, y, color = '#ffd166', n = 22) {
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, Math.PI * 2);
    const v = rng.range(40, 210);
    fx.sparks.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      r: rng.range(1.6, 3.6), color, age: 0, life: rng.range(0.5, 1.1),
    });
  }
}

export function floatWord(fx, x, y, text, color = '#ffffff', size = 30) {
  fx.words.push({ x, y, text, color, size, age: 0, life: 1.5 });
}

export function stepEffects(fx, dt) {
  for (const d of fx.drops) {
    d.age += dt; d.vy += 780 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
  }
  fx.drops = fx.drops.filter((d) => d.age < d.life);
  for (const r of fx.ripples) {
    r.age += dt;
    if (r.age > 0) r.r = 4 + (r.maxR - 4) * Math.min(1, r.age / r.life);
  }
  fx.ripples = fx.ripples.filter((r) => r.age < r.life);
  for (const b of fx.bubbles) {
    b.age += dt; b.y += b.vy * dt; b.x += Math.sin(b.wob + b.age * 7) * 14 * dt;
  }
  fx.bubbles = fx.bubbles.filter((b) => b.age < b.life);
  for (const s of fx.sparks) {
    s.age += dt; s.vy += 300 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
  }
  fx.sparks = fx.sparks.filter((s) => s.age < s.life);
  for (const w of fx.words) { w.age += dt; w.y -= 44 * dt; }
  fx.words = fx.words.filter((w) => w.age < w.life);
}

export function drawEffects(ctx, fx) {
  ctx.save();
  for (const r of fx.ripples) {
    if (r.age < 0) continue;
    const a = 0.55 * (1 - r.age / r.life);
    ctx.strokeStyle = `rgba(235,248,255,${a})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.30, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,250,255,0.9)';
  for (const d of fx.drops) {
    ctx.globalAlpha = 1 - d.age / d.life;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(220,242,255,0.75)';
  ctx.lineWidth = 1.2;
  for (const b of fx.bubbles) {
    ctx.globalAlpha = 0.8 * (1 - b.age / b.life);
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const s of fx.sparks) {
    ctx.globalAlpha = 1 - s.age / s.life;
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const w of fx.words) {
    const t = w.age / w.life;
    const pop = w.age < 0.16 ? 0.6 + (w.age / 0.16) * 0.55 : 1.15 - Math.min(0.15, (w.age - 0.16) * 0.4);
    ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
    ctx.font = `bold ${Math.round(w.size * pop)}px Georgia, serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(16,28,44,0.85)';
    ctx.strokeText(w.text, w.x, w.y);
    ctx.fillStyle = w.color;
    ctx.fillText(w.text, w.x, w.y);
  }
  ctx.restore();
}
