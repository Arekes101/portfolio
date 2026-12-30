import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moveShards, shatter } from '../src/scenes/arcade/court.js';

const brick = { x: 100, y: 50, width: 170, height: 40, tone: 'sand' };

test('a broken brick becomes pieces that fill its place', () => {
  const shards = shatter(brick, { x: 185, y: 90 });
  assert.equal(shards.length, 10);
  for (const { x, y, tone, corners } of shards) {
    assert.ok(x > 100 && x < 270 && y > 50 && y < 90);
    assert.equal(tone, 'sand');
    assert.equal(corners.length, 4);
  }
});

test('the pieces fall and are forgotten below the court', () => {
  let shards = shatter(brick, { x: 185, y: 90 });
  for (let i = 0; i < 180; i += 1) shards = moveShards(shards, 1 / 60, 500);
  assert.equal(shards.length, 0);
});
