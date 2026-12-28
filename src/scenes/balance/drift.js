import { clamp, lerp, smooth } from '../../story/track.js';

/** Share of the portfolio each holding should have, in percent. */
export const HOLDINGS = [
  { name: 'Indian stocks', target: 50 },
  { name: 'US stocks', target: 30 },
  { name: 'Crypto', target: 20 },
];
/** The app speaks up when a holding is more than this many points off, and so does this scene. */
const LIMIT = 5;

export function advise(share, target) {
  if (share - target > LIMIT) return 'Reduce';
  if (share - target < -LIMIT) return 'Increase';
  return 'Hold';
}

/** Changes one share. The others make room in proportion, so the total stays 100. */
export function withShare(shares, index, share) {
  const next = clamp(share, 2, 90);
  const others = 100 - shares[index];
  return shares.map((value, i) => (i === index ? next : (value * (100 - next)) / others));
}

/** Whole percentages that still add up to 100. */
export function wholeShares(shares) {
  const whole = shares.map(Math.floor);
  const byRest = shares.map((share, i) => [share - whole[i], i]).sort(([a], [b]) => b - a);
  for (let left = 100 - whole.reduce((sum, value) => sum + value, 0), i = 0; left > 0; left -= 1, i += 1) whole[byRest[i][1]] += 1;
  return whole;
}

/** Where each holding stands, from the left edge to the right one. */
export const PEAKS = [1 / 6, 1 / 2, 5 / 6];

/** Height of the ground above its level line at `x` (0 to 1): a smooth hill or dip over each holding. */
export function heightAt(heights, x) {
  const points = [[0, 0], ...PEAKS.map((peak, i) => [peak, heights[i]]), [1, 0]];
  const right = Math.max(1, points.findIndex(([at]) => at >= x));
  const [[x0, y0], [x1, y1]] = [points[right - 1], points[right]];
  return lerp(y0, y1, smooth(clamp((x - x0) / (x1 - x0))));
}

/** Moves a ball on the ground for `seconds`. Position and speed are fractions of the width. */
export function roll({ x, speed }, heights, seconds, width) {
  const reach = 0.004;
  const slope = (heightAt(heights, x + reach) - heightAt(heights, x - reach)) / (2 * reach * width);
  const nextSpeed = (speed - slope * 1.9 * seconds) * Math.exp(-0.9 * seconds);
  const nextX = x + nextSpeed * seconds;
  if (nextX < 0.03 || nextX > 0.97) return { x: clamp(nextX, 0.03, 0.97), speed: -nextSpeed * 0.4 };
  return { x: nextX, speed: nextSpeed };
}
