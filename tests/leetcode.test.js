import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchLeetCode, summarise } from '../shared/leetcode.js';

const seconds = (day) => String(Date.parse(`${day}T00:00:00Z`) / 1000);
const answer = {
  matchedUser: {
    submitStatsGlobal: { acSubmissionNum: [{ difficulty: 'All', count: 3 }, { difficulty: 'Easy', count: 2 }, { difficulty: 'Medium', count: 1 }, { difficulty: 'Hard', count: 0 }] },
    languageProblemCount: [{ languageName: 'Java', problemsSolved: 1 }, { languageName: 'C++', problemsSolved: 3 }],
    thisYear: { submissionCalendar: JSON.stringify({ [seconds('2027-01-02')]: 4 }) },
    lastYear: { submissionCalendar: JSON.stringify({ [seconds('2026-12-31')]: 2 }) },
  },
  recentAcSubmissionList: [
    { title: 'Two Sum', titleSlug: 'two-sum', timestamp: seconds('2027-01-02') },
    { title: 'Two Sum', titleSlug: 'two-sum', timestamp: seconds('2027-01-02') },
    { title: 'Jump Game', titleSlug: 'jump-game', timestamp: seconds('2026-12-31') },
  ],
};
const now = new Date('2027-01-03T10:00:00Z');

test('joins both years, so the calendar does not empty in January', () => {
  assert.deepEqual(summarise(answer, now).days, { '2026-12-31': 2, '2027-01-02': 4 });
});

test('keeps totals, the main language and each recent problem once', () => {
  const { solved, language, recent, updated } = summarise(answer, now);
  assert.deepEqual(solved, { all: 3, easy: 2, medium: 1, hard: 0 });
  assert.equal(language, 'C++');
  assert.deepEqual(recent.map(({ title }) => title), ['Two Sum', 'Jump Game']);
  assert.equal(updated, '2027-01-03');
});

test('copes with a year that has no calendar', () => {
  const quiet = structuredClone(answer);
  quiet.matchedUser.lastYear = null;
  quiet.recentAcSubmissionList = null;
  const { days, recent } = summarise(quiet, now);
  assert.deepEqual(days, { '2027-01-02': 4 });
  assert.deepEqual(recent, []);
});

test('asks for this year and the last one', async () => {
  let sent;
  await fetchLeetCode({ now, fetcher: async (_, options) => { sent = JSON.parse(options.body); return Response.json({ data: answer }); } });
  assert.equal(sent.variables.thisYear, 2027);
  assert.equal(sent.variables.lastYear, 2026);
});

test('fails clearly when LeetCode is down or does not know the user', async () => {
  await assert.rejects(fetchLeetCode({ fetcher: async () => new Response('', { status: 403 }) }), /status 403/);
  await assert.rejects(fetchLeetCode({ fetcher: async () => Response.json({ data: { matchedUser: null } }) }), /no profile/);
});
