import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LENGTH as TRACK, PLACES } from '../src/scenes/journey/course.js';
import { momentAt, othersAt, REST, RINGS, run, stepAt } from '../src/scenes/journey/moments.js';
import { BELL, DISH, fallAt, HIT } from '../src/scenes/journey/plan.js';
import { STEPS } from '../src/scenes/journey/steps.js';

const times = Array.from({ length: 940 }, (_, i) => i / 100);

test('the marble never rolls back, and everything has happened at the end', () => {
  times.forEach((time) => assert.ok(run(time + 0.01) >= run(time) - 1e-9));
  const { rolled, fall, tip, gate } = momentAt(REST);
  assert.deepEqual([rolled, fall, tip, gate], [TRACK, 1, 1, 0]);
});

test('the marble waits until the gate is open', () => {
  for (const time of times) {
    const { rolled, gate } = momentAt(time);
    if (rolled > PLACES.gate - 0.5 && rolled < PLACES.gate + 0.5) assert.ok(gate > 0.9, `closed at ${time}`);
  }
});

test('the text tells each step when the marble is there', () => {
  assert.equal(stepAt(2.5), -1);
  STEPS.forEach(({ place }, i) => {
    const time = times.find((at) => run(at) >= PLACES[place] - 0.01);
    assert.equal(stepAt(time), i, `${place} at ${time}`);
  });
  assert.equal(stepAt(REST), STEPS.length - 1);
});

test('the others stay in front of the marble and apart from each other', () => {
  for (const time of times) {
    const others = othersAt(time);
    assert.ok(others.length < 10);
    if (others.length > 1) assert.ok(Math.hypot(others[0].x - others[1].x, others[0].z - others[1].z, others[0].y - others[1].y) > 0.55);
  }
});

test('the marble falls onto the bell and ends in the dish', () => {
  assert.ok(Math.abs(fallAt(HIT).x - BELL.x) < 1e-9);
  assert.ok(Math.abs(fallAt(1).x - DISH.x) < 1e-9);
  assert.ok(momentAt(RINGS).fall === HIT || Math.abs(momentAt(RINGS).fall - HIT) < 1e-9);
});
