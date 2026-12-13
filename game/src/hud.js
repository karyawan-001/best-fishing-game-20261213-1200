// hud.js — everything that floats over the water: the top bar with
// coins, clock and spot; cast power and line tension meters; the
// catch card; and the three panels that show what the day was
// worth — the shop, the catch log with its collection grid, and
// the end-of-day tally. Buttons report their rectangles so input
// can hit-test the same shapes that were drawn.

import { W, H, WATER_Y } from './scene.js';
import { clamp } from './rng.js';
import { drawFish, fishLength } from './fish-art.js';
import {
  SPECIES, SPOTS, RODS, LINES, BAITS, RARITY, RARITY_COLORS, speciesById,
} from './species.js';
import {
  PHASE_NAMES, phaseOf, dayFrac, dayEarnings, collection, bait, spot,
  tensionCap, DAY_GOAL,
} from './state.js';

export const buttons = []; // {id, x, y, w, h} rebuilt every frame

function panel(ctx, x, y, w, h, fill = 'rgba(18,30,48,0.88)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,214,160,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.stroke();
}

function button(ctx, id, x, y, w, h, label, opts = {}) {
  const { fill = 'rgba(255,209,102,0.92)', ink = '#2a1e10', size = 19, disabled = false } = opts;
  ctx.save();
  ctx.globalAlpha = disabled ? 0.45 : 1;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.font = `bold ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  if (!disabled) buttons.push({ id, x, y, w, h });
}

function coinIcon(ctx, x, y, r = 11) {
  ctx.save();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9932b'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#a8742a';
  ctx.font = `bold ${r * 1.25}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('¢', x, y + 1);
  ctx.restore();
}

export function drawTopBar(ctx, state) {
  panel(ctx, 18, 16, 560, 64, 'rgba(14,24,40,0.72)');
  coinIcon(ctx, 52, 48, 14);
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(String(state.coins), 76, 49);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#cdd8f2';
  ctx.fillText(`Day ${state.day} · ${PHASE_NAMES[phaseOf(state)]}`, 168, 38);
  ctx.fillText(`${spot(state).name} · ${bait(state).name}`, 168, 62);
  // evening clock: a sun sliding to the horizon
  const cx = 486, cy = 48;
  ctx.strokeStyle = 'rgba(255,214,160,0.5)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, 24, Math.PI, Math.PI * 2); ctx.stroke();
  const a = Math.PI + dayFrac(state) * Math.PI;
  ctx.fillStyle = phaseOf(state) === 2 ? '#eef2fb' : '#ffd166';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,160,0.35)';
  ctx.beginPath(); ctx.moveTo(cx - 30, cy); ctx.lineTo(cx + 30, cy); ctx.stroke();
  // day goal progress
  const earned = dayEarnings(state);
  ctx.fillStyle = '#cdd8f2';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`Today ${earned}/${DAY_GOAL}`, 526, 38);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(526, 50, 38, 8, 4); ctx.fill();
  ctx.fillStyle = earned >= DAY_GOAL ? '#7fd08c' : '#ffd166';
  ctx.beginPath();
  ctx.roundRect(526, 50, 38 * clamp(earned / DAY_GOAL, 0, 1), 8, 4);
  ctx.fill();

  // right-side actions, only while hands are free
  if (state.mode === 'idle' || state.mode === 'title') {
    button(ctx, 'shop', W - 342, 16, 150, 52, '🛒  Shop', { size: 21 });
    button(ctx, 'log', W - 178, 16, 150, 52, '📖  Catch Log', { size: 21 });
  }
  // spot switcher along the bottom-left
  if (state.mode === 'idle') {
    SPOTS.forEach((s, i) => {
      const x = 18 + i * 196;
      const active = state.spot === i;
      const open = state.unlockedSpots[i];
      button(ctx, `spot${i}`, x, H - 62, 184, 46,
        open ? s.name : `🔒 ${s.name} · ${s.unlock}¢`,
        {
          size: 16.5,
          fill: active ? 'rgba(127,208,140,0.95)' : 'rgba(24,40,62,0.85)',
          ink: active ? '#12260f' : '#e8eefc',
          disabled: !open && state.coins < s.unlock,
        });
    });
  }
}

export function drawMeters(ctx, state) {
  const c = state.cast;
  if (state.mode === 'charging' && c) {
    const x = 440, y = H - 96, w = 400;
    panel(ctx, x - 18, y - 40, w + 36, 76, 'rgba(14,24,40,0.78)');
    ctx.fillStyle = '#ffe9bd';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('CAST POWER — release to throw', W / 2, y - 18);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fd08c');
    grad.addColorStop(0.65, '#ffd166');
    grad.addColorStop(1, '#ff7a6b');
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.beginPath(); ctx.roundRect(x, y, w, 20, 10); ctx.fill();
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(x, y, w * c.power, 20, 10); ctx.fill();
    // the far-water sweet band
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.strokeRect(x + w * 0.78, y - 3, w * 0.18, 26);
  }
  if (state.mode === 'reeling' && c) {
    const x = 440, y = H - 96, w = 400;
    const cap = tensionCap(state);
    const frac = clamp(c.tension / (cap * 1.2), 0, 1);
    const danger = c.tension > cap;
    panel(ctx, x - 18, y - 40, w + 36, 76, danger ? 'rgba(70,20,16,0.85)' : 'rgba(14,24,40,0.78)');
    ctx.fillStyle = danger ? '#ffb3a3' : '#ffe9bd';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.surge > 0 ? 'SURGE — EASE OFF!' : 'LINE TENSION — hold to reel', W / 2, y - 18);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.beginPath(); ctx.roundRect(x, y, w, 20, 10); ctx.fill();
    ctx.fillStyle = danger ? '#ff5a47' : frac > 0.62 ? '#ffb35c' : '#7fd08c';
    ctx.beginPath(); ctx.roundRect(x, y, w * frac, 20, 10); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    const capX = x + w * (cap / (cap * 1.2));
    ctx.beginPath(); ctx.moveTo(capX, y - 5); ctx.lineTo(capX, y + 25); ctx.stroke();
    // fish distance
    ctx.fillStyle = '#cdd8f2';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`fish ${Math.round(c.dist * 38)} m out`, W / 2, y + 44 - 12);
  }
  if (state.mode === 'waiting') {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = 'italic 21px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('…watch the bobber…', W / 2, H - 88);
  }
  if (state.mode === 'idle' && !state.panel) {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = 'bold 23px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8;
    ctx.fillText('Hold SPACE or press-and-hold to cast', W / 2, H - 88);
    ctx.shadowBlur = 0;
  }
}

export function drawToast(ctx, state) {
  if (!state.toast || state.time > state.toast.until) return;
  ctx.save();
  ctx.font = 'bold 24px Georgia, serif';
  const w = ctx.measureText(state.toast.text).width + 52;
  panel(ctx, W / 2 - w / 2, 96, w, 52, 'rgba(14,24,40,0.85)');
  ctx.fillStyle = '#ffe9bd';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(state.toast.text, W / 2, 123);
  ctx.restore();
}

export function drawCatchCard(ctx, state, t) {
  const card = state.card;
  if (!card) return;
  const sp = card.species;
  const x = W - 452, y = 150, w = 414, h = 252;
  panel(ctx, x, y, w, h, 'rgba(16,28,46,0.92)');
  ctx.fillStyle = RARITY_COLORS[sp.rarity];
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${RARITY[sp.rarity].toUpperCase()} CATCH`, x + 26, y + 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 33px Georgia, serif';
  ctx.fillText(sp.name, x + 26, y + 76);
  // the fish itself, still flapping
  drawFish(ctx, sp, x + w / 2, y + 152, Math.min(196, fishLength(sp, card.kg) * 1.1),
    t * 9, { glow: sp.rarity >= 2 ? 0.8 : 0.15 });
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#cdd8f2';
  ctx.fillText(`${card.kg.toFixed(2)} kg`, x + 26, y + h - 30);
  coinIcon(ctx, x + w - 128, y + h - 36, 13);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText(`+${card.value}`, x + w - 106, y + h - 28);
  ctx.fillStyle = '#ffd166';
  ctx.font = '24px Georgia, serif';
  ctx.fillText('★'.repeat(sp.rarity + 1), x + w - 26 - (sp.rarity + 1) * 24, y + 40);
  if (state.mode === 'caught') {
    button(ctx, 'keep', x + w / 2 - 110, y + h + 16, 220, 52, 'Keep fishing', { size: 21 });
  }
}

function shopRow(ctx, state, y, label, items, tier, kind) {
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, 372, y);
  items.forEach((item, i) => {
    const x = 372 + i * 186;
    const owned = kind === 'bait' ? state.baitLeft[i] > 0 || i === 0 : tier >= i;
    const active = tier === i;
    const afford = state.coins >= item.price;
    panel(ctx, x, y + 14, 172, 104, active ? 'rgba(46,84,52,0.92)' : 'rgba(24,40,62,0.9)');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18.5px Georgia, serif';
    ctx.fillText(item.name, x + 14, y + 42);
    ctx.font = '15.5px Georgia, serif';
    ctx.fillStyle = '#cdd8f2';
    const note = kind === 'rod' ? `cast ${Math.round(item.cast * 100)}% · tension ×${item.tension}`
      : kind === 'line' ? `tension cap ×${item.tension}`
      : i === 0 ? 'always in the pocket'
      : `×${item.pack} · luck +${Math.round(item.luck * 100)}%${state.baitLeft[i] ? ` · have ${state.baitLeft[i]}` : ''}`;
    ctx.fillText(note, x + 14, y + 66);
    if (active) {
      ctx.fillStyle = '#7fd08c';
      ctx.font = 'bold 17px Georgia, serif';
      ctx.fillText('IN USE', x + 14, y + 96);
    } else if (owned && kind !== 'bait') {
      button(ctx, `${kind}${i}`, x + 14, y + 78, 144, 32, 'Use it', { size: 16 });
    } else if (kind === 'bait' && i > 0 && state.baitLeft[i] > 0) {
      button(ctx, `bait${i}`, x + 14, y + 78, 144, 32, 'Use it', { size: 16 });
    } else {
      button(ctx, `${kind}${i}`, x + 14, y + 78, 144, 32,
        item.price === 0 ? 'Free' : `Buy · ${item.price}¢`,
        { size: 16, disabled: !afford });
    }
  });
}

export function drawShop(ctx, state) {
  panel(ctx, 330, 96, 620, 520, 'rgba(14,24,40,0.94)');
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Tackle Shop', 372, 152);
  coinIcon(ctx, 800, 142, 13);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(String(state.coins), 822, 151);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = '#cdd8f2';
  ctx.fillText('Gear changes the cast: further water, stronger line, luckier bait.', 372, 182);
  shopRow(ctx, state, 222, 'Rods', RODS, state.rodTier, 'rod');
  shopRow(ctx, state, 368, 'Lines', LINES, state.lineTier, 'line');
  shopRow(ctx, state, 514, 'Bait', BAITS, state.baitTier, 'bait');
  button(ctx, 'close', W / 2 - 90, 640 - 8, 180, 46, 'Back to the jetty', { size: 17 });
}

export function drawLog(ctx, state, t) {
  panel(ctx, 250, 84, 780, 548, 'rgba(14,24,40,0.94)');
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Catch Log', 292, 140);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = '#cdd8f2';
  const seen = collection(state);
  ctx.fillText(`${seen.size} of ${SPECIES.length} species landed · ${state.log.length} fish all time · today ${dayEarnings(state)}¢ of ${DAY_GOAL}¢ goal`, 292, 170);
  // collection grid: silhouettes until landed
  SPECIES.forEach((sp, i) => {
    const col = i % 5, row = Math.floor(i / 5);
    const x = 292 + col * 148, y = 196 + row * 118;
    const got = seen.get(sp.id);
    panel(ctx, x, y, 136, 104, got ? 'rgba(24,44,66,0.92)' : 'rgba(16,26,42,0.85)');
    drawFish(ctx, sp, x + 68, y + 40, 84, t * 5 + i, {
      silhouette: !got, alpha: got ? 1 : 0.55, glow: got && sp.rarity >= 3 ? 0.7 : 0,
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = got ? '#ffffff' : '#7d8aa5';
    ctx.font = 'bold 14.5px Georgia, serif';
    ctx.fillText(got ? sp.name : '???', x + 68, y + 78);
    ctx.font = '13.5px Georgia, serif';
    ctx.fillStyle = got ? RARITY_COLORS[sp.rarity] : '#5d6b84';
    ctx.fillText(got ? `${RARITY[sp.rarity]} · best ${got.kg.toFixed(2)} kg` : RARITY[sp.rarity], x + 68, y + 96);
    ctx.textAlign = 'left';
  });
  // today's landings, most recent first
  const recent = [...state.dayCatch].reverse().slice(0, 4);
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText("Today's bucket", 292, 578);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#e8eefc';
  if (!recent.length) ctx.fillText('Empty so far — the evening is young.', 292, 604);
  recent.forEach((e, i) => {
    const sp = speciesById(e.speciesId);
    ctx.fillText(`${sp.name} · ${e.kg.toFixed(2)} kg · ${e.value}¢`, 292 + (i % 2) * 380, 604 + Math.floor(i / 2) * 26);
  });
  button(ctx, 'close', W / 2 - 90, 640 - 8, 180, 46, 'Back to the jetty', { size: 17 });
}

export function drawDayEnd(ctx, state, t) {
  panel(ctx, 340, 110, 600, 500, 'rgba(14,24,40,0.95)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(`Day ${state.day} — lanterns out`, W / 2, 182);
  const earned = dayEarnings(state);
  ctx.font = '23px Georgia, serif';
  ctx.fillStyle = '#e8eefc';
  ctx.fillText(`You landed ${state.dayCatch.length} fish worth ${earned} coins.`, W / 2, 228);
  ctx.fillStyle = earned >= DAY_GOAL ? '#7fd08c' : '#ffd166';
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText(earned >= DAY_GOAL
    ? 'A fine evening — the goal is met!'
    : `The ${DAY_GOAL}¢ goal slipped away with the tide.`, W / 2, 268);
  // the day's best, drawn large
  const best = [...state.dayCatch].sort((a, b) => b.value - a.value)[0];
  if (best) {
    const sp = speciesById(best.speciesId);
    drawFish(ctx, sp, W / 2, 356, 240, t * 8, { glow: sp.rarity >= 2 ? 0.9 : 0.2 });
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText(`Best of the day: ${sp.name}`, W / 2, 436);
    ctx.font = '20px Georgia, serif';
    ctx.fillStyle = '#cdd8f2';
    ctx.fillText(`${best.kg.toFixed(2)} kg · ${best.value} coins · ${RARITY[sp.rarity]}`, W / 2, 466);
  } else {
    ctx.fillStyle = '#cdd8f2';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('An empty bucket, but the sunset was free.', W / 2, 380);
  }
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#cdd8f2';
  ctx.fillText(`Coins in pocket: ${state.coins} · species known: ${collection(state).size}/${SPECIES.length}`, W / 2, 512);
  button(ctx, 'nextday', W / 2 - 140, 536, 280, 54, `Start day ${state.day + 1}`, { size: 22 });
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, state, t) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(10,18,34,0.75)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#fff3da';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('Dusk at the Jetty', W / 2, 196);
  ctx.font = 'italic 27px Georgia, serif';
  ctx.fillStyle = '#ffe2b0';
  ctx.fillText('one evening, three spots, thirteen fish — how much is your day worth?', W / 2, 244);
  ctx.shadowBlur = 0;
  panel(ctx, W / 2 - 330, 286, 660, 150, 'rgba(14,24,40,0.82)');
  ctx.fillStyle = '#e8eefc';
  ctx.font = '21px Georgia, serif';
  const lines = [
    'Hold SPACE (or press-and-hold) to charge the cast, release to throw.',
    'Far water holds rarer fish. When the bobber dips — tap to hook!',
    'Hold to reel, but ease off through the surge or the line snaps.',
    `Earn ${DAY_GOAL} coins before the lanterns go out.`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 326 + i * 32));
  const pulse = 1 + Math.sin(t * 3.2) * 0.03;
  ctx.save();
  ctx.translate(W / 2, 512);
  ctx.scale(pulse, pulse);
  ctx.translate(-W / 2, -512);
  button(ctx, 'start', W / 2 - 150, 484, 300, 58, '🎣  Start fishing', { size: 25 });
  ctx.restore();
  ctx.restore();
}

export function drawHud(ctx, state, t) {
  buttons.length = 0;
  if (state.mode === 'title') {
    drawTitle(ctx, state, t);
    return;
  }
  drawTopBar(ctx, state);
  drawMeters(ctx, state);
  drawToast(ctx, state);
  if (state.mode === 'caught' || state.card) drawCatchCard(ctx, state, t);
  if (state.panel === 'shop') drawShop(ctx, state);
  if (state.panel === 'log') drawLog(ctx, state, t);
  if (state.mode === 'dayend') drawDayEnd(ctx, state, t);
}
