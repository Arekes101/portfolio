import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LENGTH, MIDDLES, PLACES, placeAt, RADIUS, runOf, track } from '../src/scenes/journey/course.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

test('the track always goes down and has no gaps', () => {
  for (let i = 1; i < track.length; i += 1) {
    assert.ok(track[i].y < track[i - 1].y, `point ${i} is not lower`);
    assert.ok(distance(track[i], track[i - 1]) < 0.12, `gap before point ${i}`);
  }
  assert.ok(track.at(-1).y > RADIUS);
});

test('the places come in the order of the payment', () => {
  const order = Object.values(PLACES);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.equal(PLACES.bell, LENGTH);
});

test('there is room for a marble between two turns of the track', () => {
  // Points that are far apart along the track but close together seen from above lie over each other.
  for (let i = 0; i < track.length; i += 4) {
    for (let k = i + 30; k < track.length; k += 1) {
      const above = Math.hypot(track[i].x - track[k].x, track[i].z - track[k].z);
      if (above < 0.7) assert.ok(track[i].y - track[k].y > RADIUS * 2 + 0.4, `points ${i} and ${k} are too close`);
    }
  }
});

test('the bends go around the things that stand in them', () => {
  const gap = (place, middle) => Math.hypot(place.x - middle.x, place.z - middle.z);
  assert.ok(Math.abs(gap(placeAt(PLACES.scales), MIDDLES.scales) - 2.3) < 0.01);
  for (const s of [PLACES.queue + 1, PLACES.queue + 14, PLACES.exit - 1]) assert.ok(Math.abs(gap(placeAt(s), MIDDLES.queue) - 1.9) < 0.01);
});

test('placeAt stays on the track, also before its start and after its end', () => {
  assert.deepEqual(placeAt(-3), track[0]);
  assert.deepEqual(placeAt(LENGTH + 3), track.at(-1));
  assert.ok(Math.abs(distance(placeAt(10), placeAt(11)) - 1) < 0.01);
});

test('a run passes through its knots, never goes back, and slows down where it should', () => {
  const run = runOf([[0, 0], [1, 5, 0.1], [2, 6, 0.1], [4, 20]]);
  assert.deepEqual([-1, 0, 1, 2, 4, 9].map((time) => Math.round(run(time) * 1000) / 1000), [0, 0, 5, 6, 20, 20]);
  let last = 0;
  for (let time = 0; time <= 4; time += 0.01) {
    assert.ok(run(time) >= last - 1e-9);
    last = run(time);
  }
  assert.ok(run(1.01) - run(1) < 0.01);
});
