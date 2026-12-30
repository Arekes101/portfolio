import { clamp, lerp, ramp, smooth } from '../../story/track.js';

/**
 * The calendar as a city. It starts as the flat strip of weeks that you see on the page, bends until the end of the year
 * meets its beginning, and every day grows into a tower. One unit is the width of a week in the flat calendar.
 */
const BASE = 0.12; // thickness of a day without submissions
const STEP = 0.32; // how much higher a tower gets with each submission
const FLAT = 0.02; // how thick everything is while it is still a drawing
const DAYS = 7;
const PLATE = 0.84; // part of its place that a block fills

/** How tall the tower of a day is. */
export const heightOf = (count) => BASE + count * STEP;

/** The distance from the middle of the ring to its middle row, for a ring whose innermost row has the same pitch as the strip. */
export const ringOf = (weeks) => weeks / (2 * Math.PI) + (DAYS - 1) / 2;

/** The angle of a week on the closed ring. The middle of the calendar is at 0, which is in front. */
export const angleOf = (week, weeks) => ((week - (weeks - 1) / 2) / weeks) * 2 * Math.PI;

/**
 * Where a day is when the strip is bent by `bend`, from 0 to 1, and has turned by `turn` around the ring: its middle on
 * the ground, the way it faces, and the size of its block.
 */
export function placeOf({ week, row }, weeks, bend, turn) {
  const side = row - (DAYS - 1) / 2;
  const share = (2 * Math.PI) / weeks;
  if (bend < 1e-4) return { x: week - (weeks - 1) / 2, z: side, facing: 0, width: PLATE, depth: PLATE };
  const pitch = lerp(1, share * ringOf(weeks), bend); // of the middle row
  const radius = pitch / (share * bend);
  const angle = bend * (angleOf(week, weeks) + turn);
  return {
    x: (radius + side) * Math.sin(angle),
    z: -radius + (radius + side) * Math.cos(angle),
    facing: angle,
    width: (pitch / radius) * (radius + side) * PLATE,
    depth: PLATE,
  };
}

/**
 * All blocks at one moment. `cells` are the days with their `week`, `row`, `count` and where they are on the page:
 * `flat` with x, z, width and depth. `rise` from 0 to 1 bends the strip and lets the towers grow, week after week.
 */
export function cityAt(cells, weeks, rise, turn) {
  const bend = smooth(ramp(rise, 0.05, 0.85));
  const loose = smooth(ramp(rise, 0, 0.35)); // how far a day has left its place on the page
  return cells.map((cell) => {
    const start = (cell.week / weeks) * 0.45 + 0.2;
    const grown = smooth(ramp(rise, start, start + 0.35));
    const place = placeOf(cell, weeks, bend, turn);
    const mix = (key) => lerp(cell.flat[key], place[key], loose);
    return { x: mix('x'), z: mix('z'), width: mix('width'), depth: mix('depth'), facing: place.facing * loose, height: lerp(FLAT, heightOf(cell.count), grown) };
  });
}

/** Where the ball is on its way from one place to the next, for `t` from 0 to 1. It jumps higher when it goes further. */
export function hopAt(from, to, t) {
  const k = clamp(t);
  const high = 1.6 + Math.hypot(to.x - from.x, to.z - from.z) * 0.22 + Math.abs(to.y - from.y) * 0.2;
  return { x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k) + high * 4 * k * (1 - k), z: lerp(from.z, to.z, k) };
}
