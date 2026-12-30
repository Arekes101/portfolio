/**
 * The way of a payment through Banking Services, as a track for marbles. `x` goes to the right, `z` towards you and `y`
 * up, and a marble has a radius of 0.3. The track is made of straight legs and bends, and always goes down.
 */
export const RADIUS = 0.3;
const STEP = 0.1; // between two points of the track
const START = { x: -6.2, z: -5.6, heading: 0 }; // a heading of 0 is to the right, and a quarter turn more is towards you
const END_HEIGHT = 0.55;

/** `fall` is how much a leg goes down for each unit of its length. */
const LEGS = [
  { name: 'top', length: 10.4, fall: 0.08 },
  { name: 'scales', bend: Math.PI, radius: 2.3, fall: 0.08 },
  { name: 'back', length: 7.6, fall: 0.08 },
  { name: 'turn', bend: -Math.PI, radius: 1.9, fall: 0.08 },
  { name: 'front', length: 6, fall: 0.08 },
  { name: 'queue', bend: Math.PI * 5, radius: 1.9, fall: 0.094 },
  { name: 'exit', length: 6.2, fall: 0.05 },
].map((leg) => ({ ...leg, length: leg.length ?? Math.abs(leg.bend) * leg.radius }));

const startOf = (name) => LEGS.slice(0, LEGS.findIndex((leg) => leg.name === name)).reduce((sum, { length }) => sum + length, 0);
const endOf = (name) => startOf(name) + LEGS.find((leg) => leg.name === name).length;

export const LENGTH = endOf('exit');

/** Where things happen, as distances along the track. */
export const PLACES = {
  gate: startOf('top') + 3.9,
  pending: startOf('top') + 8.4,
  scales: startOf('scales') + LEGS[1].length / 2,
  success: startOf('back') + 2.2,
  queue: startOf('queue'),
  exit: endOf('queue'),
  bell: LENGTH,
};

/** The middle of the bends that things stand in. */
export const MIDDLES = { scales: { x: 4.2, z: -3.3 }, queue: { x: 2.6, z: 4.7 } };

/** Where you are after `distance` on a leg that begins at `place`. */
function along({ bend, radius, fall }, { x, y, z, heading }, distance) {
  if (!bend) return { x: x + Math.cos(heading) * distance, y: y - fall * distance, z: z + Math.sin(heading) * distance, heading };
  const side = Math.sign(bend);
  const turned = heading + (side * distance) / radius;
  return {
    x: x + side * radius * (Math.sin(turned) - Math.sin(heading)),
    y: y - fall * distance,
    z: z - side * radius * (Math.cos(turned) - Math.cos(heading)),
    heading: turned,
  };
}

const top = END_HEIGHT + LEGS.reduce((sum, { fall, length }) => sum + fall * length, 0);
const corners = LEGS.reduce((places, leg) => [...places, along(leg, places.at(-1), leg.length)], [{ ...START, y: top }]);

/** The place on the track at a distance from its start, and the heading there. */
export function placeAt(distance) {
  const s = Math.min(Math.max(distance, 0), LENGTH);
  const i = Math.max(0, LEGS.findLastIndex(({ name }) => startOf(name) <= s));
  return along(LEGS[i], corners[i], s - startOf(LEGS[i].name));
}

/** Points along the whole track, close enough together to draw it. */
const PIECES = Math.ceil(LENGTH / STEP);
export const track = Array.from({ length: PIECES + 1 }, (_, i) => placeAt((i / PIECES) * LENGTH));

/**
 * Turns a list of [time, distance] into a smooth run that never goes back. It is nearly at rest at the times that are
 * marked with a third value: how fast it still goes there, as a part of its average speed around it.
 */
export function runOf(knots) {
  const slopes = knots.slice(1).map(([time, distance], i) => (distance - knots[i][1]) / (time - knots[i][0]));
  const speeds = knots.map(([, , part = 1], i) => {
    const [before, after] = [slopes[i - 1] ?? 0, slopes[i] ?? 0];
    return before * after <= 0 ? 0 : part * ((2 * before * after) / (before + after)); // keeps the run from going back
  });
  return (time) => {
    if (time <= knots[0][0]) return knots[0][1];
    const next = knots.findIndex(([at]) => at > time);
    if (next < 0) return knots.at(-1)[1];
    const [[t0, a], [t1, b]] = [knots[next - 1], knots[next]];
    const span = t1 - t0;
    const t = (time - t0) / span;
    return (
      (2 * t ** 3 - 3 * t ** 2 + 1) * a +
      (t ** 3 - 2 * t ** 2 + t) * span * speeds[next - 1] +
      (3 * t ** 2 - 2 * t ** 3) * b +
      (t ** 3 - t ** 2) * span * speeds[next]
    );
  };
}
