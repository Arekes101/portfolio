import { useEffect } from 'react';
import { follow } from './conductor.js';

const REACH = 16; // pixels that something with depth 1 moves when the pointer is at the edge of the window
const DELAY = 0.16; // seconds

/**
 * Elements with a `data-depth` move against the pointer, near ones (1) more than far ones (0), as if you looked past
 * them. A second number sets how much they move up and down.
 */
export function useParallax(story) {
  useEffect(() => {
    if (!story) return undefined;
    const layers = [...document.querySelectorAll('[data-depth]')].map(({ style, dataset }) => {
      const [x, y = x] = dataset.depth.split(' ').map((depth) => depth * REACH);
      return { style, x, y };
    });
    const goal = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };

    const look = ({ clientX, clientY, pointerType }) => {
      if (pointerType !== 'mouse') return;
      goal.x = 1 - (2 * clientX) / window.innerWidth;
      goal.y = 1 - (2 * clientY) / window.innerHeight;
    };
    const stop = follow((_, __, elapsed) => {
      const [x, y] = [goal.x - now.x, goal.y - now.y];
      if (Math.abs(x) + Math.abs(y) < 0.001) return;
      const step = 1 - Math.exp(-elapsed / 1000 / DELAY);
      now.x += x * step;
      now.y += y * step;
      for (const layer of layers) layer.style.translate = `${(now.x * layer.x).toFixed(2)}px ${(now.y * layer.y).toFixed(2)}px`;
    });
    window.addEventListener('pointermove', look, { passive: true });
    return () => {
      stop();
      window.removeEventListener('pointermove', look);
      for (const { style } of layers) style.translate = '';
    };
  }, [story]);
}
