import { PLACES, placeAt, track } from './course.js';
import { FLAT } from './moments.js';
import { BELL, COLUMN, DISH, SCALES, SIGN, WORDS } from './plan.js';

const road = `M${track.filter((_, i) => i % 3 === 0 || i === track.length - 1).map(({ x, z }) => `${x.toFixed(2)} ${z.toFixed(2)}`).join('L')}`;
const [middle, , down] = FLAT.look;
const gate = placeAt(PLACES.gate);
const signs = [
  ...Object.values(WORDS),
  { text: 'Pending', x: SIGN.x, z: SIGN.z + 0.23, height: 0.46 },
  { text: 'You', x: SCALES.x - SCALES.arm, z: SCALES.z + 1, height: 0.27 },
  { text: 'Shop', x: SCALES.x + SCALES.arm, z: SCALES.z + 1, height: 0.27 },
];

/**
 * The track from above. It looks like the first picture of the model, which takes its place once it has loaded. Where
 * there is no story or no WebGL, this is the picture.
 */
export default function CourseMap({ ref }) {
  return (
    <svg ref={ref} className="course-map" viewBox={`${middle - FLAT.span / 2} ${down - FLAT.span / 2} ${FLAT.span} ${FLAT.span}`} aria-hidden="true">
      <circle className="map-wood" cx={COLUMN.x} cy={COLUMN.z} r={1.42} />
      <path className="map-road" d={road} />
      <rect className="map-paper" x={gate.x - 0.15} y={gate.z - 0.95} width={0.3} height={1.9} />
      <rect className="map-paper" x={SIGN.x - SIGN.width / 2} y={SIGN.z - SIGN.height / 2} width={SIGN.width} height={SIGN.height} />
      {[-1, 1].map((side) => (
        <circle key={side} className="map-paper" cx={SCALES.x + side * SCALES.arm} cy={SCALES.z} r={SCALES.pan} />
      ))}
      <rect x={SCALES.x - SCALES.arm - 0.1} y={SCALES.z - 0.08} width={SCALES.arm * 2 + 0.2} height={0.16} />
      <circle className="map-paper" cx={BELL.x} cy={BELL.z} r={0.72} />
      <circle cx={BELL.x} cy={BELL.z} r={BELL.radius} />
      <circle className="map-dish" cx={DISH.x} cy={DISH.z} r={DISH.radius} />
      {signs.map(({ text, x, z, height }) => (
        <text key={text} x={x} y={z} fontSize={height / 0.7}>{text}</text>
      ))}
    </svg>
  );
}
