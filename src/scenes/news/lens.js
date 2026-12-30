import { clamp, lerp, ramp, smooth } from '../../story/track.js';

/** Which of the cards a point is on, or null when it is between two of them. */
export const cardAt = (cards, { x, y }) => cards.find((card) => x >= card.x && x <= card.x + card.width && y >= card.y && y <= card.y + card.height) ?? null;

/** The place of a note on its card. It stays as close to the middle of the lens as the edges of the card allow. */
export const noteAt = (card, note, lens) => ({
  x: clamp(lens.x - card.x - note.width / 2, 0, Math.max(0, card.width - note.width)),
  y: clamp(lens.y - card.y - note.height / 2, 0, Math.max(0, card.height - note.height)),
});

const REST = 0.45; // the part of each step in which the lens stays where it is

/** The way of the lens from card to card for `t` from 0 to 1, when nobody moves it. It rests on each of them. */
export function readingPath(cards, t) {
  const at = clamp(t) * (cards.length - 1 + REST);
  const from = Math.min(Math.floor(at), cards.length - 1);
  const [a, b] = [cards[from], cards[Math.min(from + 1, cards.length - 1)]].map(({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 }));
  const k = smooth(ramp(at - from, REST, 1));
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) };
}

/** From where a card comes when the page is set again, compared with its new place. Its own size is 1. */
export function flightOf(before, after) {
  const scale = before.width / after.width;
  return {
    x: before.x + before.width / 2 - after.x - after.width / 2,
    y: before.y + before.height / 2 - after.y - after.height / 2,
    scale,
  };
}
