import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGame, pathOf, play, POWERS, serve } from '../src/scenes/arcade/bricks.js';
import { skills } from '../src/content.js';

const brick = (x, y, power) => ({ x, y, width: 90, height: 30, power });
const start = (bricks = [brick(0, 0), brick(100, 0), brick(200, 0), brick(300, 0)]) =>
  createGame({ width: 400, height: 500, radius: 8, bricks, paddle: { x: 200, y: 480, width: 90 }, speed: 600 });
const fallenIn = (events) => events.filter((event) => 'brick' in event).map((event) => event.brick);

/** Shoots the red ball straight up at a brick. */
function shoot(game, x = 200) {
  game.phase = 'playing';
  Object.assign(game.balls[0], { x, y: 100, vx: 0, vy: -600 });
  return play(game, 0.2);
}

test('the ball rests on the paddle until it is served', () => {
  const game = start();
  game.paddle.x = 120;
  assert.deepEqual(play(game, 1), []);
  assert.deepEqual([game.balls[0].x, game.balls[0].y], [120, 472]);
});

test('a brick falls once and sends the ball back', () => {
  const game = start([brick(155, 0), brick(0, 0)]);
  assert.deepEqual(fallenIn(shoot(game)), [0]);
  assert.ok(game.balls[0].vy > 0);
  assert.equal(game.bricks[0].standing, false);
});

test('missing the ball ends the round', () => {
  const game = start();
  game.phase = 'playing';
  Object.assign(game.balls[0], { x: 20, y: 400, vx: 0, vy: 600 });
  play(game, 1);
  assert.equal(game.phase, 'lost');
});

test('the ball never leaves the walls, even after a slow frame', () => {
  const game = start();
  serve(game);
  for (let i = 0; i < 600 && game.phase === 'playing'; i += 1) {
    game.paddle.x = game.balls[0].x;
    play(game, i % 50 === 0 ? 0.25 : 1 / 60);
    const [{ x, y }] = game.balls;
    assert.ok(x > 0 && x < 400 && y > 0, `${x}, ${y}`);
  }
});

test('following the ball clears the wall and wins', () => {
  const game = start();
  serve(game);
  for (let i = 0; i < 60 * 120 && game.phase === 'playing'; i += 1) {
    game.paddle.x = game.balls[0].x + Math.sin(i / 7) * 40;
    play(game, 1 / 60);
  }
  assert.equal(game.phase, 'won');
});

test('the skills with a power are on the wall', () => {
  const all = skills.flatMap(({ items }) => items);
  for (const skill of Object.keys(POWERS)) assert.ok(all.includes(skill), `${skill} is missing`);
});

test('two more balls keep the round going when the red one is lost', () => {
  const game = start([brick(155, 0, 'balls'), brick(0, 0)]);
  const events = shoot(game);
  assert.ok(events.some(({ power }) => power === 'balls'));
  assert.equal(game.balls.length, 3);
  Object.assign(game.balls[0], { x: 20, y: 530, vx: 0, vy: 600 });
  play(game, 1 / 60);
  assert.equal(game.phase, 'playing');
  assert.equal(game.balls.length, 2);
  assert.ok(game.balls[0].y < 500); // another one is the red ball now
});

test('a wider paddle and the path of the ball last for the round', () => {
  const game = start([brick(155, 0, 'wide'), brick(0, 0)]);
  shoot(game);
  assert.ok(game.paddle.width > game.paddle.narrow * 1.5);
  const other = start([brick(155, 0, 'aim'), brick(0, 0)]);
  shoot(other);
  assert.equal(other.aims, true);
});

test('a miss can be undone once: the ball goes back the way it came', () => {
  const game = start([brick(155, 0, 'undo'), brick(0, 0)]);
  shoot(game);
  assert.equal(game.undos, 1);
  game.paddle.x = 60;
  let undone = false;
  for (let i = 0; i < 90 && !undone; i += 1) undone = play(game, 1 / 60).some((event) => event.undone);
  assert.ok(undone);
  assert.equal(game.phase, 'rewinding');
  const lowest = game.balls[0].y;
  for (let i = 0; i < 90 && game.phase === 'rewinding'; i += 1) play(game, 1 / 60);
  assert.equal(game.phase, 'playing');
  assert.ok(game.balls[0].y < lowest - 200, 'it is back up');
  for (let i = 0; i < 120; i += 1) play(game, 1 / 60);
  assert.equal(game.phase, 'lost');
});

test('the path ends where the ball really lands', () => {
  const game = start();
  serve(game);
  const landing = pathOf(game, 5).at(-1);
  while (!(game.balls[0].vy > 0 && game.balls[0].y > 472 - 3)) play(game, 1 / 240);
  assert.ok(Math.abs(game.balls[0].x - landing.x) < 6, `${game.balls[0].x} instead of ${landing.x}`);
});
