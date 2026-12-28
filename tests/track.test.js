import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blend, locate, ramp } from '../src/story/track.js';

const stops = [{ start: 0, end: 100 }, { start: 200, end: 200 }, { start: 300, end: 500 }];

test('the dot stays at a stop while the stop holds it', () => {
  assert.deepEqual(locate(stops, 50), { from: 0, to: 0, t: 0 });
  assert.deepEqual(locate(stops, 200), { from: 1, to: 1, t: 0 });
});

test('the dot travels between stops', () => {
  assert.deepEqual(locate(stops, 150), { from: 0, to: 1, t: 0.5 });
  assert.deepEqual(locate(stops, 225), { from: 1, to: 2, t: 0.25 });
});

test('the dot waits at the ends of the story', () => {
  assert.deepEqual(locate(stops, -40), { from: 0, to: 0, t: 0 });
  assert.deepEqual(locate(stops, 9000), { from: 2, to: 2, t: 0 });
});

test('a trip starts and ends exactly on its stops', () => {
  const a = { x: 0, y: 10, width: 40, height: 40, round: 0.5 };
  const b = { x: 100, y: 50, width: 4, height: 60, round: 0 };
  assert.deepEqual(blend(a, b, 0, 80), a);
  assert.deepEqual(blend(a, b, 1, 80), b);
  assert.equal(blend(a, b, 0.5, 80).y, 30 - 80);
});

test('a falling dot speeds up, bounces and ends on its stop', () => {
  const [a, b] = [0, 100].map((y) => ({ x: 0, y, width: 40, height: 40, round: 20 }));
  const height = (t) => blend(a, b, t, 0, true).y;
  assert.ok(height(0.31) < 30);
  assert.ok(Math.abs(height(0.62) - 100) < 1);
  assert.ok(height(0.81) < 70);
  assert.ok(Math.abs(height(1) - 100) < 1e-9);
});

test('ramp stops at both ends', () => {
  assert.equal(ramp(5, 10, 20), 0);
  assert.equal(ramp(15, 10, 20), 0.5);
  assert.equal(ramp(50, 10, 20), 1);
});
