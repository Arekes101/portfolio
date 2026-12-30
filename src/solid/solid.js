/**
 * Letters cut out of thick board. This is the geometry; board.js draws it.
 * Places are in pixels: x to the right, y down, and z out of the page towards the reader. The page itself is where the
 * back of a letter lies, at -depth, so that the front of a letter that stands still is at 0.
 */

const CAPITALS = 0.7; // height of the capitals, in type sizes

/**
 * How a letter stands. `x`, `y` and `z` move it, measured in heights of the stage, and `rx`, `ry` and `rz` turn it
 * around its middle, in radians. `grow` is its height and `thick` its depth, both from 0 to 1.
 */
export const standing = () => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, grow: 1, thick: 1 });

function turner({ rx, ry, rz }) {
  const [sx, cx, sy, cy, sz, cz] = [rx, ry, rz].flatMap((angle) => [Math.sin(angle), Math.cos(angle)]);
  return (x, y, z) => {
    const [y1, z1] = [y * cx - z * sx, y * sx + z * cx];
    const [x2, z2] = [x * cy + z1 * sy, z1 * cy - x * sy];
    return [x2 * cz - y1 * sz, x2 * sz + y1 * cz, z2];
  };
}

/** Every corner of a letter in space. Each shape becomes a list of pairs: a corner of the front and the one behind it. */
export function solidOf({ glyph, x, y, size }, pose, depth, unit = 1) {
  const middle = [x + (glyph.width * size) / 2, y - (CAPITALS * size) / 2, -depth / 2];
  const turn = turner(pose);
  const place = (right, up, z) => {
    const [dx, dy, dz] = turn(x + right * size - middle[0], y - up * size * pose.grow - middle[1], z - middle[2]);
    return { x: middle[0] + dx + pose.x * unit, y: middle[1] + dy + pose.y * unit, z: middle[2] + dz + pose.z * unit };
  };
  const front = -depth * (1 - pose.thick);
  return glyph.shapes.map((shape) =>
    Array.from({ length: shape.length / 2 }, (_, i) => [place(shape[i * 2], shape[i * 2 + 1], front), place(shape[i * 2], shape[i * 2 + 1], -depth)]),
  );
}

/** Where the eye sees a point on the page. Things behind the page shrink towards the eye's place on it. */
export function seenFrom(eye, { x, y, z }) {
  const scale = eye.z / Math.max(eye.z - z, eye.z * 0.12);
  return { x: eye.x + (x - eye.x) * scale, y: eye.y + (y - eye.y) * scale };
}

/** Where a lamp throws the shadow of a point, on a page that lies at -depth. */
export function shadowOf(lamp, { x, y, z }, depth) {
  const scale = (lamp.z + depth) / Math.max(lamp.z - z, lamp.z * 0.45);
  return { x: lamp.x + (x - lamp.x) * scale, y: lamp.y + (y - lamp.y) * scale, z: -depth };
}

/** Positive when the points go clockwise as you see them. */
export function areaOf(points) {
  return points.reduce((sum, a, i) => {
    const b = points[(i + 1) % points.length];
    return sum + (a.x * b.y - b.x * a.y) / 2;
  }, 0);
}

/**
 * The sides of a letter that the eye can see, the farthest first. `light` tells how directly the lamp shines on a side,
 * from 0 to 1.
 */
export function sidesOf(solid, eye, lamp) {
  const sides = [];
  for (const rim of solid) {
    rim.forEach(([a, d], i) => {
      const [b, c] = rim[(i + 1) % rim.length];
      const points = [a, b, c, d].map((point) => seenFrom(eye, point));
      if (areaOf(points) > -0.5) return; // it faces away
      const [ux, uy, uz, vx, vy, vz] = [b.x - a.x, b.y - a.y, b.z - a.z, d.x - a.x, d.y - a.y, d.z - a.z];
      const normal = [uz * vy - uy * vz, ux * vz - uz * vx, uy * vx - ux * vy];
      const middle = [(a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2];
      const ray = [lamp.x - middle[0], lamp.y - middle[1], lamp.z - middle[2]];
      const dot = normal.reduce((sum, value, k) => sum + value * ray[k], 0);
      sides.push({
        points,
        light: Math.max(0, dot / ((Math.hypot(...normal) * Math.hypot(...ray)) || 1)),
        distance: Math.hypot(eye.x - middle[0], eye.y - middle[1], eye.z - middle[2]),
      });
    });
  }
  return sides.sort((p, q) => q.distance - p.distance);
}
