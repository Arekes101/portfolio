/** What has left the track flies, bounces on the ground and then gets smaller until it is gone. */
const GRAVITY = 15;
const BOUNCE = 0.45;
const LIFE = 1.5; // seconds
const SHRINK = 0.35;

/** `radius` is how far its middle stays from the ground. `spin` is how fast it turns, for things that are not round. */
export const letLoose = ({ x, y, z }, [vx, vy, vz], { radius = 0.3, spin = 0 } = {}) => ({ x, y, z, vx, vy, vz, radius, spin, turned: 0, age: 0, size: 1 });

/** Moves them on and returns those that are still there. `onMove` can push one, for example when it hits something. */
export function moveLoose(things, seconds, onMove = () => {}) {
  for (const thing of things) {
    thing.age += seconds;
    thing.vy -= GRAVITY * seconds;
    thing.x += thing.vx * seconds;
    thing.y += thing.vy * seconds;
    thing.z += thing.vz * seconds;
    thing.turned += thing.spin * seconds;
    if (thing.y < thing.radius) {
      thing.y = thing.radius;
      thing.vy = Math.abs(thing.vy) * BOUNCE;
      thing.vx *= 0.7;
      thing.vz *= 0.7;
      thing.spin *= 0.6;
    }
    thing.size = Math.min(1, Math.max(0, (LIFE + SHRINK - thing.age) / SHRINK));
    onMove(thing);
  }
  return things.filter(({ size }) => size > 0);
}
