const USERNAME = 'adithyankr';

// Without a year LeetCode only sends the current one, which would empty the calendar every January.
const QUERY = `query profile($username: String!, $thisYear: Int!, $lastYear: Int!) {
  matchedUser(username: $username) {
    submitStatsGlobal { acSubmissionNum { difficulty count } }
    languageProblemCount { languageName problemsSolved }
    thisYear: userCalendar(year: $thisYear) { submissionCalendar }
    lastYear: userCalendar(year: $lastYear) { submissionCalendar }
  }
  recentAcSubmissionList(username: $username, limit: 20) { title titleSlug timestamp }
}`;

const dayOf = (seconds) => new Date(Number(seconds) * 1000).toISOString().slice(0, 10);

/** Turns LeetCode's answer into the few numbers the site shows. */
export function summarise({ matchedUser, recentAcSubmissionList }, now = new Date()) {
  const solved = Object.fromEntries(
    matchedUser.submitStatsGlobal.acSubmissionNum.map(({ difficulty, count }) => [difficulty.toLowerCase(), count]),
  );
  const [language] = matchedUser.languageProblemCount.toSorted((a, b) => b.problemsSolved - a.problemsSolved);
  const calendars = [matchedUser.lastYear, matchedUser.thisYear].map((year) => JSON.parse(year?.submissionCalendar || '{}'));
  const days = Object.entries(Object.assign({}, ...calendars)).map(([seconds, count]) => [dayOf(seconds), count]);

  // The same problem can be accepted several times in a row.
  const recent = new Map();
  for (const { title, titleSlug, timestamp } of recentAcSubmissionList ?? []) {
    if (!recent.has(titleSlug)) recent.set(titleSlug, { title, slug: titleSlug, day: dayOf(timestamp) });
  }

  return {
    updated: now.toISOString().slice(0, 10),
    solved,
    language: language?.languageName ?? null,
    days: Object.fromEntries(days.toSorted(([a], [b]) => a.localeCompare(b))),
    recent: [...recent.values()].slice(0, 5),
  };
}

export async function fetchLeetCode({ fetcher = fetch, now = new Date() } = {}) {
  const thisYear = now.getUTCFullYear();
  const response = await fetcher('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com/' },
    body: JSON.stringify({ query: QUERY, variables: { username: USERNAME, thisYear, lastYear: thisYear - 1 } }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`LeetCode answered with status ${response.status}`);
  const { data } = await response.json();
  if (!data?.matchedUser) throw new Error('LeetCode sent no profile');
  return summarise(data, now);
}
