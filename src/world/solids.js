import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Euler, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Paints a shape in one colour and puts it in its place, so that many of them can become one and be drawn at once. */
export function part(geometry, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, scale = [1, 1, 1] } = {}) {
  const loose = geometry.index ? geometry.toNonIndexed() : geometry;
  loose.deleteAttribute('uv');
  loose.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(...scale)));
  const { r, g, b } = new Color(color);
  const { count } = loose.attributes.position;
  loose.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count * 3 }, (_, i) => [r, g, b][i % 3]), 3));
  return loose;
}

export const box = (width, height, depth, color, place) => part(new BoxGeometry(width, height, depth), color, place);
export const cylinder = (radius, height, color, place, sides = 40) => part(new CylinderGeometry(radius, radius, height, sides), color, place);
export const join = (parts) => mergeGeometries(parts);

/**
 * Pulls a profile along a path. The path is a list of { x, y, z, heading }. The profile is a list of edges, each with
 * two ends [side, up] and the direction that it faces at both of them: [side, up] again.
 */
export function pull(path, edges, color) {
  const [positions, normals, index] = [[], [], []];
  for (const [[a, b], [na, nb]] of edges) {
    const base = positions.length / 3;
    path.forEach(({ x, y, z, heading }, i) => {
      const [sx, sz] = [-Math.sin(heading), Math.cos(heading)];
      for (const [[side, up], [facing, rising]] of [[a, na], [b, nb]]) {
        positions.push(x + sx * side, y + up, z + sz * side);
        normals.push(sx * facing, rising, sz * facing);
      }
      if (i === 0) return;
      const k = base + i * 2;
      // Which way round a triangle goes decides which side of it can be seen.
      const faces = (b[0] - a[0]) * (na[1] + nb[1]) - (b[1] - a[1]) * (na[0] + nb[0]) > 0;
      index.push(...(faces ? [k - 2, k - 1, k, k, k - 1, k + 1] : [k - 2, k, k - 1, k, k + 1, k - 1]));
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return part(geometry, color);
}
