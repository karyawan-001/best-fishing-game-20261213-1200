// state.js — one evening on the jetty: the clock that runs from
// golden hour to lantern night, the coins, the gear you own, the
// bait in your pocket and the log of everything you have landed.
// Fishing mechanics mutate this; the HUD only reads it.

import { SPOTS, RODS, LINES, BAITS } from './species.js';
import { clamp } from './rng.js';

export const DAY_SECONDS = 210; // one evening, golden hour to night
export const DAY_GOAL = 220;    // coins of catch that make a fine day

export function newGame(rng) {
  return {
    rng,
    mode: 'title',        // title idle charging casting waiting bite
                          // reeling caught message shop log dayend
    time: 0,              // seconds into the evening
    day: 1,
    coins: 30,
    spot: 0,
    rodTier: 0,
    lineTier: 0,
    baitTier: 0,
    baitLeft: [Infinity, 0, 0],
    unlockedSpots: [true, false, false],
    log: [],              // {speciesId, kg, value, day}
    dayCatch: [],         // this evening's landings
    best: null,           // heaviest catch ever
    cast: null,           // live cast/fight object from fishing.js
    card: null,           // catch card being shown
    toast: null,          // {text, until}
    panel: null,          // 'shop' | 'log' | null
    shake: 0,
    stats: { casts: 0, hooked: 0, landed: 0, escaped: 0, snapped: 0 },
  };
}

// 0 golden hour, 1 dusk, 2 lantern night — by the evening clock.
export function phaseOf(state) {
  const f = state.time / DAY_SECONDS;
  return f < 0.42 ? 0 : f < 0.76 ? 1 : 2;
}
export const PHASE_NAMES = ['Golden hour', 'Dusk', 'Lantern night'];

export function dayFrac(state) {
  return clamp(state.time / DAY_SECONDS, 0, 1);
}

export function rod(state) { return RODS[state.rodTier]; }
export function line(state) { return LINES[state.lineTier]; }
export function bait(state) { return BAITS[state.baitTier]; }
export function spot(state) { return SPOTS[state.spot]; }

// How much tension the tackle forgives before the line gives.
export function tensionCap(state) {
  return rod(state).tension * line(state).tension;
}

export function dayEarnings(state) {
  return state.dayCatch.reduce((sum, c) => sum + c.value, 0);
}

export function recordCatch(state, caught) {
  const entry = {
    speciesId: caught.species.id,
    kg: caught.kg,
    value: caught.value,
    day: state.day,
  };
  state.log.push(entry);
  state.dayCatch.push(entry);
  state.coins += caught.value;
  state.stats.landed += 1;
  if (!state.best || entry.kg > state.best.kg) state.best = entry;
  return entry;
}

// Species seen at least once, for the collection grid in the log.
export function collection(state) {
  const seen = new Map();
  for (const e of state.log) {
    const cur = seen.get(e.speciesId);
    if (!cur || e.kg > cur.kg) seen.set(e.speciesId, e);
  }
  return seen;
}

export function toast(state, text, seconds = 2.4) {
  state.toast = { text, until: state.time + seconds };
}

// Spend one bait; fall back to bread when the good stuff runs out.
export function spendBait(state) {
  if (state.baitTier > 0) {
    state.baitLeft[state.baitTier] -= 1;
    if (state.baitLeft[state.baitTier] <= 0) {
      toast(state, `${BAITS[state.baitTier].name} is gone — back to bread.`);
      state.baitTier = 0;
    }
  }
}

export function nextDay(state) {
  state.day += 1;
  state.time = 0;
  state.dayCatch = [];
  state.cast = null;
  state.card = null;
  state.panel = null;
  state.mode = 'idle';
}
