export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const lerp = (a, b, t) => a + (b - a) * t;
/** How far `value` is on its way from `start` to `end`, from 0 to 1. */
export const ramp = (value, start, end) => clamp((value - start) / (end - start));
export const smooth = (t) => t * t * (3 - 2 * t);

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
 * With `fall` the dot drops onto the second box instead.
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
  };
}
