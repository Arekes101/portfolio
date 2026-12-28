import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CROWD, drawLot, personAt, SERVE } from '../src/scenes/seats/crowd.js';

const people = Array.from({ length: CROWD }, (_, person) => person);
const distance = ({ x, y }) => Math.hypot(x, y);

test('everyone starts off the screen and has left by the end', () => {
  for (const person of people) {
    assert.ok(distance(personAt(person, 0, 1500)) > 1400);
    assert.ok(personAt(person, 1, 1500).alpha < 1e-9);
  }
});

test('the queue keeps people apart', () => {
  const places = people.map((person) => personAt(person, SERVE[0], 1500));
  for (const a of people) for (const b of people) {
    if (a < b) assert.ok(Math.hypot(places[a].x - places[b].x, places[a].y - places[b].y) > 11, `${a} and ${b}`);
  }
});

test('nobody jumps when the scroll moves a little', () => {
  for (const person of people) {
    let last = personAt(person, 0, 1500);
    for (let step = 1; step <= 2000; step += 1) {
      const next = personAt(person, step / 2000, 1500);
      const moved = Math.hypot(next.x - last.x, next.y - last.y);
      assert.ok(moved < 60, `person ${person} moved ${moved.toFixed()} px at ${step / 2000}`);
      last = next;
    }
  }
});

test('any of the 100 people can be first', () => {
  const drawn = Array.from({ length: 5000 }, drawLot);
  assert.equal(Math.min(...drawn), 1);
  assert.equal(Math.max(...drawn), 100);
});
