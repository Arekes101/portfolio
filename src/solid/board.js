import gsap from 'gsap';
import { glyphs } from './glyphs.js';
import { areaOf, seenFrom, shadowOf, sidesOf, solidOf, standing } from './solid.js';

const EYE = 1250; // pixels between the reader and the page
const LAMP = 620; // pixels between the lamp and the page
const TONES = 12;
const POSE = Object.keys(standing()); // GSAP adds a field of its own to what it moves

/** The colours of a letter: its front, and its sides from dark to lit. */
export const paint = (front, dark, lit) => ({ front, sides: Array.from({ length: TONES }, (_, i) => gsap.utils.interpolate(dark, lit, i / (TONES - 1))) });

function trace(context, points) {
  points.forEach(({ x, y }, i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
  context.closePath();
}

/**
 * Draws solid letters on a canvas. Each letter needs a `foot`: an empty element that stands on the baseline where the
 * letter starts, so that the page decides about place and size. `depth` is in type sizes.
 * `draw` takes the place of the reader's eye. The lamp hangs there too, so shadows fall away from it.
 */
export function createBoard(canvas, cast, { shadow, depth = 0.34 }) {
  const context = canvas.getContext('2d');
  const players = cast.map(({ letter, ...rest }) => ({ glyph: glyphs[letter], pose: standing(), ...rest })); // or a glyph of its own
  let size = null;
  let drawn = '';

  const measure = () => {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    const density = Math.min(2, window.devicePixelRatio);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    for (const player of players) {
      const place = player.foot.getBoundingClientRect();
      Object.assign(player, { x: place.left - left, y: place.bottom - top, size: parseFloat(getComputedStyle(player.foot).fontSize) });
    }
    size = { width, height };
    drawn = '';
  };

  const draw = ({ x, y }) => {
    if (!size) measure();
    const state = [x, y, ...players.flatMap(({ pose }) => POSE.map((key) => pose[key]))].map((value) => value.toFixed(3)).join();
    if (state === drawn) return;
    drawn = state;
    context.clearRect(0, 0, size.width, size.height);

    const [eye, lamp] = [{ x, y, z: EYE }, { x, y, z: LAMP }];
    const solids = players
      .filter(({ pose, y: foot }) => pose.grow > 0.01 && pose.y * size.height + foot < size.height * 2.2)
      .map((player) => {
        const thickness = depth * player.size;
        const solid = solidOf(player, player.pose, thickness, size.height);
        const [{ x: px, y: py, z: pz }] = solid[0][0];
        return { ...player, solid, thickness, distance: Math.hypot(px - x, py - y, EYE - pz) };
      })
      .sort((a, b) => b.distance - a.distance);

    // One path for all shadows, so that they never darken each other. Every piece has to go round the same way.
    context.beginPath();
    for (const { solid, thickness } of solids) {
      const onPage = (point) => seenFrom(eye, shadowOf(lamp, point, thickness));
      for (const rim of solid) {
        const pairs = rim.map((pair) => pair.map(onPage));
        trace(context, pairs.map(([front]) => front));
        pairs.forEach(([a, d], i) => {
          const [b, c] = pairs[(i + 1) % pairs.length];
          const side = [a, b, c, d];
          trace(context, areaOf(side) < 0 ? side.reverse() : side);
        });
      }
    }
    context.fillStyle = shadow;
    context.fill();

    context.lineWidth = 0.8;
    context.lineJoin = 'round';
    for (const { solid, paint: { front, sides } } of solids) {
      for (const { points, light } of sidesOf(solid, eye, lamp)) {
        const tone = sides[Math.min(TONES - 1, Math.round(light * (TONES - 1)))];
        context.beginPath();
        trace(context, points);
        context.fillStyle = tone;
        context.strokeStyle = tone; // closes the hairline between two sides
        context.fill();
        context.stroke();
      }
      const fronts = solid.map((rim) => rim.map(([point]) => seenFrom(eye, point)));
      const facesReader = areaOf(fronts[0]) > 0;
      context.beginPath();
      for (const face of facesReader ? fronts : solid.map((rim) => rim.map(([, point]) => seenFrom(eye, point)))) trace(context, face);
      context.fillStyle = front;
      context.fill();
    }
  };

  return { players, measure, draw };
}
