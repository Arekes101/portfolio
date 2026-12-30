export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const lerp = (a, b, t) => a + (b - a) * t;
/** How far `value` is on its way from `start` to `end`, from 0 to 1. */
export const ramp = (value, start, end) => clamp((value - start) / (end - start));
export const smooth = (t) => t * t * (3 - 2 * t);
/** How much of a gap closes in `seconds` when something follows a goal with this delay. The same at every frame rate. */
export const catchUp = (seconds, delay) => 1 - Math.exp(-seconds / delay);

/**
 * Moves something with `at` and `speed` towards a goal, as if a spring pulled it. A high `damping` stops it from
 * swinging past the goal. Long frames are cut into short steps, because a spring that takes big steps flies away.
 */
export function spring({ at, speed }, goal, seconds, stiffness, damping) {
  const steps = Math.max(1, Math.ceil(seconds / 0.008));
  const step = seconds / steps;
  for (let i = 0; i < steps; i += 1) {
    speed += ((goal - at) * stiffness - speed * damping) * step;
    at += speed * step;
  }
  return { at, speed };
}

/** Not `visibility`: the Tab key and screen readers must still find what has not appeared yet. */
export const HIDDEN = { opacity: 0, pointerEvents: 'none' };

/**
 * Finds the dot. Each stop holds it from `start` to `end`, and between two stops it travels.
 * Stops must be in order.
 */
export function locate(stops, position) {
  let from = stops.length - 1;
  while (from > 0 && stops[from].start > position) from -= 1;
  const next = stops[from + 1];
  if (!next || position <= stops[from].end) return { from, to: from, t: 0 };
  return { from, to: from + 1, t: ramp(position, stops[from].end, next.start) };
}

/** Falls faster and faster, lands at 0.62 of the way and bounces once. */
const drop = (t) => (t < 0.62 ? (t / 0.62) ** 2 : 1 - 0.32 * (1 - ((t - 0.81) / 0.19) ** 2));

/**
 * Mixes two boxes, so the dot changes place and shape together. `arc` lifts the middle of the way, in pixels.
 * With `fall` the dot drops onto the second box instead. `rim` is how thick the dot is, measured from its edge: a ring
 * has a thin one.
 */
export function blend(a, b, t, arc = 0, fall = false) {
  const k = smooth(t);
  const mix = (key) => lerp(a[key], b[key], k);
  return {
    x: mix('x'),
    y: fall ? lerp(a.y, b.y, drop(t)) : mix('y') - arc * 4 * t * (1 - t),
    width: mix('width'),
    height: mix('height'),
    round: mix('round'),
    ...('rim' in a && 'rim' in b && { rim: mix('rim') }),
  };
}

/**
 * The outline of a tail behind something that has moved through `places`, oldest first: from a point it widens to
 * `radius`. Returns null when the places are too close together for a tail.
 */
export function tailOf(places, radius) {
  const spine = places.filter(({ x, y }, i) => i === 0 || Math.hypot(x - places[i - 1].x, y - places[i - 1].y) > 0.5);
  if (spine.length < 3) return null;
  const [left, right] = [[], []];
  spine.forEach(({ x, y }, i) => {
    const [before, after] = [spine[Math.max(0, i - 1)], spine[Math.min(spine.length - 1, i + 1)]];
    const [dx, dy] = [after.x - before.x, after.y - before.y];
    const width = (radius * (i / (spine.length - 1)) ** 0.8) / (Math.hypot(dx, dy) || 1);
    left.push([x - dy * width, y + dx * width]);
    right.unshift([x + dy * width, y - dx * width]);
  });
  return [...left, ...right];
}
