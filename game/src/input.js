// Input translation: raw mouse/keyboard events become game-space callbacks.
// The canvas is scaled to fit the window while keeping its 1280x720 shape,
// so every event is mapped back into game coordinates here, once.

import { W, H } from './config.js';

export function fitCanvas(canvas) {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}

export function attachInput(canvas, app, handlers) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    };
  };
  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toGame(event);
    app.ui.mx = x; app.ui.my = y;
    handlers.move(x, y);
  });
  canvas.addEventListener('mousedown', (event) => {
    const { x, y } = toGame(event);
    app.ui.mx = x; app.ui.my = y;
    handlers.click(x, y);
  });
  window.addEventListener('keydown', (event) => {
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
    }
    handlers.key(event.key);
  });
  window.addEventListener('resize', () => fitCanvas(canvas));
  fitCanvas(canvas);
}
