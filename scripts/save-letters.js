// Saves the outlines of the letters that the site cuts out of thick board. Run it after changing the typeface, or when
// the name gets a letter that is not in the English alphabet.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as fontkit from 'fontkit';
import { farewell, profile } from '../src/content.js';

const FONT = '@fontsource/notable/files/notable-latin-400-normal.woff2';
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const TOLERANCE = 0.8; // how far a straight piece may be from the real curve, in thousandths of the type size

const font = fontkit.openSync(fileURLToPath(import.meta.resolve(FONT)));

const thousandths = (value) => Math.round((value / font.unitsPerEm) * 1000);

/** Turns an outline into closed shapes of straight pieces: [x, y, x, y, ...] in thousandths, with y going up. */
function shapesOf({ commands }) {
  const shapes = [];
  let [x, y] = [0, 0];
  for (const { command, args } of commands) {
    if (command === 'moveTo') shapes.push([]);
    if (command === 'quadraticCurveTo') {
      const [cx, cy, x1, y1] = args;
      const pieces = Math.ceil(Math.sqrt(Math.hypot(x - 2 * cx + x1, y - 2 * cy + y1) / (4 * TOLERANCE)));
      for (let i = 1; i < pieces; i += 1) {
        const [t, u] = [i / pieces, 1 - i / pieces];
        shapes.at(-1).push(u * u * x + 2 * u * t * cx + t * t * x1, u * u * y + 2 * u * t * cy + t * t * y1);
      }
    }
    if (command === 'closePath') {
      const shape = shapes.at(-1);
      if (shape[0] === shape.at(-2) && shape[1] === shape.at(-1)) shape.splice(-2);
    } else {
      [x, y] = args.slice(-2);
      shapes.at(-1).push(x, y);
    }
  }
  return shapes.map((shape) => shape.map(thousandths));
}

const wanted = [...new Set(`${ALPHABET}${profile.name}${farewell}`.toUpperCase().replaceAll(' ', ''))].sort();
const letters = Object.fromEntries(
  wanted.map((letter) => {
    const { advanceWidth, path } = font.glyphForCodePoint(letter.codePointAt(0));
    return [letter, { width: thousandths(advanceWidth), shapes: shapesOf(path) }];
  }),
);

await writeFile(new URL('../src/data/letters.json', import.meta.url), `${JSON.stringify(letters)}\n`);
console.log(`Saved ${wanted.length} letters: ${wanted.join(' ')}`);
