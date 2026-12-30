import { BufferGeometry, Color, Float32BufferAttribute, ShapeUtils, Vector2 } from 'three';
import { glyphs } from '../solid/glyphs.js';

const CAPITALS = 0.7; // height of the capitals, in type sizes
const SPACE = 0.3;

const cornersOf = (shape) => Array.from({ length: shape.length / 2 }, (_, i) => new Vector2(shape[i * 2], shape[i * 2 + 1]));

function isInside({ x, y }, corners) {
  return corners.reduce((inside, a, i) => {
    const b = corners.at(i - 1);
    return a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x ? !inside : inside;
  }, false);
}

/**
 * A word cut out of thick board. It stands on the ground with its middle at 0, `height` tall and `depth` thick, and
 * looks towards you. `front` and `side` are its colours.
 */
export function wordGeometry(text, { height, depth, front, side }) {
  const size = height / CAPITALS;
  const word = [...text.toUpperCase()].map((letter) => glyphs[letter] ?? { width: SPACE, shapes: [] });
  const [positions, normals, colors] = [[], [], []];
  const [frontColor, sideColor] = [new Color(front), new Color(side)];
  const add = (points, normal, color) => {
    for (const [x, y, z] of points) {
      positions.push(x, y, z);
      normals.push(...normal);
      colors.push(color.r, color.g, color.b);
    }
  };

  let left = (-word.reduce((sum, { width }) => sum + width, 0) * size) / 2;
  for (const { width, shapes } of word) {
    const outlines = shapes.map((shape) => cornersOf(shape).map(({ x, y }) => new Vector2(left + x * size, y * size)));
    const holes = outlines.filter((outline) => ShapeUtils.area(outline) > 0); // outer shapes go round clockwise
    for (const outline of outlines) {
      if (holes.includes(outline)) continue;
      const own = holes.filter(([corner]) => isInside(corner, outline));
      const corners = [...outline, ...own.flat()];
      for (const face of ShapeUtils.triangulateShape(outline, own)) {
        let points = face.map((i) => corners[i]);
        if (ShapeUtils.area(points) < 0) points = points.reverse();
        add(points.map(({ x, y }) => [x, y, depth / 2]), [0, 0, 1], frontColor);
        add(points.reverse().map(({ x, y }) => [x, y, -depth / 2]), [0, 0, -1], frontColor);
      }
    }
    for (const outline of outlines) {
      outline.forEach((a, i) => {
        const b = outline[(i + 1) % outline.length];
        const long = a.distanceTo(b);
        const [f, k] = [depth / 2, -depth / 2];
        add([[a.x, a.y, k], [b.x, b.y, f], [b.x, b.y, k], [a.x, a.y, k], [a.x, a.y, f], [b.x, b.y, f]], [(a.y - b.y) / long, (b.x - a.x) / long, 0], sideColor);
      });
    }
    left += width * size;
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return geometry;
}
