import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sharedPlan, topics } from '../src/scenes/plan/plan.js';

test('the shared file has every topic and nothing about progress', () => {
  const plan = sharedPlan();
  const items = plan.sections.flatMap((section) => section.items);
  assert.deepEqual(items.map(({ text }) => text), topics.map(({ text }) => text));
  assert.doesNotMatch(JSON.stringify(plan), /done|check|progress/i);
});

test('every topic leads to its problem', () => {
  for (const { links } of sharedPlan().sections.flatMap(({ items }) => items)) {
    assert.match(links[0].u, /^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/$/);
  }
});
