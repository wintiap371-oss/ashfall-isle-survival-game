// input.js — keyboard and mouse state for ASHFALL ISLE.
// The game reads keys by code (KeyW, Space, KeyE, Digit1..Digit8, KeyF,
// KeyG, KeyH, KeyC, KeyR, KeyM, Escape) and the mouse position in canvas
// pixels. Edge-triggered presses (pressed() / consumeClick()) let the
// game react once per key press or click instead of every frame.
export function createInput(canvas) {
  const keys = new Set();
  const justPressed = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false, over: false };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    justPressed.add(e.code);
    // Keep Space and the arrow keys from scrolling the page.
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.over = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.over = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  // Keep the page from scrolling or selecting while the game is played.
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    keys,
    mouse,
    // Held down right now?
    down(code) {
      return keys.has(code);
    },
    // Pressed since the last call (edge-triggered, consumed on read).
    pressed(code) {
      if (justPressed.has(code)) {
        justPressed.delete(code);
        return true;
      }
      return false;
    },
    // True once per mouse click (consumed on read).
    consumeClick() {
      if (mouse.clicked) {
        mouse.clicked = false;
        return true;
      }
      return false;
    },
    // Clear the edge buffers at the end of a frame.
    endFrame() {
      justPressed.clear();
      mouse.clicked = false;
    },
  };
}
