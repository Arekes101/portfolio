import { ramp, smooth } from '../../story/track.js';

/** The submissions of the year, with `weeks` weeks in each number. */
export function totalsOf(calendar, weeks) {
  const totals = [];
  calendar.forEach(({ count }, i) => {
    const place = Math.floor(i / (weeks * 7));
    totals[place] = (totals[place] ?? 0) + count;
  });
  return totals;
}

/**
 * The outline of a page that comes up as a skyline, with one building for each total. At `t` 0 the highest one touches
 * the top of the page. Then all of them grow, some sooner than others, until the page is whole at 1. `room` is how much
 * of the page the skyline takes. `lift` raises all roofs, for a page that lies behind another one and should be seen.
 */
export function skyline(totals, t, { width, height, room, lift = 0 }) {
  const most = Math.max(1, ...totals);
  const wide = width / totals.length;
  const roofs = totals.map((total, i) => {
    const start = ((i * 7) % 10) * 0.02 + 0.2;
    const sky = room * (0.96 - 0.96 * (total / most)) * (1 - lift);
    return sky * (1 - smooth(ramp(t, start, start + 0.6)));
  });
  return [[0, height], ...roofs.flatMap((y, i) => [[i * wide, y], [(i + 1) * wide, y]]), [width, height]];
}
