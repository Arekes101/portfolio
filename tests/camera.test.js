import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { aim, mixShots, shotAt } from '../src/world/camera.js';

const [first, second] = [
  { look: [0, 0, 0], azimuth: 0, elevation: 90, span: 10 },
  { look: [4, 2, 0], azimuth: 40, elevation: 20, span: 30 },
];
const linear = (t) => t;
const view = { width: 1200, height: 800 };

test('a shot between two others is a mix of them', () => {
  assert.deepEqual(mixShots(first, second, 0), first);
  assert.deepEqual(mixShots(first, second, 1), second);
  assert.deepEqual(mixShots(first, second, 0.5), { look: [2, 1, 0], azimuth: 20, elevation: 55, span: 20 });
});

test('the first and the last shot stay before and after the list', () => {
  const list = [[1, first], [3, second]];
  assert.equal(shotAt(list, 0, linear), first);
  assert.equal(shotAt(list, 9, linear), second);
  assert.equal(shotAt(list, 2, linear).span, 20);
});

/** Where the camera sees a point, in pixels of the window. */
function seen(shot, room, point) {
  const camera = new PerspectiveCamera(20, 1, 0.5, 100);
  aim(camera, shot, view, room);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const { x, y } = new Vector3(...point).project(camera);
  return { x: ((x + 1) / 2) * view.width, y: ((1 - y) / 2) * view.height };
}

test('the camera puts what it looks at in the middle of the free room', () => {
  const room = { left: 600, top: 100, width: 500, height: 400 };
  for (const shot of [first, second]) {
    const { x, y } = seen(shot, room, shot.look);
    assert.ok(Math.hypot(x - 850, y - 300) < 0.01, `${x}, ${y}`);
  }
});

test('from straight above, the span fits into the room and nothing is turned', () => {
  const room = { left: 100, top: 200, width: 900, height: 300 };
  const [left, right] = [seen(first, room, [-5, 0, 0]), seen(first, room, [5, 0, 0])];
  assert.ok(Math.abs(right.x - left.x - 300) < 0.01);
  assert.ok(Math.abs(right.y - left.y) < 0.01);
  assert.ok(seen(first, room, [0, 0, 5]).y > seen(first, room, [0, 0, -5]).y);
});
