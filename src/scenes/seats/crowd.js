import { lerp, ramp, smooth } from '../../story/track.js';

/** The other people who want the seat. With the red dot that makes 100. */
export const CROWD = 99;

const LINE_UP = [0.36, 0.52]; // when the crowd becomes a queue
export const SERVE = [0.6, 0.84]; // when the queue moves up to the seat
const LEAVE = 0.16; // how long one person takes to walk off

const turn = Math.PI * 2;
/** A repeatable "random" number from 0 to 1, so scrolling back shows the same crowd. */
const chance = (person, salt) => {
  const value = Math.sin(person * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

/** Places in the queue, wound around the seat like a rope: 13 px between people, 17 px between rounds. */
const queue = [];
for (let angle = 0; queue.length <= CROWD; ) {
  const radius = 30 + (17 * angle) / turn;
  queue.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
  angle += 13 / radius;
}

function placeInQueue(number) {
  const whole = Math.min(Math.floor(number), CROWD - 1);
  const [a, b] = [queue[whole], queue[whole + 1]];
  return { x: lerp(a.x, b.x, number - whole), y: lerp(a.y, b.y, number - whole) };
}

/** Which of the 100 people is first in line this time. */
export const drawLot = () => 1 + Math.floor(Math.random() * (CROWD + 1));

/**
 * Where a person is, measured from the seat, when the rush is `progress` (0 to 1) of the way through.
 * `reach` is far enough to be off the screen.
 */
export function personAt(person, progress, reach) {
  const served = ramp(progress, ...SERVE) * CROWD;
  const waiting = person - served;

  if (waiting <= 0 && progress > SERVE[0]) {
    const left = lerp(...SERVE, person / CROWD);
    const away = ramp(progress, left, left + LEAVE);
    const angle = chance(person, 3) * turn;
    const distance = 26 + reach * 0.7 * away * away;
    return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, alpha: 1 - away };
  }

  const place = placeInQueue(Math.max(0, waiting));
  const from = chance(person, 1) * turn;
  const start = { x: Math.cos(from) * reach, y: Math.sin(from) * reach };
  const around = chance(person, 2) * turn;
  const push = 34 + chance(person, 4) * 110;
  const jostle = Math.sin(progress * 60 + person) * 4;
  const crowd = { x: Math.cos(around) * (push + jostle), y: Math.sin(around) * (push - jostle) };

  const delay = chance(person, 5) * 0.16;
  const arrive = 1 - (1 - ramp(progress, delay, delay + 0.2)) ** 3;
  const line = smooth(ramp(progress, ...LINE_UP));
  return {
    x: lerp(lerp(start.x, crowd.x, arrive), place.x, line),
    y: lerp(lerp(start.y, crowd.y, arrive), place.y, line),
    alpha: 1,
  };
}
