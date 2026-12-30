import { clamp } from '../../story/track.js';

const STEP = 1 / 240; // small enough that the ball cannot pass through a brick between two steps
const MEMORY = 1.3; // seconds that can be undone
const REWIND = 2.2; // how much faster time runs backwards
const WIDE = 1.7;

/** Some skills help you when their brick falls. */
export const POWERS = { Kafka: 'balls', Docker: 'wide', Git: 'undo', TypeScript: 'aim' };

const copy = ({ x, y, vx, vy }) => ({ x, y, vx, vy });

/**
 * A new round. Sizes are in pixels; `speed` is in pixels per second. A brick may have a `power`. The first ball is the
 * red one.
 */
export const createGame = ({ width, height, radius, bricks, paddle, speed }) => ({
  width, height, radius, speed,
  paddle: { ...paddle, narrow: paddle.width },
  bricks: bricks.map((brick) => ({ ...brick, standing: true })),
  balls: [{ x: paddle.x, y: paddle.y - radius, vx: 0, vy: 0 }],
  past: [], // where the red ball was, the newest last
  undos: 0,
  aims: false,
  phase: 'ready',
});

export function serve(game) {
  const angle = 0.35 + Math.random() * 0.3;
  const side = Math.random() < 0.5 ? -1 : 1;
  Object.assign(game.balls[0], { vx: Math.sin(angle) * game.speed * side, vy: -Math.cos(angle) * game.speed });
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

/** Moves a ball on by one step and turns it at the walls. */
function fly(ball, { radius, width }, step) {
  ball.x += ball.vx * step;
  ball.y += ball.vy * step;
  if (ball.x < radius) ball.vx = Math.abs(ball.vx);
  if (ball.x > width - radius) ball.vx = -Math.abs(ball.vx);
  if (ball.y < radius) ball.vy = Math.abs(ball.vy);
}

/** The ball leaves the paddle at a steeper angle the closer it landed to an edge. */
function bounce(ball, { paddle, radius, speed }) {
  const offset = (ball.x - paddle.x) / (paddle.width / 2);
  if (ball.vy <= 0 || Math.abs(offset) > 1.1 || ball.y <= paddle.y - radius || ball.y >= paddle.y + radius) return false;
  const angle = clamp(offset, -1, 1) * 1.05;
  Object.assign(ball, { vx: Math.sin(angle) * speed, vy: -Math.cos(angle) * speed, y: paddle.y - radius });
  return true;
}

function give(game, power, { x, y }) {
  if (power === 'wide') game.paddle.width = game.paddle.narrow * WIDE;
  if (power === 'undo') game.undos += 1;
  if (power === 'aim') game.aims = true;
  if (power === 'balls') {
    for (const angle of [-0.5, 0.5]) game.balls.push({ x, y, vx: Math.sin(angle) * game.speed, vy: Math.cos(angle) * game.speed });
  }
}

/** Runs time backwards for the red ball, up to where it was before the miss. */
function rewind(game, seconds) {
  const back = Math.ceil((seconds * REWIND) / STEP);
  const state = game.past.splice(Math.max(0, game.past.length - back))[0];
  if (state) Object.assign(game.balls[0], state);
  if (!game.past.length) game.phase = 'playing';
}

/**
 * Moves the game on. Returns what happened: { brick } with its index and the place of the ball, { power } when that
 * brick had one, and { undone } when a miss is taken back.
 */
export function play(game, seconds) {
  const { balls, paddle, radius, height, bricks } = game;
  const events = [];
  if (game.phase === 'ready') Object.assign(balls[0], { x: paddle.x, y: paddle.y - radius });
  if (game.phase === 'rewinding') rewind(game, seconds);

  for (let left = seconds; left > 0 && game.phase === 'playing'; left -= STEP) {
    const step = Math.min(left, STEP);
    for (const ball of [...balls]) {
      fly(ball, game, step);
      bounce(ball, game);
      const index = bricks.findIndex((brick) => brick.standing && hitBrick(ball, radius, brick));
      if (index >= 0) {
        const { power } = bricks[index];
        bricks[index].standing = false;
        events.push({ brick: index, x: ball.x, y: ball.y });
        if (power) {
          give(game, power, ball);
          events.push({ power });
        }
        if (!bricks.some((brick) => brick.standing)) game.phase = 'won';
      }
    }
    game.past.push(copy(balls[0]));
    if (game.past.length > MEMORY / STEP) game.past.shift();

    // When the red ball is lost and there is another one, that becomes the red ball.
    const inPlay = balls.filter(({ y }) => y <= height + radius * 2);
    if (inPlay.length < balls.length && inPlay.length) balls.splice(0, balls.length, ...inPlay);
    if (!inPlay.length) {
      if (game.undos > 0) {
        game.undos -= 1;
        game.phase = 'rewinding';
        balls.splice(1);
        events.push({ undone: true });
      } else {
        game.phase = 'lost';
      }
    }
  }
  return events;
}

/** Where the red ball will fly until it is as low as the paddle, as a list of its turning points. */
export function pathOf(game, seconds = 2) {
  const ball = copy(game.balls[0]);
  const bricks = game.bricks.filter(({ standing }) => standing);
  const points = [{ x: ball.x, y: ball.y }];
  for (let time = 0; time < seconds; time += STEP) {
    const { vx, vy } = ball;
    fly(ball, game, STEP);
    const hit = bricks.findIndex((brick) => hitBrick(ball, game.radius, brick));
    if (hit >= 0) bricks.splice(hit, 1);
    const hasLanded = ball.vy > 0 && ball.y > game.paddle.y - game.radius;
    if (vx !== ball.vx || vy !== ball.vy || hasLanded) points.push({ x: ball.x, y: ball.y });
    if (hasLanded) break;
  }
  return points;
}
