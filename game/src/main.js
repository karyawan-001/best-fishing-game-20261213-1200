// main.js — Dusk at the Jetty. Boots the canvas, runs the evening
// clock, routes press/release/hold into the fishing mechanics, and
// handles the shop, the log and the turning of days. Drawing order
// is scene, tackle, effects, HUD — the water first, words last.

import { makeRng, clamp } from './rng.js';
import { W, H, drawScene, drawFisher, newSchool, stepSchool } from './scene.js';
import { newEffects, stepEffects, drawEffects } from './effects.js';
import {
  newGame, dayFrac, toast, nextDay, DAY_SECONDS,
} from './state.js';
import { SPOTS, RODS, LINES, BAITS } from './species.js';
import {
  newCast, stepCharge, throwCast, stepFlight, stepWaiting, stepBite,
  tapHook, stepReel, stepCaught, drawTackle,
} from './fishing.js';
import { drawHud } from './hud.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261213);
const state = newGame(makeRng(seed));
const fx = newEffects();
const school = newSchool(state.rng);
let clock = 0; // wall-clock seconds for ambient animation

const input = attachInput(canvas, {
  press() {
    if (state.panel || state.mode === 'dayend') return;
    if (state.mode === 'title') { state.mode = 'idle'; return; }
    if (state.mode === 'caught') { dismissCard(); return; }
    if (state.mode === 'idle') {
      state.cast = newCast(state);
      state.mode = 'charging';
    } else if (state.mode === 'bite' || state.mode === 'waiting') {
      tapHook(state, fx);
    }
  },
  release() {
    if (state.mode === 'charging') throwCast(state, fx);
  },
  button(id) {
    handleButton(id);
  },
});

function dismissCard() {
  state.card = null;
  state.cast = null;
  state.mode = 'idle';
}

function handleButton(id) {
  if (id === 'start' && state.mode === 'title') { state.mode = 'idle'; return; }
  if (id === 'keep' && state.mode === 'caught') { dismissCard(); return; }
  if (id === 'nextday' && state.mode === 'dayend') { nextDay(state); return; }
  if (id === 'close') { state.panel = null; return; }
  if (state.mode !== 'idle') return;
  if (id === 'shop') { state.panel = state.panel === 'shop' ? null : 'shop'; return; }
  if (id === 'log') { state.panel = state.panel === 'log' ? null : 'log'; return; }
  if (id.startsWith('spot')) {
    const i = Number(id.slice(4));
    if (state.unlockedSpots[i]) {
      state.spot = i;
      toast(state, `${SPOTS[i].name} — ${SPOTS[i].depth}.`);
    } else if (state.coins >= SPOTS[i].unlock) {
      state.coins -= SPOTS[i].unlock;
      state.unlockedSpots[i] = true;
      state.spot = i;
      toast(state, `${SPOTS[i].name} unlocked! ${SPOTS[i].depth}.`);
    }
    return;
  }
  const buy = (items, tierKey, kind) => {
    const i = Number(id.slice(kind.length));
    const item = items[i];
    if (kind === 'bait') {
      if (i === 0) { state.baitTier = 0; return; }
      if (state.baitLeft[i] > 0 && state.baitTier !== i && state.coins < item.price) {
        state.baitTier = i; return;
      }
      if (state.coins >= item.price) {
        state.coins -= item.price;
        state.baitLeft[i] += item.pack;
        state.baitTier = i;
        toast(state, `${item.name} ×${item.pack} in the pocket.`);
      }
      return;
    }
    if (state[tierKey] >= i) { state[tierKey] = i; return; }
    if (state.coins >= item.price) {
      state.coins -= item.price;
      state[tierKey] = i;
      toast(state, `${item.name} — yours. Feel the difference.`);
    }
  };
  if (id.startsWith('rod')) buy(RODS, 'rodTier', 'rod');
  else if (id.startsWith('line')) buy(LINES, 'lineTier', 'line');
  else if (id.startsWith('bait')) buy(BAITS, 'baitTier', 'bait');
}

function step(dt) {
  clock += dt;
  stepSchool(school, dt, clock);
  stepEffects(fx, dt);
  state.shake = Math.max(0, state.shake - dt * 14);
  const fishing = ['idle', 'charging', 'casting', 'waiting', 'bite', 'reeling', 'caught']
    .includes(state.mode);
  if (fishing && !state.panel) {
    state.time += dt;
    if (state.time >= DAY_SECONDS && state.mode !== 'reeling' && state.mode !== 'bite') {
      state.time = DAY_SECONDS;
      state.cast = null;
      state.card = null;
      state.mode = 'dayend';
    }
  }
  switch (state.mode) {
    case 'charging': stepCharge(state, dt); break;
    case 'casting': stepFlight(state, fx, dt); break;
    case 'waiting': stepWaiting(state, fx, dt, clock); break;
    case 'bite': stepBite(state, fx, dt, clock); break;
    case 'reeling': stepReel(state, fx, dt, input.holding, clock); break;
    case 'caught': stepCaught(state, dt); break;
    default: break;
  }
}

function draw() {
  ctx.save();
  if (state.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawScene(ctx, state, school, clock, dayFrac(state));
  const lean = state.mode === 'reeling' ? -0.06 : state.mode === 'charging' ? 0.05 : 0;
  const arm = state.mode === 'charging' ? -1 : state.mode === 'reeling' ? 0.6 : 0;
  drawFisher(ctx, lean, arm, clock);
  drawTackle(ctx, state, clock);
  drawEffects(ctx, fx);
  ctx.restore();
  drawHud(ctx, state, clock);
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  step(dt);
  draw();
  requestAnimationFrame(frame);
}

// Screenshot staging (?shot=cover|card|shop|night) poses real game
// states deterministically; normal play never passes through here.
if (params.get('shot')) {
  stageShot(state, fx, params.get('shot'));
  clock = 37.5;
  for (let i = 0; i < 10; i++) step(1 / 30);
  draw();
  document.title = 'shot-ready';
} else {
  requestAnimationFrame(frame);
}
