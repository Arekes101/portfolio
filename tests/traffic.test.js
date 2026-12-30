import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTraffic, GAP } from '../src/scenes/journey/traffic.js';

const track = { length: 73, gate: 3.9, exit: 67 };
const FRAME = 1 / 60;

function runUntilEmpty(traffic, onStep = () => {}) {
  const total = { arrived: 0, refused: 0, seconds: 0 };
  while (traffic.left && total.seconds < 120) {
    const { arrived, refused } = traffic.step(FRAME);
    total.arrived += arrived.length;
    total.refused += refused.length;
    total.seconds += FRAME;
    onStep(traffic.line, arrived);
  }
  return total;
}

test('every payment arrives, and none is counted twice', () => {
  const traffic = createTraffic(track);
  traffic.send(100);
  const { arrived, refused, seconds } = runUntilEmpty(traffic);
  assert.deepEqual([arrived, refused], [100, 0]);
  assert.ok(seconds < 30, `took ${seconds} seconds`);
});

test('no marble rolls into the one in front of it, or back', () => {
  const traffic = createTraffic(track);
  traffic.send(60);
  const last = new Map();
  runUntilEmpty(traffic, (line) => {
    line.forEach((marble, i) => {
      if (i > 0) assert.ok(line[i - 1].s - marble.s >= GAP - 1e-6);
      assert.ok(marble.s >= (last.get(marble) ?? 0));
      last.set(marble, marble.s);
    });
  });
});

test('a queue forms before the exit, and they leave it one at a time', () => {
  const traffic = createTraffic(track);
  traffic.send(100);
  let longest = 0;
  let together = 0;
  runUntilEmpty(traffic, (line, arrived) => {
    longest = Math.max(longest, line.filter(({ s }) => s > track.exit - 25 && s < track.exit).length);
    together = Math.max(together, arrived.length);
  });
  assert.ok(longest > 15, `only ${longest} in the queue`);
  assert.equal(together, 1);
});

test('the gate turns a forged payment away and lets the others through', () => {
  const traffic = createTraffic(track);
  traffic.send(3);
  traffic.send(1, true);
  traffic.send(3);
  const { arrived, refused } = runUntilEmpty(traffic);
  assert.deepEqual([arrived, refused], [6, 1]);
});

test('clear takes everything off the track', () => {
  const traffic = createTraffic(track);
  traffic.send(5);
  traffic.step(FRAME);
  traffic.clear();
  assert.equal(traffic.left, 0);
});
