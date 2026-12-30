/**
 * Folds a sheet of paper into a paper plane, the way everybody knows it: both top corners go to the middle, then both
 * slanted edges, and then the middle is pinched so that the wings come out. Every crease runs through the nose, so each
 * facet of the sheet only turns around the nose and nothing has to be moved.
 *
 * Sheet coordinates start at the nose, in the middle of the top edge: x to the right, y down, z towards you. A facet
 * comes back with `corners` in the sheet, the matrix that turns it, and its place in the stack of paper.
 */
const DEGREE = Math.PI / 180;
const WING = 8; // degrees between the middle of the sheet and the crease of a wing, at the nose
const [FLAP, CORNER] = [22.5, 45]; // the same for the slanted edge and for the corner

/** Where the light comes from, and how much of it falls on a sheet that faces you. */
const LIGHT = [-0.35, -0.5, 0.79];
export const FLAT = LIGHT[2];

const multiply = (a, b) => a.map((row) => b[0].map((_, i) => row[0] * b[0][i] + row[1] * b[1][i] + row[2] * b[2][i]));
export const turn = (m, [x, y, z = 0]) => m.map((row) => row[0] * x + row[1] * y + row[2] * z);

/** The matrix that turns something around an axis through the origin. */
export function around([x, y, z], angle) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const k = 1 - c;
  return [
    [c + x * x * k, x * y * k - z * s, x * z * k + y * s],
    [y * x * k + z * s, c + y * y * k, y * z * k - x * s],
    [z * x * k - y * s, z * y * k + x * s, c + z * z * k],
  ];
}

/** The part of the right half of the sheet between two angles from its middle, seen from the nose. */
function sector(from, to, width, height) {
  const edge = (angle) => {
    const t = Math.tan(angle * DEGREE);
    if (angle >= 90) return [width, 0];
    return t * height <= width ? [t * height, height] : [width, width / t];
  };
  const [a, b] = [edge(from), edge(to)];
  const corner = a[1] === height && b[1] < height ? [[width, height]] : [];
  return [[0, 0], a, ...corner, b];
}

/**
 * The facets of a sheet of `width` by `height` for three steps of folding, each from 0 to 1: `corners`, `flaps` and
 * `pinch`. `lift` raises the tips of the wings, in degrees.
 */
export function foldPlane({ width, height, corners, flaps, pinch, lift = 0 }) {
  const half = width / 2;
  const wing = WING * DEGREE;
  const angle = pinch * 90 * DEGREE;
  // While it is pinched, each half slides to the middle, so that the middle of the sheet stays in one piece.
  const slide = wing - Math.atan(Math.tan(wing) * Math.cos(angle));
  const crease = (degrees) => [Math.sin(degrees * DEGREE), Math.cos(degrees * DEGREE), 0];

  const toMiddle = around([0, 0, 1], slide);
  const keelFold = around(crease(WING), -angle);
  const middle = turn(multiply(toMiddle, keelFold), [0, 1, 0]); // where the middle of the sheet points now
  const base = multiply(around(middle, -lift * DEGREE), toMiddle);
  const keel = multiply(base, keelFold);
  const flapFold = around(crease(FLAP), -flaps * Math.PI);
  const cornerFold = around(crease(CORNER), -corners * Math.PI);
  const both = multiply(flapFold, cornerFold);

  // From the middle of the sheet to its top edge, with the crease of the wing in every layer.
  const right = [
    ['keel', 0, WING, null, 0],
    ['wing', WING, FLAP, null, 0],
    ['wing', FLAP, CORNER - WING, flapFold, flaps * 3],
    ['keel', CORNER - WING, CORNER, flapFold, flaps * 3],
    ['keel', CORNER, CORNER + WING, both, corners + flaps],
    ['wing', CORNER + WING, 90 - FLAP, both, corners + flaps],
    ['wing', 90 - FLAP, 90 - WING, cornerFold, corners],
    ['keel', 90 - WING, 90, cornerFold, corners],
  ].map(([part, from, to, fold, layer]) => {
    const carrier = part === 'keel' ? keel : base;
    return { part, side: 1, corners: sector(from, to, half, height), matrix: fold ? multiply(carrier, fold) : carrier, carrier, layer };
  });

  // The left half is its mirror image.
  const flip = (m) => [[m[0][0], -m[0][1], -m[0][2]], [-m[1][0], m[1][1], m[1][2]], [-m[2][0], m[2][1], m[2][2]]];
  return [...right, ...right.map((facet) => ({
    ...facet, side: -1, corners: facet.corners.map(([x, y]) => [-x, y]), matrix: flip(facet.matrix), carrier: flip(facet.carrier),
  }))];
}

/**
 * Looks at facets from a side: turns them all with `view` and says in which order they have to be drawn, what you see
 * of each (its front or its back), and how much light falls on it.
 */
export function lookAt(facets, view) {
  const turned = facets.map((facet) => ({ ...facet, matrix: multiply(view, facet.matrix), carrier: multiply(view, facet.carrier) }));
  const depthOf = ({ part, side }) => {
    const { matrix, corners } = turned.find((facet) => facet.part === part && facet.side === side);
    return corners.reduce((sum, corner) => sum + turn(matrix, corner)[2], 0) / corners.length;
  };
  // The paper that lies flat on a wing or on the keel is one stack. Its layers turn around when you see it from below.
  const stacks = new Map();
  for (const facet of turned) {
    const key = facet.part + facet.side;
    if (!stacks.has(key)) stacks.set(key, { depth: depthOf(facet), up: facet.carrier[2][2] >= 0 ? 1 : -1 });
  }
  const order = [...stacks.keys()].sort((a, b) => stacks.get(a).depth - stacks.get(b).depth);
  return turned.map((facet) => {
    const key = facet.part + facet.side;
    const facing = facet.matrix[2][2]; // 1 when it faces you, -1 when you see its back
    const light = Math.abs(LIGHT.reduce((sum, part, i) => sum + part * facet.matrix[i][2], 0));
    return { ...facet, order: order.indexOf(key) * 10 + 5 + facet.layer * stacks.get(key).up, isFront: facing >= 0, light };
  });
}
