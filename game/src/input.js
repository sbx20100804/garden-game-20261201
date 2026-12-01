// Mouse and keyboard input, in the garden's 1280x720 logical coordinates.
// Clicks are queued and consumed by main.js; keys the same. No game logic here.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  const mouse = { x: FIELD.width / 2, y: FIELD.height / 2, inside: false };
  const clicks = [];
  const keys = [];

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    clicks.push(p);
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'arrowup' || key === 'arrowdown') event.preventDefault();
    if (!event.repeat) keys.push(key);
  });

  /** Clicks since the last call, in logical coordinates. */
  function takeClicks() {
    return clicks.splice(0, clicks.length);
  }
  /** Keys pressed since the last call, lower-cased. */
  function takeKeys() {
    return keys.splice(0, keys.length);
  }

  return { mouse, takeClicks, takeKeys };
}
