import letters from '../data/letters.json';

/** The outlines of the letters, for a type size of 1. The file has them in thousandths, which makes it a lot smaller. */
export const glyphs = Object.fromEntries(
  Object.entries(letters).map(([letter, { width, shapes }]) => [letter, { width: width / 1000, shapes: shapes.map((shape) => shape.map((value) => value / 1000)) }]),
);
