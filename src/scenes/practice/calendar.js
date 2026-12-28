const DAY = 86_400_000;
const iso = (time) => new Date(time).toISOString().slice(0, 10);

/** One entry per day for the last 52 weeks and the current one, starting on a Sunday. */
export function lastYear(days, today) {
  const end = Date.parse(today);
  const start = end - (52 * 7 + new Date(end).getUTCDay()) * DAY;
  return Array.from({ length: (end - start) / DAY + 1 }, (_, i) => {
    const day = iso(start + i * DAY);
    return { day, count: days[day] ?? 0 };
  });
}

/** Five steps of colour, from no work to a very busy day. */
export const levelOf = (count) => [0, 1, 3, 6, 10].findLastIndex((least) => count >= least);

/** Every month in the calendar with its first week and its totals. */
export function monthsOf(calendar) {
  const months = new Map();
  calendar.forEach(({ day, count }, i) => {
    const key = day.slice(0, 7);
    const month = months.get(key) ?? { key, week: Math.floor(i / 7), activeDays: 0, submissions: 0 };
    month.activeDays += count > 0 ? 1 : 0;
    month.submissions += count;
    months.set(key, month);
  });
  return [...months.values()];
}
