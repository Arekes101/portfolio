import assert from 'node:assert/strict';
import { test } from 'node:test';
import { quadMatrix, through } from '../src/story/quad.js';

const near = (point, x, y) => assert.ok(Math.hypot(point.x - x, point.y - y) < 1e-6, `${point.x},${point.y} is not ${x},${y}`);

test('the corners of the element land on the four points', () => {
  const corners = [{ x: 30, y: 12 }, { x: 420, y: 60 }, { x: 380, y: 300 }, { x: 10, y: 250 }];
  const matrix = quadMatrix(400, 200, corners);
  [[0, 0], [400, 0], [400, 200], [0, 200]].forEach(([x, y], i) => near(through(matrix, x, y), corners[i].x, corners[i].y));
});

test('an element that keeps its corners is not changed', () => {
  const matrix = quadMatrix(400, 200, [{ x: 0, y: 0 }, { x: 400, y: 0 }, { x: 400, y: 200 }, { x: 0, y: 200 }]);
  near(through(matrix, 123, 45), 123, 45);
  assert.deepEqual(matrix.map((value) => Math.round(value * 1e9) / 1e9 + 0), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
});

test('the far half of a page that has fallen back looks smaller than the near half', () => {
  const matrix = quadMatrix(100, 100, [{ x: 30, y: 40 }, { x: 70, y: 40 }, { x: 100, y: 100 }, { x: 0, y: 100 }]);
  const { x, y } = through(matrix, 50, 50);
  assert.ok(Math.abs(x - 50) < 1e-6);
  assert.ok(y < 70, `the middle is at ${y}`);
});
