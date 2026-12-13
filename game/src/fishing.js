// fishing.js — the cast and the fight. Charge a throw, watch the
// bobber, read the bite, then reel against a fish that surges:
// hold to gain line, ease off through the surge or the tension
// snaps it. Every number the HUD shows comes from here.

import { clamp, lerp } from './rng.js';
import { drawFish, fishLength } from './fish-art.js';
import { splash, ripple, bubbleTrail, sparkleBurst, floatWord } from './effects.js';
import { FISHER, WATER_Y } from './scene.js';
import { drawSpecies, rollCatch } from './species.js';
import { phaseOf, rod, bait, tensionCap, spendBait, recordCatch, toast } from './state.js';

export const CAST_MIN_X = 430;
export const CAST_MAX_X = 1210;

// Rod tip for a given bend (0 rest, 1 fully loaded) and swing.
export function rodTip(bend, swing = 0) {
  const baseA = -0.72 + swing;                 // rest angle, up-right
  const len = 235;
  const tipA = baseA + bend * 0.55;            // tip dragged toward water
  return {
    x: FISHER.handX + Math.cos(tipA) * len,
    y: FISHER.handY + Math.sin(tipA) * len,
    ctrlX: FISHER.handX + Math.cos(baseA + bend * 0.18) * len * 0.62,
    ctrlY: FISHER.handY + Math.sin(baseA + bend * 0.18) * len * 0.62,
  };
}

export function newCast(state) {
  return {
    power: 0,            // 0..1 charge
    powerDir: 1,
    bobber: null,        // {x, y, vx, vy, landed}
    castFrac: 0,         // how far out it landed, 0..1
    waitT: 0,            // time bobber has floated
    biteAt: 0,           // when the fish commits
    nibbles: [],         // fake dips before the real bite
    biteT: 0,            // time left in the hook window
    fish: null,          // the hooked catch {species, kg, value}
    fishX: 0, fishY: WATER_Y + 90,
    dist: 1,             // 1 far, 0 landed
    tension: 0,          // 0..~1.3 against tensionCap
    overT: 0,            // time spent over the cap
    surge: 0,            // seconds of surge left
    surgeIn: 0,          // seconds until next surge
    leap: null,          // {t} catch leap animation
  };
}

// --- charging and throwing -------------------------------------------

export function stepCharge(state, dt) {
  const c = state.cast;
  c.power += c.powerDir * dt * 0.85;
  if (c.power >= 1) { c.power = 1; c.powerDir = -1; }
  if (c.power <= 0) { c.power = 0; c.powerDir = 1; }
}

export function throwCast(state, fx) {
  const c = state.cast;
  const reach = rod(state).cast;
  const targetX = CAST_MIN_X + c.power * reach * (CAST_MAX_X - CAST_MIN_X);
  c.castFrac = clamp((targetX - CAST_MIN_X) / (CAST_MAX_X - CAST_MIN_X), 0, 1);
  const tip = rodTip(0.1, -0.5);
  const flight = 0.85 + c.power * 0.55;
  c.bobber = {
    x: tip.x, y: tip.y,
    vx: (targetX - tip.x) / flight,
    vy: (WATER_Y - tip.y) / flight - 0.5 * 900 * flight,
    landed: false, targetX,
  };
  spendBait(state);
  state.stats.casts += 1;
  state.mode = 'casting';
}

export function stepFlight(state, fx, dt) {
  const b = state.cast.bobber;
  b.vy += 900 * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.y >= WATER_Y && b.vy > 0) {
    b.y = WATER_Y;
    b.landed = true;
    splash(fx, state.rng, b.x, WATER_Y, 0.8);
    const c = state.cast;
    c.waitT = 0;
    // interest arrives sooner on good bait and far casts
    const lure = 1 - bait(state).luck * 0.8 - c.castFrac * 0.25;
    c.biteAt = state.rng.range(2.2, 5.2) * Math.max(0.45, lure);
    c.nibbles = [];
    const n = state.rng.int(0, 2);
    for (let i = 0; i < n; i++) c.nibbles.push(state.rng.range(0.7, c.biteAt - 0.5));
    state.mode = 'waiting';
  }
}

// --- waiting, nibbles, the bite --------------------------------------

export function stepWaiting(state, fx, dt, t) {
  const c = state.cast;
  c.waitT += dt;
  const b = c.bobber;
  b.y = WATER_Y + Math.sin(t * 2.2 + b.x * 0.02) * 2.6;
  if (c.nibbles.length && c.waitT >= c.nibbles[0]) {
    c.nibbles.shift();
    ripple(fx, b.x, WATER_Y + 2, 30);
    bubbleTrail(fx, state.rng, b.x, WATER_Y + 16, 2);
  }
  if (c.waitT >= c.biteAt) {
    c.fish = rollCatch(state.rng,
      drawSpecies(state.rng, state.spot, phaseOf(state), c.castFrac, bait(state)));
    c.biteT = 0.85 - c.fish.species.rarity * 0.07; // rare fish, quicker hands
    c.fishX = b.x;
    c.fishY = WATER_Y + 66;
    state.mode = 'bite';
    splash(fx, state.rng, b.x, WATER_Y, 0.65);
    floatWord(fx, b.x, WATER_Y - 64, '!', '#ffd166', 44);
  }
}

export function stepBite(state, fx, dt, t) {
  const c = state.cast;
  c.biteT -= dt;
  c.bobber.y = WATER_Y + 13 + Math.sin(t * 26) * 3; // dragged under, shaking
  if (state.rng.chance(dt * 14)) bubbleTrail(fx, state.rng, c.bobber.x, WATER_Y + 20, 2);
  if (c.biteT <= 0) {
    state.stats.escaped += 1;
    toast(state, 'It spat the hook and slipped away…');
    state.cast = null;
    state.mode = 'idle';
  }
}

// Tap during the bite: hook it. Tap while waiting: reel in empty,
// and a nibble means you scared whatever was sniffing.
export function tapHook(state, fx) {
  const c = state.cast;
  if (state.mode === 'bite') {
    state.stats.hooked += 1;
    c.dist = clamp(0.45 + c.castFrac * 0.55, 0.4, 1);
    c.tension = 0.25;
    c.overT = 0;
    c.surge = 0;
    c.surgeIn = state.rng.range(0.9, 1.8);
    splash(fx, state.rng, c.bobber.x, WATER_Y, 1.15);
    floatWord(fx, c.bobber.x, WATER_Y - 78, 'HOOKED!', '#ffffff', 34);
    state.mode = 'reeling';
    return 'hooked';
  }
  if (state.mode === 'waiting') {
    toast(state, c.nibbles.length || c.waitT > 1.4
      ? 'Too eager — you scared it off.' : 'Reeled in. Cast again.');
    state.cast = null;
    state.mode = 'idle';
    return 'empty';
  }
  return null;
}

// --- the fight ---------------------------------------------------------

export function stepReel(state, fx, dt, holding, t) {
  const c = state.cast;
  const fight = c.fish.species.fight;
  const cap = tensionCap(state);
  // surge cycle: telegraphed thrash, then a hard run
  if (c.surge > 0) {
    c.surge -= dt;
  } else {
    c.surgeIn -= dt;
    if (c.surgeIn <= 0) {
      c.surge = state.rng.range(0.55, 1.05);
      c.surgeIn = state.rng.range(1.1, 2.3) / (0.5 + fight);
      splash(fx, state.rng, c.fishX, WATER_Y, 0.9 + fight * 0.7);
      if (fight > 0.45) floatWord(fx, c.fishX, WATER_Y - 70, 'SURGE!', '#ff9d7a', 28);
    }
  }
  const surging = c.surge > 0;
  if (holding) {
    const gain = (0.30 - fight * 0.10) * (surging ? 0.35 : 1);
    c.dist -= gain * dt;
    c.tension += (0.55 + fight * 0.85 + (surging ? 1.15 : 0)) * dt;
  } else {
    c.dist += (0.045 + fight * 0.05 + (surging ? 0.10 : 0)) * dt;
    c.tension -= 1.5 * dt;
  }
  c.dist = clamp(c.dist, 0, 1.05);
  c.tension = clamp(c.tension, 0, cap * 1.35);
  // over the cap, the line starts to sing — then it goes
  if (c.tension > cap) {
    c.overT += dt;
    state.shake = Math.min(6, state.shake + dt * 26);
    if (c.overT > 0.38) {
      state.stats.snapped += 1;
      splash(fx, state.rng, c.fishX, WATER_Y, 1.3);
      floatWord(fx, c.fishX, WATER_Y - 84, 'SNAP!', '#ff7a6b', 38);
      toast(state, 'The line snapped! Ease off through the surge.');
      state.cast = null;
      state.mode = 'idle';
      return;
    }
  } else {
    c.overT = Math.max(0, c.overT - dt * 2);
  }
  if (c.dist >= 1.05) {
    state.stats.escaped += 1;
    toast(state, 'It ran to deep water and shook free…');
    state.cast = null;
    state.mode = 'idle';
    return;
  }
  // fish position: hauled toward the jetty, thrashing at the surface
  const nearX = 392, farX = c.bobber.x;
  c.fishX = lerp(nearX, farX, clamp(c.dist, 0, 1));
  c.fishY = WATER_Y + 26 + Math.sin(t * 9) * 7 + c.dist * 46;
  if (state.rng.chance(dt * (surging ? 22 : 7))) {
    splash(fx, state.rng, c.fishX + state.rng.range(-24, 24), WATER_Y, 0.5);
  }
  if (c.dist <= 0) landCatch(state, fx);
}

function landCatch(state, fx) {
  const c = state.cast;
  c.leap = { t: 0 };
  recordCatch(state, c.fish);
  state.card = { ...c.fish, at: state.time };
  splash(fx, state.rng, 392, WATER_Y, 1.5);
  sparkleBurst(fx, state.rng, 392, WATER_Y - 90,
    c.fish.species.rarity >= 3 ? '#ffd166' : '#bfe8ff', 26);
  floatWord(fx, 392, WATER_Y - 170, `+${c.fish.value} coins`, '#ffd166', 34);
  state.mode = 'caught';
}

export function stepCaught(state, dt) {
  const c = state.cast;
  if (c && c.leap) c.leap.t += dt;
}

// --- drawing the rod, line, bobber and hooked fish -------------------

export function drawTackle(ctx, state, t) {
  const c = state.cast;
  let bend = 0.06 + Math.sin(t * 1.6) * 0.015;
  let swing = 0;
  if (state.mode === 'charging' && c) swing = -0.55 * c.power;
  if (state.mode === 'casting') swing = 0.35;
  if (state.mode === 'bite') bend = 0.42;
  if (state.mode === 'reeling' && c) bend = clamp(0.25 + c.tension * 0.55, 0, 1);
  if (state.mode === 'caught') bend = 0.3;
  const tip = rodTip(bend, swing);
  // rod blank, tapered
  ctx.strokeStyle = '#5a3d24';
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const t0 = i / 5, t1 = (i + 1) / 5;
    const p0 = quad(FISHER.handX, FISHER.handY, tip.ctrlX, tip.ctrlY, tip.x, tip.y, t0);
    const p1 = quad(FISHER.handX, FISHER.handY, tip.ctrlX, tip.ctrlY, tip.x, tip.y, t1);
    ctx.lineWidth = 5.5 - i * 0.95;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
  }
  ctx.strokeStyle = '#2e2118'; // grip + reel
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(FISHER.handX - 16, FISHER.handY + 13);
  ctx.lineTo(FISHER.handX + 4, FISHER.handY - 3);
  ctx.stroke();
  ctx.fillStyle = '#8d99a6';
  ctx.beginPath(); ctx.arc(FISHER.handX + 2, FISHER.handY + 12, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5b6773';
  ctx.beginPath(); ctx.arc(FISHER.handX + 2, FISHER.handY + 12, 4, 0, Math.PI * 2); ctx.fill();

  if (!c || !c.bobber) return;
  const b = c.bobber;
  // the line: slack curve when waiting, taut and singing in the fight
  const taut = state.mode === 'reeling' || state.mode === 'bite';
  const sag = taut ? 6 : 46;
  const midX = (tip.x + b.x) / 2;
  const midY = Math.max(tip.y, b.y) + sag;
  ctx.strokeStyle = taut && c.tension > tensionCap(state) * 0.85
    ? 'rgba(255,122,107,0.95)' : 'rgba(240,246,250,0.85)';
  ctx.lineWidth = taut ? 2 : 1.4;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, b.x, state.mode === 'reeling' ? c.fishY - 8 : b.y - 6);
  ctx.stroke();

  if (state.mode === 'reeling' || state.mode === 'bite') {
    const sp = c.fish.species;
    const len = fishLength(sp, c.fish.kg);
    const thrash = state.mode === 'reeling' ? Math.sin(t * 17) * 0.16 : Math.sin(t * 9) * 0.08;
    ctx.save();
    ctx.translate(c.fishX, c.fishY);
    ctx.rotate(thrash - 0.12);
    ctx.translate(-c.fishX, -c.fishY);
    drawFish(ctx, sp, c.fishX, c.fishY, len, t * 13, {
      flip: true, glow: sp.rarity >= 3 ? 0.85 : 0.38,
    });
    ctx.restore();
  }
  if (state.mode === 'caught' && c.leap) {
    // the leap: arc out of the water toward the bucket
    const lt = clamp(c.leap.t / 0.9, 0, 1);
    const lx = lerp(392, 300, lt);
    const ly = WATER_Y - Math.sin(lt * Math.PI) * 150 - lt * 30;
    const sp = c.fish.species;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(-0.7 + lt * 1.5);
    ctx.translate(-lx, -ly);
    drawFish(ctx, sp, lx, ly, fishLength(sp, c.fish.kg), t * 16, {
      flip: true, glow: sp.rarity >= 2 ? 0.9 : 0.25,
    });
    ctx.restore();
  }
  // bobber: red over white, dipping with the bite
  if (state.mode !== 'reeling' && state.mode !== 'caught') {
    const dip = state.mode === 'bite' ? 9 : 0;
    ctx.save();
    ctx.translate(b.x, b.y + dip);
    ctx.fillStyle = '#f4f6f8';
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#e2483d';
    ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e2118';
    ctx.fillRect(-1.6, -17, 3.2, 9);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(0, -18, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function quad(x0, y0, cx, cy, x1, y1, t) {
  const u = 1 - t;
  return {
    x: u * u * x0 + 2 * u * t * cx + t * t * x1,
    y: u * u * y0 + 2 * u * t * cy + t * t * y1,
  };
}
