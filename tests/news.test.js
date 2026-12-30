import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { cardAt, flightOf, noteAt, readingPath } from '../src/scenes/news/lens.js';
import { describeReader, learn, newReader, rank, TOPICS } from '../src/scenes/news/ranking.js';
import { ON_PAGE, STORIES } from '../src/scenes/news/stories.js';

// Written by the original code of NewsLens for the same stories and events.
const cases = JSON.parse(await readFile(new URL('./newslens-ranking.json', import.meta.url), 'utf8'));
const short = (page) => page.map(({ title, score, reason }) => [STORIES.findIndex((story) => story.title === title), score, reason]);

test('every topic has two stories, and the first page shows one of each', () => {
  assert.deepEqual(STORIES.map(({ topic }) => topic).sort(), [...TOPICS, ...TOPICS].sort());
  const page = rank(STORIES, newReader(), false).slice(0, ON_PAGE);
  assert.deepEqual(page.map(({ topic }) => topic).sort(), [...TOPICS].sort());
});

test('the weights change as in NewsLens', () => {
  let weights = newReader();
  for (const { event, weights: expected } of cases) {
    if (event) weights = learn(weights, ...event);
    assert.deepEqual(weights, expected);
  }
});

test('the order, the scores and the reasons are those of NewsLens', () => {
  for (const { weights, sorted, withChance } of cases) {
    assert.deepEqual(short(rank(STORIES, weights, false)), sorted);
    assert.deepEqual(short(rank(STORIES, weights, true)), withChance);
  }
});

test('learning leaves the old weights as they are', () => {
  const before = newReader();
  learn(before, 'science', 'save');
  assert.deepEqual(before, newReader());
});

test('the paper says for whom it was printed', () => {
  assert.equal(describeReader(newReader()), 'someone it does not know yet');
  assert.equal(describeReader({ ...newReader(), science: 2.4, health: 3 }), 'someone who likes health and science');
  assert.equal(describeReader({ ...newReader(), science: 2.4, sports: 0.1 }), 'someone who likes science and skips sports');
});

const cards = [{ x: 0, y: 0, width: 100, height: 80 }, { x: 120, y: 0, width: 100, height: 80 }, { x: 120, y: 100, width: 100, height: 40 }];

test('the lens finds the card below it', () => {
  assert.equal(cardAt(cards, { x: 130, y: 20 }), cards[1]);
  assert.equal(cardAt(cards, { x: 110, y: 20 }), null);
});

test('a note stays on its card', () => {
  assert.deepEqual(noteAt(cards[1], { width: 60, height: 30 }, { x: 125, y: 40 }), { x: 0, y: 25 });
  assert.deepEqual(noteAt(cards[1], { width: 60, height: 30 }, { x: 170, y: 79 }), { x: 20, y: 50 });
  assert.deepEqual(noteAt(cards[1], { width: 160, height: 30 }, { x: 170, y: 40 }), { x: 0, y: 25 });
});

test('without a pointer the lens visits every card in order', () => {
  assert.deepEqual(readingPath(cards, 0), { x: 50, y: 40 });
  assert.deepEqual(readingPath(cards, 1), { x: 170, y: 120 });
  const visited = Array.from({ length: 101 }, (_, i) => cards.indexOf(cardAt(cards, readingPath(cards, i / 100)))).filter((i) => i >= 0);
  assert.deepEqual([...new Set(visited)], [0, 1, 2]);
  assert.deepEqual(visited, [...visited].sort());
});

test('a card flies from its old place to the new one', () => {
  assert.deepEqual(flightOf(cards[0], cards[0]), { x: 0, y: 0, scale: 1 });
  assert.deepEqual(flightOf({ x: 0, y: 0, width: 200, height: 160 }, cards[0]), { x: 50, y: 40, scale: 2 });
});
