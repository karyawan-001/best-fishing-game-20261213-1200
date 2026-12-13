// fish-art.js — every species drawn from its catalog row: body plan,
// colours and markings, so the fish on the line is recognisably the
// fish on the catch card. `wag` swings the tail; `glow` is the
// lantern-night shimmer rare fish carry.

function bodyPath(ctx, len, h, shape) {
  ctx.beginPath();
  if (shape === 'round') {
    ctx.ellipse(0, 0, len * 0.42, h * 0.62, 0, 0, Math.PI * 2);
  } else if (shape === 'long') {
    ctx.moveTo(len * 0.5, 0);
    ctx.quadraticCurveTo(len * 0.1, -h * 0.42, -len * 0.5, -h * 0.10);
    ctx.quadraticCurveTo(-len * 0.55, 0, -len * 0.5, h * 0.10);
    ctx.quadraticCurveTo(len * 0.1, h * 0.42, len * 0.5, 0);
  } else if (shape === 'deep') {
    ctx.moveTo(len * 0.5, 0);
    ctx.quadraticCurveTo(len * 0.18, -h * 0.78, -len * 0.34, -h * 0.34);
    ctx.quadraticCurveTo(-len * 0.46, 0, -len * 0.34, h * 0.34);
    ctx.quadraticCurveTo(len * 0.18, h * 0.78, len * 0.5, 0);
  } else { // sleek
    ctx.moveTo(len * 0.52, 0);
    ctx.quadraticCurveTo(len * 0.05, -h * 0.55, -len * 0.42, -h * 0.16);
    ctx.quadraticCurveTo(-len * 0.5, 0, -len * 0.42, h * 0.16);
    ctx.quadraticCurveTo(len * 0.05, h * 0.55, len * 0.52, 0);
  }
  ctx.closePath();
}

function tailPath(ctx, len, h, wag) {
  const sway = Math.sin(wag) * h * 0.35;
  ctx.beginPath();
  ctx.moveTo(-len * 0.40, 0);
  ctx.quadraticCurveTo(-len * 0.62, -h * 0.55 + sway, -len * 0.72, -h * 0.62 + sway);
  ctx.quadraticCurveTo(-len * 0.60, sway * 0.6, -len * 0.72, h * 0.62 + sway);
  ctx.quadraticCurveTo(-len * 0.62, h * 0.55 + sway, -len * 0.40, 0);
  ctx.closePath();
}

function drawSeahorse(ctx, len, sp, wag, silhouette = false) {
  const s = len / 60;
  ctx.save();
  ctx.scale(s, s);
  ctx.fillStyle = silhouette ? '#16303f' : sp.body;
  ctx.beginPath(); // curled S body
  ctx.moveTo(14, -22);
  ctx.quadraticCurveTo(24, -14, 18, -4);
  ctx.quadraticCurveTo(26, 8, 14, 18);
  ctx.quadraticCurveTo(4, 27, -6, 22);
  ctx.quadraticCurveTo(-14, 17, -8, 10);
  ctx.quadraticCurveTo(-2, 15, 4, 12);
  ctx.quadraticCurveTo(12, 6, 8, -4);
  ctx.quadraticCurveTo(2, -12, 6, -20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = silhouette ? '#102633' : sp.fin; // dorsal fin, fluttering
  const fl = Math.sin(wag * 3) * 3;
  ctx.beginPath();
  ctx.moveTo(-2, -6);
  ctx.quadraticCurveTo(-18, -14 + fl, -20, 0 + fl);
  ctx.quadraticCurveTo(-12, 8, -2, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = silhouette ? '#16303f' : sp.body; // coronet + snout
  ctx.beginPath();
  ctx.moveTo(8, -20); ctx.lineTo(12, -30); ctx.lineTo(17, -21);
  ctx.lineTo(21, -29); ctx.lineTo(24, -19); ctx.closePath(); ctx.fill();
  ctx.fillRect(20, -18, 12, 4);
  ctx.strokeStyle = silhouette ? '#1d4257' : sp.stripe; ctx.lineWidth = 2; // belly rings
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(10 - i * 2, -2 + i * 6, 7 - i, 0.4, 2.4);
    ctx.stroke();
  }
  ctx.fillStyle = '#1c2733';
  ctx.beginPath(); ctx.arc(17, -16, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Draw one fish centred on (x, y), facing +x when flip is false.
// len is nose-to-tail-base in pixels; alpha for underwater ghosts.
export function drawFish(ctx, sp, x, y, len, wag, opts = {}) {
  const { flip = false, alpha = 1, glow = 0, silhouette = false } = opts;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;
  if (glow > 0) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.9);
    g.addColorStop(0, `rgba(255,209,102,${0.35 * glow})`);
    g.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.9, 0, Math.PI * 2); ctx.fill();
  }
  if (sp.shape === 'horse') {
    drawSeahorse(ctx, len, sp, wag, silhouette);
    ctx.restore();
    return;
  }
  const h = len * (sp.shape === 'deep' ? 0.52 : sp.shape === 'round' ? 0.72 : sp.shape === 'long' ? 0.24 : 0.34);
  const body = silhouette ? '#16303f' : sp.body;
  const belly = silhouette ? '#1d4257' : sp.belly;
  const fin = silhouette ? '#102633' : sp.fin;

  ctx.fillStyle = fin;
  tailPath(ctx, len, h, wag);
  ctx.fill();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.95, -len * 0.30, -h * 0.40);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.55, len * 0.16, -h * 0.42);
  ctx.fill();
  if (sp.id === 'marlin') { // the spear
    ctx.strokeStyle = fin; ctx.lineWidth = Math.max(2, len * 0.03); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(len * 0.48, -h * 0.05); ctx.lineTo(len * 0.95, -h * 0.16); ctx.stroke();
  }
  // body with a belly gradient
  const grad = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.6);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  bodyPath(ctx, len, h, sp.shape);
  ctx.fill();
  if (!silhouette) {
    // flank stripe / spots, clipped to the body
    ctx.save();
    bodyPath(ctx, len, h, sp.shape);
    ctx.clip();
    ctx.fillStyle = sp.stripe;
    ctx.globalAlpha = alpha * 0.55;
    if (sp.id === 'grouper' || sp.id === 'puffer') {
      for (let i = 0; i < 9; i++) {
        const px = -len * 0.35 + (i % 3) * len * 0.28;
        const py = -h * 0.3 + Math.floor(i / 3) * h * 0.3;
        ctx.beginPath(); ctx.arc(px, py, len * 0.045, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.ellipse(-len * 0.02, -h * 0.08, len * 0.46, h * 0.16, -0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = alpha;
    // scale sheen
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath();
    ctx.ellipse(len * 0.12, -h * 0.30, len * 0.30, h * 0.16, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // pectoral fin
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(len * 0.18, h * 0.18);
    ctx.quadraticCurveTo(len * 0.02, h * 0.62, -len * 0.10, h * 0.55);
    ctx.quadraticCurveTo(len * 0.04, h * 0.30, len * 0.18, h * 0.18);
    ctx.fill();
    // gill + eye + mouth
    ctx.strokeStyle = 'rgba(20,35,45,0.35)';
    ctx.lineWidth = Math.max(1.2, len * 0.016);
    ctx.beginPath();
    ctx.arc(len * 0.22, 0, h * 0.42, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, Math.max(2.4, len * 0.045), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16222c';
    ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.14, Math.max(1.4, len * 0.026), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,35,45,0.5)';
    ctx.beginPath();
    ctx.arc(len * 0.47, h * 0.10, len * 0.05, 0.4, 2.2);
    ctx.stroke();
    if (sp.id === 'catfish') { // whiskers
      ctx.strokeStyle = sp.fin; ctx.lineWidth = 1.6;
      for (const dy of [-0.04, 0.10]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.48, h * dy);
        ctx.quadraticCurveTo(len * 0.66, h * (dy + 0.16), len * 0.78, h * (dy + 0.30));
        ctx.stroke();
      }
    }
    if (sp.id === 'eel') { // lantern dots along the flank
      ctx.fillStyle = '#ffd166';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(len * 0.32 - i * len * 0.15, h * 0.12, Math.max(1.6, len * 0.028), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// Pixel length a catch is drawn at, from its weight.
export function fishLength(sp, kg) {
  const t = (kg - sp.kg[0]) / Math.max(0.001, sp.kg[1] - sp.kg[0]);
  return 46 + Math.min(1, Math.max(0, t)) * 120 + sp.rarity * 9;
}
