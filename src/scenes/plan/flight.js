import { catchUp, clamp, lerp } from '../../story/track.js';

const FULL = Math.PI * 2;
/** The shortest way from one angle to another. */
export const turnTo = (from, to) => ((((to - from + Math.PI) % FULL) + FULL) % FULL) - Math.PI;
/** The heading of something that moves by dx and dy. 0 is up and a quarter turn is to the right. */
export const headingOf = (dx, dy) => Math.atan2(dx, -dy);

const TURN = 3; // radians per second, the fastest turn

/**
 * Moves a plane for some seconds. It flies towards the goal, but like a real one it cannot stop or turn on the spot, so
 * it circles around a goal that keeps still. `size` is how far it flies in a second when it is near.
 */
export function fly(plane, goal, seconds, size) {
  const [dx, dy] = [goal.x - plane.x, goal.y - plane.y];
  const wanted = clamp(turnTo(plane.heading, headingOf(dx, dy)) * 3, -TURN, TURN);
  const heading = plane.heading + wanted * seconds;
  const speed = size * clamp(Math.hypot(dx, dy) / size, 0.9, 2.6) * (1 - 0.45 * (Math.abs(wanted) / TURN)); // slower in a curve
  return { x: plane.x + Math.sin(heading) * speed * seconds, y: plane.y - Math.cos(heading) * speed * seconds, heading };
}

/** Where the plane flies when nobody shows it the way: a slow eight inside a box. */
export const wander = (seconds, { x, y, width, height }) => ({
  x: x + width * (0.5 + 0.42 * Math.sin(seconds * 0.7)),
  y: y + height * (0.5 + 0.4 * Math.sin(seconds * 1.4)),
});

/** Turns a plane towards a heading and leans it into the curve. */
export function lean(pose, heading, seconds) {
  const turn = turnTo(pose.heading, heading) * catchUp(seconds, 0.09);
  const bank = clamp((turn / Math.max(seconds, 0.001)) * 0.3, -0.95, 0.95);
  return { heading: pose.heading + turn, bank: pose.bank + (bank - pose.bank) * catchUp(seconds, 0.16) };
}

/**
 * How the plane crosses a window at the end, for `t` from 0 to 1, and with it how it opens the next scene: that shows in
 * a wedge behind the plane. `tip` is the point of the wedge.
 */
const SLOPE = 0.85; // how far the sides of the wedge fall behind, for each pixel away from the tip
export function crossing(t, width, height) {
  const at = (when) => ({
    x: lerp(-width * 0.12, width + height * SLOPE * 0.7, when),
    y: height * (0.68 - 0.24 * when - 0.09 * Math.sin(when * FULL)),
  });
  const [tip, next] = [at(t), at(t + 0.01)];
  return { tip, heading: headingOf(next.x - tip.x, next.y - tip.y) };
}

/** The wedge behind the tip as the points of a polygon. */
export function wedge(tip, width, height) {
  const far = -width - height * 2;
  return [[far, 0], [tip.x - tip.y * SLOPE, 0], [tip.x, tip.y], [tip.x - (height - tip.y) * SLOPE, height], [far, height]];
}
