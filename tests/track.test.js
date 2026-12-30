import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blend, catchUp, locate, ramp, spring, tailOf } from '../src/story/track.js';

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

test('the rim of a ring changes with its shape, but only between two things that have one', () => {
  const [ball, lens] = [{ x: 0, y: 0, width: 40, height: 40, round: 20, rim: 20 }, { x: 10, y: 0, width: 100, height: 100, round: 50, rim: 4 }];
  assert.equal(blend(ball, lens, 0.5).rim, 12);
  assert.equal(blend(ball, lens, 1).rim, 4);
  assert.ok(!('rim' in blend({ x: 0, y: 0, width: 40, height: 40, round: 20 }, lens, 0.5)));
});

test('a follower arrives at the same time at every frame rate', () => {
  const after = (frames) => {
    let left = 1;
    for (let i = 0; i < frames; i += 1) left *= 1 - catchUp(1 / frames, 0.3);
    return left;
  };
  assert.ok(Math.abs(after(30) - after(144)) < 1e-9);
});

test('a tail starts at a point and is as wide as the dot at its end', () => {
  const places = Array.from({ length: 6 }, (_, i) => ({ x: i * 10, y: 0 }));
  const outline = tailOf(places, 8);
  assert.equal(outline.length, 12);
  assert.ok(Math.abs(outline[0][1]) < 1e-9 && Math.abs(outline.at(-1)[1]) < 1e-9);
  assert.equal(Math.abs(outline[5][1] - outline[6][1]), 16);
  assert.equal(tailOf([{ x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: 0.2, y: 0 }], 8), null);
});

test('a spring reaches its goal, also when frames are long', () => {
  for (const frame of [1 / 120, 1 / 60, 0.1]) {
    let it = { at: 0, speed: 0 };
    for (let seconds = 0; seconds < 3; seconds += frame) it = spring(it, 5, frame, 130, 17);
    assert.ok(Math.abs(it.at - 5) < 0.001 && Math.abs(it.speed) < 0.01, `after frames of ${frame} seconds it is at ${it.at}`);
  }
});
