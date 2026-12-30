import assert from 'node:assert/strict';
import { test } from 'node:test';
import { around, foldPlane, lookAt, turn } from '../src/solid/plane.js';

const SHEET = { width: 210, height: 297 };
const fold = (corners, flaps, pinch, lift) => foldPlane({ ...SHEET, corners, flaps, pinch, lift });
const near = (a, b, message) => a.forEach((value, i) => assert.ok(Math.abs(value - b[i]) < 1e-6, `${message}: ${a} is not ${b}`));
const area = (points) => Math.abs(points.reduce((sum, [x, y], i) => {
  const [nextX, nextY] = points[(i + 1) % points.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;
const STEPS = [[0, 0, 0], [0.4, 0, 0], [1, 0, 0], [1, 0.3, 0], [1, 1, 0], [1, 1, 0.45], [1, 1, 1], [1, 1, 1, 12]];

test('the facets make up the whole sheet', () => {
  const total = fold(0, 0, 0).reduce((sum, { corners }) => sum + area(corners), 0);
  assert.ok(Math.abs(total - SHEET.width * SHEET.height) < 1e-6);
});

test('an unfolded sheet lies flat where it was', () => {
  for (const { corners, matrix } of fold(0, 0, 0)) for (const corner of corners) near(turn(matrix, corner), [...corner, 0], 'corner');
});

test('the paper never tears: facets that share a corner keep sharing it', () => {
  for (const step of STEPS) {
    const facets = fold(...step);
    const side = facets.filter(({ side: own }) => own === 1);
    for (let i = 0; i + 1 < side.length; i += 1) {
      const shared = side[i].corners.filter(([x, y]) => side[i + 1].corners.some(([x2, y2]) => Math.hypot(x - x2, y - y2) < 1e-6));
      assert.equal(shared.length, 2, 'neighbours share an edge');
      for (const corner of shared) near(turn(side[i].matrix, corner), turn(side[i + 1].matrix, corner), `edge ${i} at ${step}`);
    }
    // Both halves are joined along the middle.
    const [right, left] = [1, -1].map((own) => facets.find((facet) => facet.side === own && facet.part === 'keel'));
    near(turn(right.matrix, [0, SHEET.height]), turn(left.matrix, [0, SHEET.height]), `middle at ${step}`);
  }
});

test('the first folds put the corners and then the slanted edges on the middle', () => {
  const corner = fold(1, 0, 0).at(7); // the right end of the top edge
  near(turn(corner.matrix, [105, 0]), [0, 105, 0], 'corner');
  const flap = fold(1, 1, 0).at(3); // the slanted edge
  near(turn(flap.matrix, [105, 105]), [0, 105 * Math.SQRT2, 0], 'edge');
});

test('at the end the wings are level and the middle hangs below them', () => {
  const facets = fold(1, 1, 1);
  const [keel, wing] = facets;
  assert.ok(turn(keel.matrix, [0, SHEET.height])[2] < -30);
  for (const corner of wing.corners) assert.ok(Math.abs(turn(wing.matrix, corner)[2]) < 1e-6);
  const tip = turn(fold(1, 1, 1, 12)[1].matrix, [105, SHEET.height]);
  assert.ok(tip[2] > 5, 'and they can be raised');
});

test('the paper on top is drawn last, from both sides', () => {
  const order = (view, step = [1, 1, 0]) => lookAt(fold(...step), view).filter(({ side, part }) => side === 1 && part === 'wing').map(({ order: place }) => place);
  const [base, flap, corner, inner] = order(around([0, 1, 0], 0));
  assert.ok(base < inner && inner < corner && corner < flap);
  const below = order(around([0, 1, 0], Math.PI));
  assert.ok(below[0] > below[3] && below[3] > below[2] && below[2] > below[1]);
});

test('folded corners show the back of the paper', () => {
  const seen = lookAt(fold(1, 0, 0), around([0, 1, 0], 0));
  assert.deepEqual(seen.slice(0, 8).map(({ isFront }) => isFront), [true, true, true, true, false, false, false, false]);
});
