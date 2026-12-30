import assert from 'node:assert/strict';
import { test } from 'node:test';
import { angleOf, cityAt, heightOf, hopAt, placeOf, ringOf } from '../src/scenes/practice/city.js';

const WEEKS = 53;
const close = (a, b, allowed = 1e-6) => assert.ok(Math.abs(a - b) < allowed, `${a} is not ${b}`);
const cells = Array.from({ length: WEEKS * 7 }, (_, i) => {
  const [week, row] = [Math.floor(i / 7), i % 7];
  return { week, row, count: i % 5, flat: { x: week - 26, z: (row - 3) * 1.6, width: 0.86, depth: 1.4 } };
});

test('the height of a tower grows evenly with the submissions', () => {
  close(heightOf(24) - heightOf(23), heightOf(1) - heightOf(0));
  close((heightOf(20) - heightOf(0)) / (heightOf(10) - heightOf(0)), 2);
});

test('the strip starts straight and ends as a ring without a gap', () => {
  const flat = placeOf({ week: 10, row: 5 }, WEEKS, 0, 0);
  assert.deepEqual([flat.x, flat.z, flat.facing], [-16, 2, 0]);
  const near = placeOf({ week: 10, row: 5 }, WEEKS, 0.001, 0);
  close(near.x, flat.x, 0.1);
  close(near.z, flat.z, 0.2);

  const ring = Array.from({ length: WEEKS }, (_, week) => placeOf({ week, row: 0 }, WEEKS, 1, 0));
  const step = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  ring.forEach((place, week) => close(step(place, ring.at(week - 1)), step(ring[0], ring[1])));
  close(step(ring[0], ring[1]), 1, 0.01);
});

test('a turn brings a week to the front', () => {
  const { x, z } = placeOf({ week: 50, row: 3 }, WEEKS, 1, -angleOf(50, WEEKS));
  close(x, 0);
  close(z, 0);
  close(Math.hypot(placeOf({ week: 7, row: 3 }, WEEKS, 1, 1).x, placeOf({ week: 7, row: 3 }, WEEKS, 1, 1).z + ringOf(WEEKS)), ringOf(WEEKS));
});

test('the city starts exactly where the calendar is on the page', () => {
  cityAt(cells, WEEKS, 0, 2).forEach((block, i) => {
    const { x, z, width, depth } = cells[i].flat;
    assert.deepEqual([block.x, block.z, block.width, block.depth, block.facing], [x, z, width, depth, 0]);
    assert.ok(block.height < 0.05);
  });
  cityAt(cells, WEEKS, 1, 0).forEach((block, i) => close(block.height, heightOf(cells[i].count)));
});

test('no block jumps while the city rises', () => {
  let last = cityAt(cells, WEEKS, 0, 0);
  for (let rise = 0.01; rise <= 1; rise += 0.01) {
    const now = cityAt(cells, WEEKS, rise, 0);
    now.forEach(({ x, z }, i) => assert.ok(Math.hypot(x - last[i].x, z - last[i].z) < 2.2, `day ${i} at ${rise}`));
    last = now;
  }
});

test('a hop starts and ends on the towers and goes over them', () => {
  const [from, to] = [{ x: 0, y: 1, z: 0 }, { x: 6, y: 4, z: -8 }];
  assert.deepEqual(hopAt(from, to, 0), from);
  assert.deepEqual(hopAt(from, to, 1), to);
  assert.ok(hopAt(from, to, 0.5).y > 5);
});
