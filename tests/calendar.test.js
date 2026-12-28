import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lastYear, levelOf, monthsOf } from '../src/scenes/practice/calendar.js';

test('covers 53 weeks from a Sunday up to today', () => {
  const calendar = lastYear({ '2026-12-27': 3 }, '2026-12-28');
  assert.equal(calendar.length, 52 * 7 + 2);
  assert.equal(new Date(calendar[0].day).getUTCDay(), 0);
  assert.deepEqual(calendar.at(-1), { day: '2026-12-28', count: 0 });
  assert.deepEqual(calendar.at(-2), { day: '2026-12-27', count: 3 });
});

test('crosses a leap day and new year without losing a day', () => {
  const calendar = lastYear({}, '2028-03-05');
  assert.equal(new Set(calendar.map(({ day }) => day)).size, calendar.length);
  assert.ok(calendar.some(({ day }) => day === '2028-02-29'));
});

test('levels rise with the count', () => {
  assert.deepEqual([0, 1, 2, 3, 5, 6, 9, 10, 24].map(levelOf), [0, 1, 1, 2, 2, 3, 3, 4, 4]);
});

test('months add up to the whole year', () => {
  const calendar = lastYear({ '2026-11-30': 2, '2026-12-01': 5, '2026-12-27': 3 }, '2026-12-28');
  const months = monthsOf(calendar);
  assert.deepEqual(months.at(-1), { key: '2026-12', week: 48, activeDays: 2, submissions: 8 });
  assert.equal(months.reduce((sum, { submissions }) => sum + submissions, 0), 10);
});
