import { seenFrom } from '../../solid/solid.js';

/** Draws the depth of the court: the sides of the bricks, the room behind them and the pieces of broken ones. */
const EYE = 900; // pixels between the reader and the court
const DEPTH = 46; // how thick a brick is
const ROOM = [140, 420, 1100]; // the distances of the frames that show the room
const GRAVITY = 1500;
const TONES = {
  paper: ['#fff6f2', '#a89689', '#7d6d62'],
  sand: ['#d7c1b3', '#8b786c', '#67574d'],
  wood: ['#a98e7e', '#6f5b4f', '#52433a'],
};

/** Breaks a brick into pieces that fly away from the place where it was hit. */
export function shatter({ x, y, width, height, tone }, from) {
  const [columns, rows] = [Math.max(3, Math.round(width / 34)), 2];
  const [w, h] = [width / columns, height / rows];
  const jitter = () => (Math.random() - 0.5) * 0.5;
  return Array.from({ length: columns * rows }, (_, i) => {
    const [px, py] = [x + (i % columns) * w + w / 2, y + Math.floor(i / columns) * h + h / 2];
    const [dx, dy] = [px - from.x, py - from.y];
    const near = 1 / (1 + Math.hypot(dx, dy) / 60);
    return {
      tone,
      x: px,
      y: py,
      vx: dx * 5 * near + (Math.random() - 0.5) * 160,
      vy: dy * 4 * near - 60 - Math.random() * 220,
      corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [(a * (1 + jitter()) * w) / 2, (b * (1 + jitter()) * h) / 2]),
      turn: 0,
      lean: Math.random() * 6,
      spin: (Math.random() - 0.5) * 9,
      roll: (Math.random() - 0.5) * 16,
    };
  });
}

export function moveShards(shards, seconds, height) {
  for (const shard of shards) {
    shard.vy += GRAVITY * seconds;
    shard.x += shard.vx * seconds;
    shard.y += shard.vy * seconds;
    shard.turn += shard.spin * seconds;
    shard.lean += shard.roll * seconds;
  }
  return shards.filter(({ y }) => y < height + 200);
}

function fill(context, points, color) {
  context.beginPath();
  points.forEach(({ x, y }, i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

/** A solid block whose front is on the court. You see the sides that face the eye. */
function block(context, eye, { x, y, width, height, tone }, depth) {
  const [, side, under] = TONES[tone];
  const front = [{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }];
  const back = front.map((corner) => seenFrom(eye, { ...corner, z: -depth }));
  const edge = (i, color) => fill(context, [front[i], front[(i + 1) % 4], back[(i + 1) % 4], back[i]], color);
  if (eye.y < y) edge(0, under);
  if (eye.y > y + height) edge(2, under);
  if (eye.x < x) edge(3, side);
  if (eye.x > x + width) edge(1, side);
}

/**
 * `eye` is what the reader looks at. The room and the bricks are seen from there, so they turn when it moves.
 * `path` is where the ball will go, if the reader may know.
 */
export function drawCourt(canvas, { eye: { x, y }, bricks, paddle, shards, balls, radius, path }) {
  const density = Math.min(2, window.devicePixelRatio);
  const [width, height] = [canvas.clientWidth, canvas.clientHeight];
  if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
  }
  const context = canvas.getContext('2d');
  context.setTransform(density, 0, 0, density, 0, 0);
  context.clearRect(0, 0, width, height);
  const eye = { x, y, z: EYE };

  const frames = [0, ...ROOM].map((z) => [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }].map((corner) => seenFrom(eye, { ...corner, z: -z })));
  context.strokeStyle = 'rgba(255, 246, 242, 0.2)';
  context.lineWidth = 1.5;
  for (const frame of frames.slice(1)) context.strokeRect(frame[0].x, frame[0].y, frame[1].x - frame[0].x, frame[2].y - frame[0].y);
  context.beginPath();
  frames[0].forEach((corner, i) => {
    context.moveTo(corner.x, corner.y);
    context.lineTo(frames.at(-1)[i].x, frames.at(-1)[i].y);
  });
  context.stroke();

  // The ones that are farthest from the eye go first, so that the others can cover their sides.
  const away = (brick) => Math.hypot(brick.x + brick.width / 2 - x, brick.y + brick.height / 2 - y);
  for (const brick of [...bricks].sort((a, b) => away(b) - away(a))) block(context, eye, brick, DEPTH);
  if (paddle) block(context, eye, paddle, DEPTH * 0.7);

  for (const { tone, corners, turn, lean, ...shard } of shards) {
    const [cos, sin, flat] = [Math.cos(turn), Math.sin(turn), Math.cos(lean)];
    fill(context, corners.map(([a, b]) => ({ x: shard.x + a * cos - b * flat * sin, y: shard.y + a * sin + b * flat * cos })), TONES[tone][flat > 0 ? 0 : 1]);
  }

  if (path?.length > 1) {
    context.beginPath();
    path.forEach((point, i) => (i ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y)));
    context.setLineDash([2, 12]);
    context.lineCap = 'round';
    context.lineWidth = 4;
    context.strokeStyle = 'rgba(255, 246, 242, 0.7)';
    context.stroke();
    context.setLineDash([]);
  }
  context.fillStyle = TONES.paper[0];
  for (const ball of balls) {
    context.beginPath();
    context.arc(ball.x, ball.y, radius, 0, Math.PI * 2);
    context.fill();
  }
}
