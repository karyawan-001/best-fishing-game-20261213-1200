// scene.js — the postcard: a sky that slides from golden hour to
// lantern night, a volcano island on the horizon, layered water
// with fish moving under it, and the jetty with its fisher, lantern
// and bucket. Pure drawing plus the ambient school; the cast, the
// line and the fight live in fishing.js.

import { clamp, lerp, mixColor, css } from './rng.js';
import { drawFish } from './fish-art.js';
import { SPECIES } from './species.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 438;
export const FISHER = { x: 218, feetY: WATER_Y - 6, handX: 252, handY: 368 };

// Sky/sea keyframes across the evening: golden, dusk, night.
const KEYS = [
  { f: 0.00, skyTop: [62, 110, 165], skyMid: [242, 166, 90], skyLow: [255, 217, 160], seaTop: [46, 125, 150], seaDeep: [18, 62, 92], sun: [255, 236, 190], sunY: 300 },
  { f: 0.42, skyTop: [43, 58, 103], skyMid: [181, 82, 109], skyLow: [242, 140, 107], seaTop: [39, 96, 126], seaDeep: [15, 45, 72], sun: [255, 190, 130], sunY: 392 },
  { f: 0.76, skyTop: [17, 27, 58], skyMid: [52, 62, 112], skyLow: [122, 92, 122], seaTop: [26, 66, 102], seaDeep: [9, 32, 54], sun: [255, 170, 120], sunY: 452 },
  { f: 1.00, skyTop: [8, 16, 40], skyMid: [24, 38, 78], skyLow: [48, 64, 110], seaTop: [18, 52, 88], seaDeep: [6, 26, 46], sun: [240, 244, 255], sunY: 452 },
];

export function paletteAt(frac) {
  let a = KEYS[0], b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (frac >= KEYS[i].f && frac <= KEYS[i + 1].f) { a = KEYS[i]; b = KEYS[i + 1]; break; }
  }
  const t = clamp((frac - a.f) / Math.max(0.001, b.f - a.f), 0, 1);
  const out = { sunY: lerp(a.sunY, b.sunY, t) };
  for (const k of ['skyTop', 'skyMid', 'skyLow', 'seaTop', 'seaDeep', 'sun']) {
    out[k] = mixColor(a[k], b[k], t);
  }
  return out;
}

// The ambient school: silhouettes cruising under the surface so the
// water is never empty, whatever the cast is doing.
export function newSchool(rng) {
  const fish = [];
  for (let i = 0; i < 14; i++) {
    fish.push({
      sp: SPECIES[rng.int(0, 7)],
      x: rng.range(330, 1260),
      y: rng.range(WATER_Y + 46, H - 60),
      len: rng.range(38, 96),
      dir: rng.chance(0.5) ? 1 : -1,
      speed: rng.range(14, 42),
      wag: rng.range(0, 6.28),
      bob: rng.range(0, 6.28),
    });
  }
  return fish;
}

export function stepSchool(school, dt, t) {
  for (const f of school) {
    f.x += f.dir * f.speed * dt;
    f.wag += dt * (4 + f.speed * 0.08);
    if (f.x > 1360) { f.x = 1360; f.dir = -1; }
    if (f.x < 300) { f.x = 300; f.dir = 1; }
    f.y += Math.sin(t * 0.7 + f.bob) * 6 * dt;
    f.y = clamp(f.y, WATER_Y + 34, H - 44);
  }
}

function drawSky(ctx, pal, frac, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, css(pal.skyTop));
  g.addColorStop(0.55, css(pal.skyMid));
  g.addColorStop(1, css(pal.skyLow));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y);
  // stars fade in with the night
  const starA = clamp((frac - 0.62) / 0.3, 0, 1);
  if (starA > 0) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % W;
      const y = (i * 97.7) % 300;
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
      ctx.globalAlpha = starA * (0.35 + 0.65 * tw);
      ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }
  // sun sinking, then the moon takes its place
  const sunX = 905;
  if (pal.sunY < WATER_Y + 30) {
    const glow = ctx.createRadialGradient(sunX, pal.sunY, 8, sunX, pal.sunY, 210);
    glow.addColorStop(0, css(pal.sun, 0.85));
    glow.addColorStop(0.25, css(pal.sun, 0.35));
    glow.addColorStop(1, css(pal.sun, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 220, pal.sunY - 220, 440, 440);
    ctx.fillStyle = css(pal.sun);
    ctx.beginPath(); ctx.arc(sunX, pal.sunY, 42, 0, Math.PI * 2); ctx.fill();
  }
  if (frac > 0.7) {
    const mx = 1085, my = 96;
    ctx.fillStyle = 'rgba(240,244,255,0.16)';
    ctx.beginPath(); ctx.arc(mx, my, 58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eef2fb';
    ctx.beginPath(); ctx.arc(mx, my, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = css(pal.skyTop, 0.9);
    ctx.beginPath(); ctx.arc(mx + 13, my - 7, 26, 0, Math.PI * 2); ctx.fill();
  }
  // clouds: three drifting bands, lit from below
  for (let band = 0; band < 3; band++) {
    const cy = 66 + band * 74;
    const speed = 4 + band * 3;
    ctx.fillStyle = css(mixColor(pal.skyLow, [255, 255, 255], 0.35), 0.34 - band * 0.07);
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 330 + band * 140 + t * speed) % (W + 360)) - 180;
      const s = 46 + ((i * 37 + band * 19) % 40);
      ctx.beginPath();
      ctx.ellipse(cx, cy, s * 1.9, s * 0.42, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + s * 0.8, cy - s * 0.22, s * 1.1, s * 0.36, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - s * 0.9, cy - s * 0.1, s * 0.9, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // birds heading home
  ctx.strokeStyle = 'rgba(24,34,54,0.75)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((t * 26 + i * 190) % (W + 200)) - 100;
    const by = 92 + i * 26 + Math.sin(t * 1.3 + i * 2.1) * 7;
    const flap = Math.sin(t * 7 + i * 1.9) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
  // volcano island + nearer headland silhouettes
  ctx.fillStyle = css(mixColor(pal.skyTop, [20, 30, 52], 0.55), 0.92);
  ctx.beginPath();
  ctx.moveTo(560, WATER_Y);
  ctx.quadraticCurveTo(760, WATER_Y - 168, 905, WATER_Y - 196);
  ctx.quadraticCurveTo(1030, WATER_Y - 168, 1180, WATER_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,150,90,0.5)'; // crater ember at dusk
  ctx.beginPath(); ctx.ellipse(905, WATER_Y - 194, 17, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = css(mixColor(pal.skyTop, [14, 24, 42], 0.7), 0.95);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(150, WATER_Y - 84, 330, WATER_Y - 40);
  ctx.quadraticCurveTo(470, WATER_Y - 12, 600, WATER_Y);
  ctx.closePath(); ctx.fill();
}

function drawSea(ctx, pal, frac, t, spotTint) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, css(mixColor(pal.seaTop, spotTint, 0.25)));
  g.addColorStop(1, css(pal.seaDeep));
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path
  const sunX = 905;
  const glitterA = clamp(1 - Math.abs(frac - 0.35) * 1.5, 0.12, 0.9);
  for (let i = 0; i < 70; i++) {
    const y = WATER_Y + 6 + (i * 37.3) % (H - WATER_Y - 16);
    const spread = 26 + (y - WATER_Y) * 0.55;
    const x = sunX + Math.sin(i * 12.9 + t * 1.7) * spread;
    const w = 12 + ((i * 23) % 30) * (0.5 + (y - WATER_Y) / (H - WATER_Y));
    ctx.fillStyle = css(pal.sun, glitterA * (0.25 + 0.55 * Math.abs(Math.sin(t * 2.4 + i * 2.7))));
    ctx.fillRect(x - w / 2, y, w, 2.4);
  }
  // surface wave lines
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 5; row++) {
    const y = WATER_Y + 8 + row * 30;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const yy = y + Math.sin(x * 0.018 + t * (1.1 + row * 0.22) + row * 2.4) * 3.2;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // light rays under the surface while the sun is up
  const rayA = clamp(1 - frac * 1.25, 0, 0.16);
  if (rayA > 0.01) {
    ctx.fillStyle = `rgba(255,230,180,${rayA})`;
    for (let i = 0; i < 5; i++) {
      const x = 620 + i * 150 + Math.sin(t * 0.4 + i) * 18;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y);
      ctx.lineTo(x + 54, WATER_Y);
      ctx.lineTo(x + 130, H);
      ctx.lineTo(x + 30, H);
      ctx.closePath(); ctx.fill();
    }
  }
  // kelp and rocks on the bottom
  ctx.strokeStyle = 'rgba(24,80,60,0.85)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = 420 + i * 105 + ((i * 53) % 40);
    const sway = Math.sin(t * 0.9 + i * 1.4) * 13;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - 62, x + sway, H - 118 - (i % 3) * 26);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(16,38,54,0.9)';
  for (const [x, w, h] of [[520, 130, 34], [880, 170, 42], [1150, 120, 30]]) {
    ctx.beginPath();
    ctx.ellipse(x, H + 6, w / 2, h, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
}

function drawJetty(ctx, pal, frac, t) {
  const deckY = WATER_Y - 6;
  // posts into the water
  ctx.fillStyle = '#4a3423';
  for (const x of [36, 128, 220, 306]) {
    ctx.fillRect(x, deckY, 15, H - deckY);
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    ctx.fillRect(x, WATER_Y + 4 + Math.sin(t * 2 + x) * 2, 15, 3);
    ctx.fillStyle = '#4a3423';
  }
  // deck planks
  ctx.fillStyle = '#7a5636';
  ctx.fillRect(0, deckY - 13, 348, 15);
  ctx.fillStyle = '#8d683f';
  for (let x = 4; x < 344; x += 42) ctx.fillRect(x, deckY - 13, 36, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, deckY - 1, 348, 3);
  // crate + bucket with yesterday's ice
  ctx.fillStyle = '#96683c';
  ctx.fillRect(52, deckY - 52, 52, 39);
  ctx.strokeStyle = '#6e4a28'; ctx.lineWidth = 3;
  ctx.strokeRect(52, deckY - 52, 52, 39);
  ctx.beginPath(); ctx.moveTo(52, deckY - 52); ctx.lineTo(104, deckY - 13); ctx.stroke();
  ctx.fillStyle = '#3f6d8e';
  ctx.beginPath();
  ctx.moveTo(118, deckY - 34); ctx.lineTo(152, deckY - 34);
  ctx.lineTo(147, deckY - 13); ctx.lineTo(123, deckY - 13);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#cfe8f5';
  ctx.beginPath(); ctx.ellipse(135, deckY - 34, 17, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  // lantern post: the light the night is named for
  ctx.fillStyle = '#3c2a1a';
  ctx.fillRect(316, deckY - 118, 7, 118);
  ctx.fillRect(296, deckY - 124, 47, 7);
  const lampX = 306, lampY = deckY - 96;
  const nightGlow = clamp((frac - 0.45) / 0.4, 0.12, 1);
  const lg = ctx.createRadialGradient(lampX, lampY, 4, lampX, lampY, 190);
  lg.addColorStop(0, `rgba(255,196,96,${0.55 * nightGlow})`);
  lg.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(lampX - 195, lampY - 195, 390, 390);
  ctx.fillStyle = '#2e2118';
  ctx.fillRect(lampX - 11, lampY - 16, 22, 30);
  const flicker = 0.9 + Math.sin(t * 11) * 0.06 + Math.sin(t * 23.7) * 0.04;
  ctx.fillStyle = `rgba(255,${Math.round(196 * flicker)},96,${0.95 * nightGlow + 0.2})`;
  ctx.fillRect(lampX - 7, lampY - 12, 14, 22);
  // lantern light pooling on the water
  ctx.fillStyle = `rgba(255,196,96,${0.13 * nightGlow})`;
  ctx.beginPath();
  ctx.ellipse(lampX + 40, WATER_Y + 26, 150, 17, 0, 0, Math.PI * 2);
  ctx.fill();
}

// The fisher: hat, shirt, rolled trousers, bare feet, and an arm
// whose angle follows the rod (cast swing and fight lean).
export function drawFisher(ctx, lean, armAngle, t) {
  const { x, feetY } = FISHER;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.rotate(lean);
  const bob = Math.sin(t * 1.6) * 1.4;
  ctx.translate(0, bob);
  // legs
  ctx.strokeStyle = '#33566b';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-9, -8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, -52); ctx.lineTo(15, -8); ctx.stroke();
  ctx.fillStyle = '#c98d64'; // bare feet
  ctx.beginPath(); ctx.ellipse(-7, -3, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(18, -3, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
  // shirt torso
  ctx.fillStyle = '#c75146';
  ctx.beginPath();
  ctx.moveTo(-14, -52);
  ctx.quadraticCurveTo(-17, -92, -9, -104);
  ctx.lineTo(15, -104);
  ctx.quadraticCurveTo(21, -80, 16, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(-13, -84, 30, 7);
  ctx.fillRect(-14, -66, 31, 7);
  // head + straw hat
  ctx.fillStyle = '#d69c72';
  ctx.beginPath(); ctx.arc(4, -118, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c877';
  ctx.beginPath(); ctx.ellipse(4, -127, 27, 6.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(4, -131, 14, 8, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b5526d';
  ctx.fillRect(-10, -133, 28, 4.5);
  // arms reaching to the rod grip
  const hx = FISHER.handX - x, hy = FISHER.handY - feetY - bob;
  ctx.strokeStyle = '#d69c72';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(12, -96);
  ctx.quadraticCurveTo(30, -82 + armAngle * 10, hx, hy);
  ctx.stroke();
  ctx.strokeStyle = '#c75146';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(12, -96); ctx.lineTo(24, -86 + armAngle * 6); ctx.stroke();
  ctx.restore();
}

export function drawScene(ctx, state, school, t, frac) {
  const pal = paletteAt(frac);
  drawSky(ctx, pal, frac, t);
  drawSea(ctx, pal, frac, t, [64, 145, 160]);
  // ambient fish under the surface
  for (const f of school) {
    drawFish(ctx, f.sp, f.x, f.y, f.len, f.wag, {
      flip: f.dir < 0, alpha: 0.5, silhouette: true,
    });
  }
  drawJetty(ctx, pal, frac, t);
  return pal;
}
