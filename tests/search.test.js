import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createSearch } from '../src/scenes/search/search.js';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const lines = read('../src/scenes/search/lines.json');
const search = createSearch(lines);

test('agrees with the Python project on all of its test questions', () => {
  const { answers } = read('./knowledgehub-keyword.json');
  assert.equal(answers.length, 40);
  for (const [question, line] of answers) assert.equal(search(question).line, line, question);
});

test('reports the words that led to the line', () => {
  const { line, words } = search('What does E4 mean?');
  assert.match(lines[line], /^Error E4/);
  assert.ok(words.includes('e4'));
});

test('finds nothing when no word matches', () => {
  assert.equal(search('zebra xylophone'), null);
  assert.equal(search('   '), null);
});
