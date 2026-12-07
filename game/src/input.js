// Keyboard + mouse input. Tracks held keys, edge-triggered presses,
// and pitch clicks (converted to canvas coordinates by main.js).

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let click = null; // {x, y} in canvas coordinates, consumed once
  let clickConsumed = true;

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyJ: 'pass', KeyX: 'pass',
    KeyK: 'shoot', Space: 'shoot',
    KeyL: 'tackle', KeyC: 'tackle',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    Tab: 'switch', KeyQ: 'switch',
    KeyP: 'pause', Escape: 'pause',
    KeyM: 'mute',
    KeyR: 'restart',
    Digit1: 'diff1', Digit2: 'diff2', Digit3: 'diff3',
    Enter: 'confirm',
  };

  function onKeyDown(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (['up', 'down', 'left', 'right', 'shoot', 'switch'].includes(action)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(action);
    held.add(action);
  }
  function onKeyUp(e) {
    const action = KEYMAP[e.code];
    if (action) held.delete(action);
  }
  function onMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / rect.width;
    const sy = canvas.height / rect.height;
    click = { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
    clickConsumed = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    isHeld(action) { return held.has(action); },
    // True once, on the frame the key went down.
    wasPressed(action) { return pressed.has(action); },
    moveVector() {
      let x = 0;
      let y = 0;
      if (held.has('left')) x -= 1;
      if (held.has('right')) x += 1;
      if (held.has('up')) y -= 1;
      if (held.has('down')) y += 1;
      if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
      return { x, y };
    },
    takeClick() {
      if (!click || clickConsumed) return null;
      clickConsumed = true;
      return click;
    },
    // Call at the end of each frame so presses do not linger.
    endFrame() { pressed.clear(); },
  };
}
