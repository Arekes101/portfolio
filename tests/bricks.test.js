import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGame, play, serve } from '../src/scenes/arcade/bricks.js';

const brick = (x, y) => ({ x, y, width: 90, height: 30 });
const start = (bricks = [brick(0, 0), brick(100, 0), brick(200, 0), brick(300, 0)]) =>
  createGame({ width: 400, height: 500, radius: 8, bricks, paddle: { x: 200, y: 480, width: 90 }, speed: 600 });

test('the ball rests on the paddle until it is served', () => {
  const game = start();
  game.paddle.x = 120;
  assert.deepEqual(play(game, 1), []);
  assert.deepEqual([game.ball.x, game.ball.y], [120, 472]);
});

test('a brick falls once and sends the ball back', () => {
  const game = start([brick(155, 0), brick(0, 0)]);
  game.phase = 'playing';
  Object.assign(game.ball, { x: 200, y: 100, vx: 0, vy: -600 });
  assert.deepEqual(play(game, 0.2), [0]);
  assert.ok(game.ball.vy > 0);
  assert.equal(game.bricks[0].standing, false);
});

test('missing the ball ends the round', () => {
  const game = start();
  game.phase = 'playing';
  Object.assign(game.ball, { x: 20, y: 400, vx: 0, vy: 600 });
  play(game, 1);
  assert.equal(game.phase, 'lost');
});

test('the ball never leaves the walls, even after a slow frame', () => {
  const game = start();
  serve(game);
  for (let i = 0; i < 600 && game.phase === 'playing'; i += 1) {
    game.paddle.x = game.ball.x;
    play(game, i % 50 === 0 ? 0.25 : 1 / 60);
    assert.ok(game.ball.x > 0 && game.ball.x < 400 && game.ball.y > 0, `${game.ball.x}, ${game.ball.y}`);
  }
});

test('following the ball clears the wall and wins', () => {
  const game = start();
  serve(game);
  for (let i = 0; i < 60 * 120 && game.phase === 'playing'; i += 1) {
    game.paddle.x = game.ball.x + Math.sin(i / 7) * 40;
    play(game, 1 / 60);
  }
  assert.equal(game.phase, 'won');
});
