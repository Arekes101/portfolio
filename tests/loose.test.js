import assert from 'node:assert/strict';
import { test } from 'node:test';
import { letLoose, moveLoose } from '../src/scenes/journey/loose.js';

test('a loose thing falls, bounces lower and lower and is gone in the end', () => {
  let things = [letLoose({ x: 0, y: 2, z: 0 }, [1, 0, 0])];
  const heights = [];
  let seconds = 0;
  while (things.length && seconds < 5) {
    things = moveLoose(things, 1 / 60);
    seconds += 1 / 60;
    if (things.length) heights.push(things[0].y);
  }
  assert.ok(Math.min(...heights) >= 0.3, 'it does not sink into the ground');
  const landed = heights.indexOf(Math.min(...heights));
  assert.ok(Math.max(...heights.slice(landed)) < 1.2, 'it does not bounce as high as it came from');
  assert.ok(seconds > 1.5 && seconds < 2.2, `it was there for ${seconds} seconds`);
});

test('something can push it on its way', () => {
  const [thing] = moveLoose([letLoose({ x: 0, y: 2, z: 0 }, [1, 0, 0])], 0.1, (it) => { it.vx = -5; });
  assert.equal(thing.vx, -5);
});
