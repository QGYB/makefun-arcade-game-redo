import { HEIGHT, WIDTH } from './config.js';

const MOVEMENT = new Set(['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
const ACTIONS = { KeyR: 'restart', KeyP: 'pause', Escape: 'pause', Space: 'confirm', KeyM: 'mute' };

export function bindControls(canvas, action) {
  const held = new Set();
  const aim = { x: 505, y: 280 };
  let firing = false;
  function point(event) {
    const bounds = canvas.getBoundingClientRect();
    aim.x = (event.clientX - bounds.left) * WIDTH / bounds.width;
    aim.y = (event.clientY - bounds.top) * HEIGHT / bounds.height;
  }
  addEventListener('keydown', event => {
    if (!MOVEMENT.has(event.code) && !ACTIONS[event.code]) return;
    event.preventDefault();
    held.add(event.code);
    if (!event.repeat && ACTIONS[event.code]) action(ACTIONS[event.code]);
  });
  addEventListener('keyup', event => held.delete(event.code));
  canvas.addEventListener('pointermove', point);
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    point(event);
    canvas.setPointerCapture(event.pointerId);
    firing = true;
    action('confirm');
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(event, () => { firing = false; });
  }
  function clear() {
    held.clear();
    firing = false;
  }
  addEventListener('blur', clear);
  const pressed = (first, second) => Number(held.has(first) || held.has(second));
  return {
    aim, clear,
    sample: () => ({
      aim, fire: firing,
      x: pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft'),
      y: pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp'),
    }),
  };
}
