import assert from 'node:assert/strict';
import { test } from 'node:test';
import { skyline, totalsOf } from '../src/scenes/projects/skyline.js';

const page = { width: 1000, height: 2000, room: 400 };
const roofs = (points) => points.slice(1, -1).filter((_, i) => i % 2 === 0).map(([, y]) => y);

test('the totals add up to the whole year', () => {
  const calendar = Array.from({ length: 366 }, (_, i) => ({ count: i % 3 }));
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  assert.equal(totalsOf(calendar, 1).length, 53);
  assert.equal(totalsOf(calendar, 2).length, 27);
  assert.equal(sum(totalsOf(calendar, 1)), sum(calendar.map(({ count }) => count)));
  assert.equal(sum(totalsOf(calendar, 2)), sum(calendar.map(({ count }) => count)));
});

test('the busiest week has the highest building', () => {
  const [low, high, none] = roofs(skyline([10, 40, 0], 0, page));
  assert.equal(high, 0);
  assert.ok(high < low && low < none && none < 400);
});

test('the page is whole at the end', () => {
  assert.ok(roofs(skyline([10, 40, 0], 1, page)).every((y) => y === 0));
  assert.deepEqual(skyline([10, 40, 0], 1, page).at(-1), [1000, 2000]);
});

test('a building never gets lower', () => {
  let last = roofs(skyline([10, 40, 0, 7], 0, page));
  for (let t = 0.05; t <= 1; t += 0.05) {
    const now = roofs(skyline([10, 40, 0, 7], t, page));
    now.forEach((y, i) => assert.ok(y <= last[i]));
    last = now;
  }
});

test('a page behind looks over the one in front, and a year without practice is flat', () => {
  const [front, behind] = [0, 0.4].map((lift) => roofs(skyline([10, 40, 0], 0, { ...page, lift })));
  behind.forEach((y, i) => assert.ok(y <= front[i]));
  assert.equal(new Set(roofs(skyline([0, 0, 0], 0, page))).size, 1);
});
