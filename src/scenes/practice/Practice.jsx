import { Fragment, useMemo, useRef, useState } from 'react';
import { profile } from '../../content.js';
import Scene from '../../story/Scene.jsx';
import { HIDDEN, ramp } from '../../story/track.js';
import { isStory } from '../../story/useStory.js';
import { lastYear, levelOf, monthsOf } from './calendar.js';
import './practice.css';

const HOPS = [0.78, 2.15]; // scene time in which the dot crosses the year
/** Grows from 0 to 1 and a little past it on the way. */
const pop = (t) => 1 + 3 * (t - 1) ** 3 + 2 * (t - 1) ** 2;
const FIRST_HALF = 27; // weeks in the upper half on a phone
const long = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const short = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
const dateOf = (day) => long.format(new Date(day));
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const leetCodeUrl = profile.links.find(({ label }) => label === 'LeetCode').href;

/** The calendar in two halves, so that a phone can put one under the other. */
function halvesOf(calendar, months) {
  const middle = FIRST_HALF * 7;
  return [calendar.slice(0, middle), calendar.slice(middle)].map((days, half) => {
    const firstWeek = half * FIRST_HALF;
    const weeks = Math.ceil(days.length / 7);
    const own = months.filter(({ week }) => week >= firstWeek && week < firstWeek + weeks);
    return { days, weeks, months: own.map((month) => ({ ...month, column: month.week - firstWeek })) };
  });
}

export default function Practice({ leetCode }) {
  const { solved, days, recent, language, updated } = leetCode;
  const calendar = useMemo(() => lastYear(days, updated), [days, updated]);
  // The first days of the calendar can belong to a month that has almost passed. Its name would not fit.
  const months = useMemo(() => monthsOf(calendar).filter(({ week }, i, all) => (all[i + 1]?.week ?? 99) - week > 2), [calendar]);
  const halves = useMemo(() => halvesOf(calendar, months), [calendar, months]);
  const activeDays = calendar.filter(({ count }) => count > 0).length;
  const lastDay = calendar.findLast(({ count }) => count > 0)?.day;

  const [pointed, setPointed] = useState(null);
  const counter = useRef(null);
  const grid = useRef(null);
  const blocks = useRef([]);
  const raised = useRef([]);

  const hopTime = (index) => HOPS[0] + ((HOPS[1] - HOPS[0]) * index) / (months.length - 1);

  const play = (timeline) => {
    timeline.from('.practice-more', { ...HIDDEN, y: 30, duration: 0.25 }, 2.2);
    // The days of a month pop up when the dot lands on its name.
    const all = [...grid.current.querySelectorAll('[data-day]')];
    blocks.current = monthsOf(calendar).flatMap(({ key }) => {
      const at = hopTime(Math.max(0, months.findIndex((month) => month.key === key)));
      const own = all.filter(({ dataset }) => dataset.day.startsWith(key));
      return own.map(({ style }, i) => ({ style, start: at + (0.09 * i) / own.length }));
    });
  };

  // Counts the days of the months that the dot has passed.
  const activeUntil = months.map((_, i) => calendar.filter(({ day, count }) => count > 0 && (!months[i + 1] || day < months[i + 1].key)).length);
  const onTime = (time) => {
    const passed = months.findLastIndex((_, i) => time >= hopTime(i));
    const text = `${activeUntil[passed] ?? 0} days of practice in a year`;
    if (counter.current.textContent !== text) counter.current.textContent = text;

    // There are more than 360 blocks. GSAP would read each one before changing it, which is too slow for that many.
    for (const block of blocks.current) {
      const size = pop(ramp(time, block.start, block.start + 0.14));
      if (size !== block.size) block.style.setProperty('--pop', size);
      block.size = size;
    }
  };

  /** The days around the pointer grow, the nearest one the most. */
  const lift = (event) => {
    if (!isStory() || event.pointerType !== 'mouse') return;
    const { clientX, clientY } = event;
    const size = grid.current.querySelector('[data-day]').offsetWidth;
    const near = [...grid.current.querySelectorAll('[data-day]')].flatMap((cell) => {
      const { left, top, width, height } = cell.getBoundingClientRect();
      const distance = Math.hypot(clientX - left - width / 2, clientY - top - height / 2) / size;
      return distance < 3.4 ? [[cell, 1 + 0.75 * (1 - distance / 3.4) ** 2]] : [];
    });
    settle();
    for (const [cell, scale] of near) {
      cell.style.setProperty('--lift', scale);
      cell.style.zIndex = Math.round(scale * 20);
    }
    raised.current = near.map(([cell]) => cell);
  };
  const settle = () => {
    for (const { style } of raised.current) {
      style.removeProperty('--lift');
      style.zIndex = '';
    }
    raised.current = [];
  };
  const point = ({ target }) => {
    const cell = target.closest('[data-day]');
    if (cell) setPointed(cell.dataset.day);
  };

  const shown = pointed ? calendar.find(({ day }) => day === pointed) : null;

  return (
    <Scene id="practice" className="practice" length={4} rest={2.7} tone="light" play={play} onTime={onTime} aria-labelledby="practice-title">
      <div className="view practice-view">
        <div className="practice-words">
          <h2 id="practice-title" className="title">
            <span className="sr-only">{activeDays} days of practice in a year</span>
            <span ref={counter} aria-hidden="true">{`${activeDays} days of practice in a year`}</span>
          </h2>
          <div className="practice-more">
            <p>
              I train on LeetCode, mostly in {language}. So far I’ve solved {solved.all} problems: {solved.easy} easy, {solved.medium} medium and {solved.hard} hard.
            </p>
            {recent.length > 0 && (
              <p>
                Latest:{' '}
                {recent.slice(0, 3).map(({ title, slug }, i) => (
                  <Fragment key={slug}>
                    {i > 0 && ', '}
                    <a href={`https://leetcode.com/problems/${slug}/`}>{title}</a>
                  </Fragment>
                ))}
              </p>
            )}
            <a className="action" href={leetCodeUrl}>See my LeetCode profile</a>
          </div>
        </div>

        <figure ref={grid} className="year" onPointerMove={lift} onPointerOver={point} onPointerLeave={() => { settle(); setPointed(null); }}>
          <div className="halves" aria-hidden="true">
            {halves.map(({ days: cells, weeks, months: names }, half) => (
              <div key={cells[0].day} className="half-year" style={{ '--weeks': weeks, '--earlier': half * FIRST_HALF }}>
                {names.map(({ key, column }) => {
                  const at = hopTime(months.findIndex((month) => month.key === key)).toFixed(3);
                  return (
                    <span key={key} className={column > weeks - 3 ? 'month last' : 'month'} style={{ '--week': column + 1 }}>
                      <i className="stone" data-dot={at} data-arc="0.09" />
                      {short.format(new Date(`${key}-01`))}
                    </span>
                  );
                })}
                {cells.map(({ day, count }, i) => (
                  <span key={day} className={`day level-${levelOf(count)}`} data-day={day} style={{ '--week': Math.floor(i / 7) + 1, gridRow: (i % 7) + 2 }}>
                    {half === 1 && day === lastDay && <i className="last-day" data-dot="2.29 end" data-arc="0.12" />}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <figcaption>
            <span>{shown ? `${dateOf(shown.day)}: ${shown.count ? plural(shown.count, 'submission') : 'a day off'}` : `Each block is a day. Updated ${dateOf(updated)}.`}</span>
            <span className="scale" aria-hidden="true">
              Fewer {[0, 1, 2, 3, 4].map((level) => <i key={level} className={`day level-${level}`} />)} More
            </span>
          </figcaption>
          <table className="sr-only">
            <caption>LeetCode practice by month</caption>
            <thead><tr><th>Month</th><th>Active days</th><th>Submissions</th></tr></thead>
            <tbody>
              {monthsOf(calendar).map(({ key, activeDays: active, submissions }) => (
                <tr key={key}><th>{key}</th><td>{active}</td><td>{submissions}</td></tr>
              ))}
            </tbody>
          </table>
        </figure>

        <p className="narration">Now it’s one day of practice.</p>
      </div>
    </Scene>
  );
}
