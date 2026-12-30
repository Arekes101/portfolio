import { CylinderGeometry, ExtrudeGeometry, LatheGeometry, Path, Shape, TorusGeometry, Vector2 } from 'three';
import { box, cylinder, join, part, pull } from '../../world/solids.js';
import { COLORS } from '../../world/world.js';
import { LENGTH, PLACES, placeAt, RADIUS, track } from './course.js';
import { BELL, COLUMN, DISH, SCALES, SHELF, SIGN } from './plan.js';

const { ink, paper, wood } = COLORS;
const FLOOR = -0.12; // the underside of the track, measured from where the marbles touch it
const HALF = 0.46; // half the width of the track
export const HOLE = 0.41;

/** The profile of the track: a round groove in a thick board. */
function groove() {
  const [reach, pieces, radius] = [1.25, 8, 0.37];
  const inner = Array.from({ length: pieces + 1 }, (_, i) => {
    const angle = -reach + (2 * reach * i) / pieces;
    return { at: [Math.sin(angle) * radius, radius - Math.cos(angle) * radius], facing: [-Math.sin(angle), Math.cos(angle)] };
  });
  const [left, right] = [inner[0].at, inner.at(-1).at];
  const flat = (a, b, facing) => [[a, b], [facing, facing]];
  return [
    ...inner.slice(1).map((to, i) => [[inner[i].at, to.at], [inner[i].facing, to.facing]]),
    flat([-HALF, left[1]], left, [0, 1]),
    flat(right, [HALF, right[1]], [0, 1]),
    flat([HALF, right[1]], [HALF, FLOOR], [1, 0]),
    flat([HALF, FLOOR], [-HALF, FLOOR], [0, -1]),
    flat([-HALF, FLOOR], [-HALF, left[1]], [-1, 0]),
  ];
}

const post = (x, z, top, radius = 0.06) => cylinder(radius, top, wood, { x, y: top / 2, z }, 10);

function trackParts() {
  const cap = ({ x, y, z }) => box(0.03, 0.36, HALF * 2, paper, { x, y: y + 0.06, z });
  const posts = [];
  for (let s = 0.6; s < LENGTH; s += 3.3) {
    const { x, y, z } = placeAt(s);
    if (s < PLACES.queue + 0.5 || s > PLACES.exit) posts.push(post(x, z, y + FLOOR));
  }
  return [pull(track.filter((_, i) => i % 2 === 0 || i === track.length - 1), groove(), paper), cap(track[0]), ...posts];
}

/** The queue winds around a column, and beams hold it there. */
function columnParts() {
  const beams = [];
  for (let s = PLACES.queue + 1.5; s < PLACES.exit; s += 2.98) {
    const { x, y, z, heading } = placeAt(s);
    beams.push(box(0.1, 0.1, 1, wood, { x: (x + COLUMN.x) / 2, y: y + FLOOR - 0.05, z: (z + COLUMN.z) / 2, ry: -heading }));
  }
  const { x, z, top, radius } = COLUMN;
  return [...beams, cylinder(radius, top, wood, { x, y: top / 2, z }), cylinder(1.42, 0.14, wood, { x, y: top, z })];
}

/** The gate is a wall with a round hole, and next to it is a shelf for its name. */
function gateParts() {
  const { x, y, z } = placeAt(PLACES.gate);
  const wall = new Shape([[-0.95, FLOOR], [0.95, FLOOR], [0.95, 1.6], [-0.95, 1.6]].map((corner) => new Vector2(...corner)));
  wall.holes.push(new Path().absarc(0, RADIUS + 0.02, HOLE, 0, Math.PI * 2));
  const thick = 0.3;
  return [
    part(new ExtrudeGeometry(wall, { depth: thick, bevelEnabled: false, curveSegments: 24 }), paper, { x: x - thick / 2, y, z, ry: Math.PI / 2 }),
    ...[-0.8, 0.8].map((side) => post(x, z + side, y + FLOOR)),
    box(SHELF.width, 0.08, 0.5, wood, { ...SHELF, y: SHELF.y - 0.04 }),
    ...[-1, 1].map((side) => post(SHELF.x + side * (SHELF.width / 2 - 0.3), SHELF.z, SHELF.y - 0.04)),
  ];
}

/** Everything that stands still. It becomes one shape, so that it is drawn at once. */
export const standingModel = () =>
  join([
    ...trackParts(),
    ...columnParts(),
    ...gateParts(),
    ...[-1, 1].map((side) => post(SIGN.x + side * (SIGN.width / 2 + 0.1), SIGN.z, SIGN.y + 0.12)),
    post(SCALES.x, SCALES.z, SCALES.y + 0.2, 0.09),
    cylinder(0.72, 0.1, paper, { x: BELL.x, y: 0.05, z: BELL.z }),
    part(new TorusGeometry(DISH.radius, 0.07, 10, 40), paper, { x: DISH.x, y: 0.07, z: DISH.z, rx: Math.PI / 2 }),
  ]);

/** A board with a side for each word. */
export const signModel = () => {
  const { width, height } = SIGN;
  return join([box(width, height, 0.1, paper, { z: 0.05 }), box(width, height, 0.1, ink, { z: -0.05 })]);
};

export const armModel = () => join([box(SCALES.arm * 2 + 0.2, 0.12, 0.16, ink), cylinder(0.16, 0.26, ink, { rx: Math.PI / 2 }, 24)]);

export const panModel = () => {
  const [half, { drop, pan }] = [0.42, SCALES];
  const threads = [-1, 1].map((side) => cylinder(0.02, Math.hypot(drop, half), ink, { x: (side * half) / 2, y: drop / 2, rz: side * Math.atan2(half, drop) }, 6));
  return join([cylinder(pan, 0.08, paper), ...threads]);
};

export const COIN = 0.12; // how thick one is
export const coinModel = () => join([cylinder(0.27, COIN - 0.02, ink, {}, 28), cylinder(0.2, COIN, wood, {}, 28)]);

export const hatchModel = () => part(new CylinderGeometry(HOLE + 0.03, HOLE + 0.03, 0.08, 36), ink, { rz: Math.PI / 2 });

export const bellModel = () => {
  const outline = [[1, 0], [1, 0.12], [0.89, 0.4], [0.68, 0.72], [0.36, 0.92], [0.13, 0.98], [0.13, 1.2], [0, 1.2]];
  const { radius, top } = BELL;
  return part(new LatheGeometry(outline.map(([x, y]) => new Vector2(x * radius, (y / 1.2) * (top - 0.1))), 40), ink);
};
