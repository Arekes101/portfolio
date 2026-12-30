/**
 * The last words are blocks that stand on the page, and the full stop slides between them like a puck. Places are in
 * pixels and turns in radians. A block is always on its way back to its own place, so the words can be read again soon.
 */
import { spring } from '../../story/track.js';

const FRICTION = 0.9; // seconds in which the puck loses most of its speed
const BOUNCE = 0.72; // how much of its speed the puck keeps when it hits something
const WEIGHT = 0.42; // how much of that speed a block takes over
const TIP = 0.0052; // how far a block tips over, for each pixel per second
const HOP = 0.55; // how high it jumps
const FASTEST = 3200;

const WAYS = ['x', 'y', 'z', 'rx', 'ry', 'rz'];
const SPRINGS = { x: [70, 9], y: [70, 9], z: [120, 9], rx: [85, 6.5], ry: [85, 6.5], rz: [75, 7] };

/** How far a block is from its own place, and how fast it moves. */
export const atHome = () => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, speed: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 } });

export function moveBlock(block, seconds) {
  for (const way of WAYS) {
    const next = spring({ at: block[way], speed: block.speed[way] }, 0, seconds, ...SPRINGS[way]);
    block[way] = next.at;
    block.speed[way] = next.speed;
  }
  // The page is in the way.
  if (block.z < 0) {
    block.z = 0;
    block.speed.z = Math.abs(block.speed.z) * 0.3;
  }
}

export const isMoving = (block) => WAYS.some((way) => Math.abs(block[way]) > 0.002 || Math.abs(block.speed[way]) > 0.02);

/**
 * Pushes a block. The push has a direction and a speed, and `lever` tells how far from the middle it hits, from -1 to 1,
 * to the left or right of the direction.
 */
export function push(block, { x, y }, speed, lever = 0) {
  block.speed.x += x * speed;
  block.speed.y += y * speed;
  block.speed.z += speed * HOP;
  block.speed.ry += x * speed * TIP;
  block.speed.rx -= y * speed * TIP;
  block.speed.rz += lever * speed * TIP * 0.7;
}

/** Slides the puck on. It bounces off the edges of the room. */
export function slide(puck, room, seconds) {
  const quick = Math.hypot(puck.vx, puck.vy);
  const slower = Math.exp(-seconds / FRICTION) * Math.min(1, FASTEST / (quick || 1));
  puck.vx *= slower;
  puck.vy *= slower;
  for (const [way, speed, length] of [['x', 'vx', room.width], ['y', 'vy', room.height]]) {
    puck[way] += puck[speed] * seconds;
    const [low, high] = [puck.half, length - puck.half];
    if (puck[way] < low || puck[way] > high) {
      puck[way] = puck[way] < low ? low : high;
      puck[speed] = Math.abs(puck[speed]) * BOUNCE * (puck[way] === low ? 1 : -1);
    }
  }
}

/**
 * Lets the puck hit something with a middle and half a width and height. The puck leaves it at once, and the return
 * value tells how a block has to be pushed, or null when they do not touch.
 */
export function hit(puck, { x, y, width, height }) {
  const [dx, dy] = [puck.x - x, puck.y - y];
  const [overX, overY] = [width + puck.half - Math.abs(dx), height + puck.half - Math.abs(dy)];
  if (overX <= 0 || overY <= 0) return null;
  const isSide = overX < overY;
  const way = isSide ? { x: -Math.sign(dx) || 1, y: 0 } : { x: 0, y: -Math.sign(dy) || 1 }; // from the puck to the block
  const speed = puck.vx * way.x + puck.vy * way.y;
  if (isSide) puck.x -= way.x * overX;
  else puck.y -= way.y * overY;
  if (speed <= 0) return { way, speed: 0, lever: 0 };
  puck.vx -= way.x * speed * (1 + BOUNCE);
  puck.vy -= way.y * speed * (1 + BOUNCE);
  const lever = isSide ? (dy / height) * way.x : (-dx / width) * way.y;
  return { way, speed: speed * WEIGHT, lever: Math.max(-1, Math.min(1, lever)) };
}
