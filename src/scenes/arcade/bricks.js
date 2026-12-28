import { clamp } from '../../story/track.js';

const STEP = 1 / 240; // small enough that the ball cannot pass through a brick between two steps

/** A new round. Sizes are in pixels; `speed` is in pixels per second. */
export const createGame = ({ width, height, radius, bricks, paddle, speed }) => ({
  width, height, radius, speed, paddle,
  bricks: bricks.map((brick) => ({ ...brick, standing: true })),
  ball: { x: paddle.x, y: paddle.y - radius, vx: 0, vy: 0 },
  phase: 'ready',
});

export function serve(game) {
  const angle = 0.35 + Math.random() * 0.3;
  const side = Math.random() < 0.5 ? -1 : 1;
  Object.assign(game.ball, { vx: Math.sin(angle) * game.speed * side, vy: -Math.cos(angle) * game.speed });
  game.phase = 'playing';
}

/** The side of the brick that was hit decides which way the ball turns. */
function hitBrick(ball, radius, brick) {
  const dx = ball.x - clamp(ball.x, brick.x, brick.x + brick.width);
  const dy = ball.y - clamp(ball.y, brick.y, brick.y + brick.height);
  if (dx * dx + dy * dy > radius * radius) return false;
  if (Math.abs(dx) > Math.abs(dy)) ball.vx = Math.abs(ball.vx) * Math.sign(dx);
  else ball.vy = Math.abs(ball.vy) * (Math.sign(dy) || -Math.sign(ball.vy));
  return true;
}

/** Moves the game on. Returns the index of every brick that fell. */
export function play(game, seconds) {
  const { ball, paddle, radius, width, height } = game;
  const fallen = [];
  if (game.phase === 'ready') {
    ball.x = paddle.x;
    ball.y = paddle.y - radius;
  }
  for (let left = seconds; left > 0 && game.phase === 'playing'; left -= STEP) {
    const step = Math.min(left, STEP);
    ball.x += ball.vx * step;
    ball.y += ball.vy * step;

    if (ball.x < radius) ball.vx = Math.abs(ball.vx);
    if (ball.x > width - radius) ball.vx = -Math.abs(ball.vx);
    if (ball.y < radius) ball.vy = Math.abs(ball.vy);

    const offset = (ball.x - paddle.x) / (paddle.width / 2);
    if (ball.vy > 0 && Math.abs(offset) <= 1.1 && ball.y > paddle.y - radius && ball.y < paddle.y + radius) {
      // The ball leaves the paddle at a steeper angle the closer it landed to an edge.
      const angle = clamp(offset, -1, 1) * 1.05;
      ball.vx = Math.sin(angle) * game.speed;
      ball.vy = -Math.cos(angle) * game.speed;
      ball.y = paddle.y - radius;
    }

    const index = game.bricks.findIndex((brick) => brick.standing && hitBrick(ball, radius, brick));
    if (index >= 0) {
      game.bricks[index].standing = false;
      fallen.push(index);
      if (!game.bricks.some((brick) => brick.standing)) game.phase = 'won';
    }
    if (ball.y > height + radius * 2) game.phase = 'lost';
  }
  return fallen;
}
