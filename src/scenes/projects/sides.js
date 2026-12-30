export const [SAND, RED, INK, PAPER, WOOD, LIGHT, EARTH] = ['#d7c1b3', '#bf2a2b', '#171615', '#fff6f2', '#a98e7e', '#eaddd5', '#6f5b4f'];

const BALL = { width: 1, height: 1, round: 0.5 };

/**
 * The sides of the drum. `scene` is where to see a project in action, and `back` the paper that its picture is cut from.
 * `bullet` is the shape that the dot has there, compared with an ordinary bullet point. The corners and the rim of a
 * ring are parts of its width.
 */
export const sides = {
  seats: { scene: 'seats', back: INK, bullet: { width: 1.05, height: 1.05, round: 0.27 } },
  search: { scene: 'search', back: LIGHT, bullet: { width: 0.28, height: 1.35, round: 0 } },
  payment: { scene: 'payment', back: INK, bullet: { width: 1.2, height: 1.2, round: 0.5 } },
  balance: { scene: 'balance', back: SAND, bullet: BALL },
  arcade: { scene: 'arcade', back: INK, bullet: { ...BALL, width: 0.8, height: 0.8 } },
  news: { scene: 'news', back: PAPER, bullet: { width: 1.3, height: 1.3, round: 0.5, ring: 0.17 } },
  grind: { scene: 'plan', back: WOOD, bullet: { width: 0.95, height: 0.95, round: 0 } },
};
