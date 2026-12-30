import { LENGTH, MIDDLES, PLACES, placeAt, RADIUS } from './course.js';

/** Where things stand around the track. The drawing and the model both read it, so they always agree. */
const above = (s, up) => placeAt(s).y + up;

export const SHELF = { x: -4.4, y: above(1.8, 0.1), z: -6.75, width: 3.7 };
export const SIGN = { x: 2.2, y: above(PLACES.pending, 1.15), z: -6.6, width: 3.7, height: 0.95 };
/** An arm with two pans that hang `drop` below it. */
export const SCALES = { ...MIDDLES.scales, y: above(PLACES.scales, 2.1), arm: 1.3, drop: 1.25, pan: 0.5 };
export const COLUMN = { ...MIDDLES.queue, top: above(PLACES.queue, 1.05), radius: 0.95 };
export const BELL = { x: placeAt(LENGTH).x - 0.72, z: placeAt(LENGTH).z, top: 0.72, radius: 0.56 };
export const DISH = { x: BELL.x - 1.9, z: BELL.z, radius: 0.46 };

/** Each word with its place, the height of its letters, and what it says. */
export const WORDS = {
  gate: { text: 'Gateway', x: SHELF.x, y: SHELF.y, z: SHELF.z + 0.05, height: 0.42 },
  queue: { text: 'Kafka', x: COLUMN.x, y: COLUMN.top + 0.07, z: COLUMN.z + 0.2, height: 0.44 },
  bell: { text: 'Notified', x: -5.5, y: 0, z: 5.1, height: 0.62 },
};

/** The marble falls off the end of the track, onto the bell and into the dish. `t` goes from 0 to 1. */
export function fallAt(t) {
  const end = placeAt(LENGTH);
  const stops = [[end.x, end.y + RADIUS], [BELL.x, BELL.top + RADIUS], [DISH.x, RADIUS]];
  const [i, k] = t < HIT ? [0, t / HIT] : [1, (t - HIT) / (1 - HIT)];
  const [[x0, y0], [x1, y1]] = [stops[i], stops[i + 1]];
  const lift = i ? 1.1 : 0.05;
  return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k + lift * 4 * k * (1 - k), z: end.z };
}
/** When it hits the bell. */
export const HIT = 0.4;
