import assert from 'node:assert/strict';
import { test } from 'node:test';
import { atHome, hit, isMoving, moveBlock, push, slide } from '../src/scenes/contact/pushing.js';

const room = { width: 1000, height: 600 };
const block = { x: 500, y: 300, width: 80, height: 100 };

test('a block that was pushed comes back to its place', () => {
  const pushed = atHome();
  assert.ok(!isMoving(pushed));
  push(pushed, { x: 1, y: 0 }, 900, 0.5);
  assert.ok(isMoving(pushed));
  let farthest = 0;
  for (let i = 0; i < 240; i += 1) {
    moveBlock(pushed, 1 / 60);
    farthest = Math.max(farthest, pushed.x);
    assert.ok(pushed.z >= 0, 'it does not sink into the page');
  }
  assert.ok(farthest > 30 && farthest < 200, `it went ${farthest} pixels`);
  assert.ok(!isMoving(pushed));
});

test('a block tips away from the push', () => {
  const pushed = atHome();
  push(pushed, { x: 1, y: 0 }, 500);
  assert.ok(pushed.speed.ry > 0 && pushed.speed.rx === 0);
});

test('the puck stays in the room and comes to rest', () => {
  const puck = { x: 100, y: 100, vx: 5000, vy: -4200, half: 25 };
  for (let i = 0; i < 600; i += 1) {
    slide(puck, room, 1 / 60);
    assert.ok(puck.x >= 25 && puck.x <= 975 && puck.y >= 25 && puck.y <= 575, `it is at ${puck.x}, ${puck.y}`);
  }
  assert.ok(Math.hypot(puck.vx, puck.vy) < 10);
});

test('nothing happens when they do not touch', () => {
  assert.equal(hit({ x: 390, y: 300, vx: 500, vy: 0, half: 25 }, block), null);
});

test('the puck bounces off a block and pushes it on', () => {
  const puck = { x: 400, y: 250, vx: 500, vy: 0, half: 25 };
  const { way, speed, lever } = hit(puck, block);
  assert.deepEqual(way, { x: 1, y: 0 });
  assert.ok(speed > 0 && speed < 500);
  assert.ok(lever < 0, 'above the middle it turns the other way than below it');
  assert.ok(puck.vx < 0 && puck.vx > -500);
  assert.equal(puck.x, 395);
  assert.equal(hit(puck, block), null);
});

test('a puck that already leaves is not turned back', () => {
  const puck = { x: 400, y: 300, vx: -500, vy: 0, half: 25 };
  assert.equal(hit(puck, block).speed, 0);
  assert.equal(puck.vx, -500);
});
