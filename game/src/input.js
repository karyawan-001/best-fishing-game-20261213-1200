// input.js — keyboard and pointer, unified into three verbs the
// game understands: press (start charging / tap to hook), release
// (throw), and hold (reel). Buttons drawn by the HUD are hit-tested
// first so a click on Shop never starts a cast.

import { W, H } from './scene.js';
import { buttons } from './hud.js';

export function attachInput(canvas, handlers) {
  const state = { holding: false };

  function toGame(ev) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) * (W / r.width),
      y: (ev.clientY - r.top) * (H / r.height),
    };
  }

  function hitButton(p) {
    for (const b of buttons) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b.id;
    }
    return null;
  }

  canvas.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    canvas.setPointerCapture(ev.pointerId);
    const id = hitButton(toGame(ev));
    if (id) { handlers.button(id); return; }
    state.holding = true;
    handlers.press();
  });
  const release = (ev) => {
    if (!state.holding) return;
    state.holding = false;
    handlers.release();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  window.addEventListener('keydown', (ev) => {
    if (ev.code === 'Space' || ev.code === 'Enter') {
      ev.preventDefault();
      if (!ev.repeat && !state.holding) {
        state.holding = true;
        handlers.press();
      }
    }
    if (ev.code === 'KeyS') handlers.button('shop');
    if (ev.code === 'KeyL') handlers.button('log');
    if (ev.code === 'Escape') handlers.button('close');
    if (ev.code === 'Digit1') handlers.button('spot0');
    if (ev.code === 'Digit2') handlers.button('spot1');
    if (ev.code === 'Digit3') handlers.button('spot2');
  });
  window.addEventListener('keyup', (ev) => {
    if ((ev.code === 'Space' || ev.code === 'Enter') && state.holding) {
      state.holding = false;
      handlers.release();
    }
  });

  return state;
}
