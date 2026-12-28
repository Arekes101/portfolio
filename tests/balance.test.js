import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advise, heightAt, HOLDINGS, roll, wholeShares, withShare } from '../src/scenes/balance/drift.js';

const sum = (values) => values.reduce((total, value) => total + value, 0);

test('advice follows the five-point rule of the app', () => {
  assert.equal(advise(56, 50), 'Reduce');
  assert.equal(advise(55, 50), 'Hold');
  assert.equal(advise(45, 50), 'Hold');
  assert.equal(advise(44, 50), 'Increase');
});

test('shares always add up to 100', () => {
  const shares = withShare([50, 30, 20], 2, 38);
  assert.ok(Math.abs(sum(shares) - 100) < 1e-9);
  assert.equal(shares[2], 38);
  assert.ok(Math.abs(shares[0] / shares[1] - 5 / 3) < 1e-9);
  assert.equal(sum(wholeShares(shares)), 100);
  assert.equal(sum(wholeShares([33.4, 33.3, 33.3])), 100);
});

test('a share cannot take everything or vanish', () => {
  assert.equal(withShare([50, 30, 20], 0, 400)[0], 90);
  assert.equal(withShare([50, 30, 20], 0, -4)[0], 2);
});

test('the ground passes through every holding and meets the edges level', () => {
  const heights = [-40, 10, 60];
  assert.deepEqual([1 / 6, 1 / 2, 5 / 6].map((x) => Math.round(heightAt(heights, x))), heights);
  assert.equal(heightAt(heights, 0), 0);
  assert.equal(heightAt(heights, 1), 0);
});

test('the ball rolls into the dip and rests on level ground', () => {
  let ball = { x: 0.7, speed: 0 };
  for (let i = 0; i < 60 * 20; i += 1) ball = roll(ball, [80, -80, 80], 1 / 60, 1400);
  assert.ok(Math.abs(ball.x - 0.5) < 0.03, `stopped at ${ball.x}`);
  const still = roll({ x: 0.4, speed: 0 }, HOLDINGS.map(() => 0), 1 / 60, 1400);
  assert.deepEqual(still, { x: 0.4, speed: 0 });
});
