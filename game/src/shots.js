// shots.js — screenshot staging. Each pose is a real game state
// (same fields play produces), arranged deterministically so the
// cover shows the fight, the second shot the catch card and log,
// the third the shop, the fourth the lantern night.

import { WATER_Y } from './scene.js';
import { speciesById } from './species.js';
import { newCast } from './fishing.js';
import { splash, sparkleBurst, floatWord, ripple } from './effects.js';
import { DAY_SECONDS } from './state.js';

function seedLog(state, rows) {
  state.log = rows.map(([id, kg, value]) => ({ speciesId: id, kg, value, day: state.day }));
  state.dayCatch = [...state.log];
}

function poseFight(state, fx) {
  state.mode = 'reeling';
  state.time = DAY_SECONDS * 0.58; // dusk, volcano ember lit
  state.coins = 164;
  state.spot = 2;
  state.unlockedSpots = [true, true, true];
  state.rodTier = 1;
  state.baitTier = 1;
  state.baitLeft = [Infinity, 4, 0];
  seedLog(state, [
    ['snapper', 1.84, 33], ['perch', 0.62, 6], ['mackerel', 1.21, 24],
    ['trevally', 3.40, 102], ['sardine', 0.18, 1],
  ]);
  const c = newCast(state);
  const sp = speciesById('barracuda');
  c.fish = { species: sp, kg: 5.6, value: 246 };
  c.castFrac = 0.92;
  c.bobber = { x: 1010, y: WATER_Y, landed: true };
  c.dist = 0.34;
  c.fishX = 640;
  c.fishY = WATER_Y + 34;
  c.tension = 1.22;
  c.surge = 0.7;
  state.cast = c;
  splash(fx, state.rng, 640, WATER_Y, 1.5);
  splash(fx, state.rng, 596, WATER_Y, 0.9);
  floatWord(fx, 640, WATER_Y - 84, 'SURGE!', '#ff9d7a', 32);
}

function poseCard(state, fx) {
  state.mode = 'caught';
  state.time = DAY_SECONDS * 0.30; // golden hour
  state.coins = 211;
  state.spot = 1;
  state.unlockedSpots = [true, true, false];
  state.baitTier = 1;
  state.baitLeft = [Infinity, 3, 0];
  seedLog(state, [
    ['perch', 0.71, 6], ['catfish', 1.05, 15], ['seahorse', 0.06, 54],
    ['snapper', 1.44, 26],
  ]);
  const sp = speciesById('trevally');
  const c = newCast(state);
  c.fish = { species: sp, kg: 4.18, value: 125 };
  c.leap = { t: 0.34 };
  c.bobber = { x: 760, y: WATER_Y, landed: true };
  state.cast = c;
  state.card = { ...c.fish, at: state.time };
  state.dayCatch.push({ speciesId: 'trevally', kg: 4.18, value: 125, day: 1 });
  state.log.push({ speciesId: 'trevally', kg: 4.18, value: 125, day: 1 });
  splash(fx, state.rng, 392, WATER_Y, 1.4);
  sparkleBurst(fx, state.rng, 360, WATER_Y - 110, '#ffd166', 24);
  floatWord(fx, 392, WATER_Y - 186, '+125 coins', '#ffd166', 34);
}

function poseShop(state) {
  state.mode = 'idle';
  state.panel = 'shop';
  state.time = DAY_SECONDS * 0.48;
  state.coins = 286;
  state.spot = 1;
  state.unlockedSpots = [true, true, false];
  state.rodTier = 1;
  state.lineTier = 1;
  state.baitTier = 2;
  state.baitLeft = [Infinity, 2, 3];
  seedLog(state, [['snapper', 2.01, 36], ['trevally', 2.87, 86], ['puffer', 0.74, 25]]);
}

function poseNight(state, fx) {
  state.mode = 'bite';
  state.time = DAY_SECONDS * 0.93; // lantern night
  state.coins = 342;
  state.spot = 2;
  state.unlockedSpots = [true, true, true];
  state.rodTier = 2;
  state.lineTier = 1;
  state.baitTier = 2;
  state.baitLeft = [Infinity, 0, 2];
  seedLog(state, [
    ['eel', 2.44, 142], ['trevally', 3.92, 118], ['grouper', 6.30, 252],
  ]);
  const c = newCast(state);
  const sp = speciesById('marlin');
  c.fish = { species: sp, kg: 17.5, value: 1663 };
  c.castFrac = 0.97;
  c.bobber = { x: 1035, y: WATER_Y + 13, landed: true };
  c.fishX = 1035;
  c.fishY = WATER_Y + 58;
  c.biteT = 0.6;
  state.cast = c;
  splash(fx, state.rng, 1035, WATER_Y, 1.1);
  ripple(fx, 1035, WATER_Y + 3, 64);
  floatWord(fx, 1035, WATER_Y - 72, '!', '#ffd166', 48);
}

export function stageShot(state, fx, name) {
  if (name === 'cover') poseFight(state, fx);
  else if (name === 'card') poseCard(state, fx);
  else if (name === 'shop') poseShop(state);
  else if (name === 'night') poseNight(state, fx);
  else state.mode = 'idle';
}
