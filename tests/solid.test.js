import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaOf, seenFrom, shadowOf, sidesOf, solidOf, standing } from '../src/solid/solid.js';

// A square letter with corners like those in letters.json: from the baseline up, and clockwise as you see it.
const letter = { glyph: { width: 0.7, shapes: [[0, 0, 0, 0.7, 0.7, 0.7, 0.7, 0]] }, x: 100, y: 170, size: 100 };
const DEPTH = 40;
const lamp = { x: 0, y: 0, z: 900 };
const near = (a, b, allowed = 1e-6) => assert.ok(Math.abs(a - b) < allowed, `${a} is not ${b}`);

test('a letter that stands still has its front on the page and its back behind it', () => {
  const [rim] = solidOf(letter, standing(), DEPTH);
  assert.equal(rim.length, 4);
  for (const [front, back] of rim) {
    near(front.z, 0);
    near(back.z, -DEPTH);
    near(front.x, back.x);
    near(front.y, back.y);
  }
  assert.deepEqual([...new Set(rim.map(([{ x }]) => Math.round(x)))].sort((a, b) => a - b), [100, 170]);
  assert.deepEqual([...new Set(rim.map(([{ y }]) => Math.round(y)))].sort((a, b) => a - b), [100, 170]);
});

test('a turned letter keeps its size and its middle', () => {
  const pose = { ...standing(), rx: 0.7, ry: -0.4, rz: 1.1, x: 0.5 };
  const [rim] = solidOf(letter, pose, DEPTH, 200);
  const all = rim.flat();
  const middle = (key) => all.reduce((sum, point) => sum + point[key], 0) / all.length;
  near(middle('x'), 135 + 100);
  near(middle('y'), 135);
  near(middle('z'), -DEPTH / 2);
  const [[a, behind], [b]] = rim;
  near(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), 70);
  near(Math.hypot(a.x - behind.x, a.y - behind.y, a.z - behind.z), DEPTH);
});

test('things behind the page come closer to the place of the eye', () => {
  const eye = { x: 50, y: 50, z: 1000 };
  assert.deepEqual(seenFrom(eye, { x: 80, y: 20, z: 0 }), { x: 80, y: 20 });
  const { x, y } = seenFrom(eye, { x: 80, y: 20, z: -500 });
  near(x, 70);
  near(y, 30);
});

test('a shadow lies on the page, away from the lamp', () => {
  const shadow = shadowOf(lamp, { x: 100, y: 100, z: 50 }, DEPTH);
  assert.equal(shadow.z, -DEPTH);
  assert.ok(shadow.x > 100 && shadow.y > 100);
});

test('the eye sees the sides that face it, the far ones first', () => {
  const solid = solidOf(letter, standing(), DEPTH);
  assert.equal(sidesOf(solid, { x: 135, y: 135, z: 900 }, lamp).length, 0, 'from the front there is nothing but the front');
  const fromCorner = sidesOf(solid, { x: 600, y: 700, z: 900 }, lamp);
  assert.equal(fromCorner.length, 2);
  assert.ok(fromCorner[0].distance >= fromCorner[1].distance);
  for (const { light, points } of fromCorner) {
    assert.ok(light >= 0 && light <= 1);
    assert.equal(points.length, 4);
  }
});

test('the area tells which way round the points go', () => {
  const square = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
  assert.equal(areaOf(square), 100);
  assert.equal(areaOf([...square].reverse()), -100);
});
