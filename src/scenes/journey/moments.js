import { clamp, ramp, smooth } from '../../story/track.js';
import { LENGTH as TRACK, PLACES, placeAt, runOf } from './course.js';
import { HIT } from './plan.js';
import { STEPS } from './steps.js';

/** What the scene shows at each moment of its time. */
export const LENGTH = 9.5;
export const REST = 8.35;
/** The drawing becomes a model. */
export const RISE = [2.35, 3.05];
const FALL = [7.5, 7.85];
export const RINGS = FALL[0] + (FALL[1] - FALL[0]) * HIT;

/** How far the marble has rolled. It waits for the gate, and takes its time at every place. */
export const run = runOf([
  [2.98, 0.6],
  [3.5, PLACES.gate - 0.62, 0.02],
  [3.7, PLACES.gate - 0.58, 0.02],
  [4.3, PLACES.pending, 0.3],
  [5, PLACES.scales, 0.3],
  [5.65, PLACES.success, 0.3],
  [6.25, PLACES.queue + 1.5, 0.6],
  [7.2, PLACES.exit, 0.8],
  [FALL[0], TRACK],
]);

/** The moments when the text moves on to the next step. */
const STARTS = { gate: 3.02, pending: 3.98, scales: 4.62, success: 5.36, queue: 6.02, bell: 7.32 };
export const stepAt = (time) => STEPS.findLastIndex(({ place }) => time >= STARTS[place]);

const spring = (t) => 1 - Math.exp(-6 * t) * Math.cos(9 * t) * (1 - t);
const thereAndBack = (time, [a, b, c, d]) => smooth(ramp(time, a, b)) - smooth(ramp(time, c, d));

export function momentAt(time) {
  return {
    rise: spring(ramp(time, ...RISE)),
    day: smooth(ramp(time, RISE[0], RISE[1])),
    rolled: run(time),
    fall: ramp(time, ...FALL),
    gate: thereAndBack(time, [3.56, 3.68, 3.92, 4.04]),
    tip: smooth(ramp(time, 4.82, 5.18)),
    flip: spring(ramp(time, 5.42, 5.85)),
  };
}

/**
 * Other news is already waiting when the marble gets to the queue. These roll in front of it, touching each other, and
 * spread out when they are let go.
 */
const AHEAD = 9;
export function othersAt(time) {
  const rolled = run(time);
  if (rolled < PLACES.queue - 8 || time > FALL[0] + 0.2) return [];
  return Array.from({ length: AHEAD }, (_, i) => {
    const close = rolled + (i + 1) * 0.62;
    const s = close + Math.max(0, close - PLACES.exit) * (0.4 + i * 0.12);
    const size = clamp(Math.min((close - PLACES.queue + 0.4) / 0.8, (TRACK - s) / 0.5));
    return { ...placeAt(s), size };
  }).filter(({ size }) => size > 0);
}

/** Where the camera is. The heights are those of the track, so it follows the marble down. */
const near = (s, [x, up, z]) => {
  const place = placeAt(s);
  return [place.x + x, place.y + up, place.z + z];
};
export const FLAT = { look: [-0.35, 0, 0], azimuth: 0, elevation: 90, span: 15.4 };
export const WIDE = { look: [-0.4, 2.7, 0.2], azimuth: -24, elevation: 29, span: 16 };
export const AT_GATE = { look: near(PLACES.gate, [-0.1, 0.5, 0]), azimuth: -42, elevation: 20, span: 7.4 };
export const SHOTS = [
  [2.3, FLAT],
  [3.12, { look: near(2.2, [0, 0.5, 0]), azimuth: -38, elevation: 22, span: 8.4 }],
  [3.75, AT_GATE],
  [4.35, { look: near(PLACES.pending, [-0.2, 0.9, 0]), azimuth: -12, elevation: 20, span: 7.6 }],
  [5.05, { look: [4.2, placeAt(PLACES.scales).y + 0.9, -3], azimuth: 10, elevation: 27, span: 7.8 }],
  [5.75, { look: near(PLACES.success, [-0.1, 0.9, -2.2]), azimuth: 5, elevation: 24, span: 8.8 }],
  [6.2, { look: [-1, 4.4, 0.9], azimuth: -14, elevation: 27, span: 10 }],
  [6.75, { look: [2.2, 3.2, 4.4], azimuth: -18, elevation: 24, span: 8.6 }],
  [7.6, { look: [-3.9, 0.9, 6.2], azimuth: -22, elevation: 17, span: 6.6 }],
  [8.25, WIDE],
];
