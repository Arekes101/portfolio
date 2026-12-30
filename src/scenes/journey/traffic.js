/**
 * Marbles that roll down the track in one line. None of them can pass another. A forged payment does not get through the
 * gate. After the queue they leave one at a time, however many come in.
 */
export const GAP = 0.62; // between the middles of two marbles that touch
const SPEED = 9; // units per second on the open track
const PULL = 9; // how fast a marble gets faster
const EVERY = 0.11; // seconds between two marbles that set out
const PAUSE = 0.17; // seconds between two that leave the queue

export function createTraffic({ length, gate, exit }) {
  const line = []; // the first one is the farthest
  const waiting = [];
  let sinceStart = EVERY;
  let sinceExit = PAUSE;

  /** Puts marbles at the start of the track. They set out one after the other. */
  const send = (count, forged = false) => {
    for (let i = 0; i < count; i += 1) waiting.push({ s: 0, speed: 2.5, forged });
  };

  /** Moves everything on by some seconds, and tells which marbles arrived and which were turned away. */
  const step = (seconds) => {
    const events = { arrived: [], refused: [] };
    sinceStart += seconds;
    sinceExit += seconds;
    if (waiting.length && sinceStart >= EVERY && (line.at(-1)?.s ?? Infinity) >= GAP) {
      line.push(waiting.shift());
      sinceStart = 0;
    }
    let ahead = Infinity;
    for (const marble of [...line]) {
      marble.speed = Math.min(SPEED, marble.speed + PULL * seconds);
      let goal = Math.min(marble.s + marble.speed * seconds, ahead - GAP);
      if (marble.s < exit && goal >= exit) {
        if (sinceExit < PAUSE) goal = Math.max(marble.s, exit - 0.001);
        else sinceExit = 0;
      }
      goal = Math.max(goal, marble.s);
      marble.speed = Math.min(marble.speed, (goal - marble.s) / seconds + PULL * seconds);
      const refused = marble.forged && goal >= gate;
      marble.s = goal;
      if (refused || goal >= length) {
        line.splice(line.indexOf(marble), 1);
        events[refused ? 'refused' : 'arrived'].push(marble);
      } else {
        ahead = goal;
      }
    }
    return events;
  };

  return {
    line,
    send,
    step,
    /** How many are still on their way. */
    get left() {
      return line.length + waiting.length;
    },
    clear() {
      line.length = 0;
      waiting.length = 0;
    },
  };
}
