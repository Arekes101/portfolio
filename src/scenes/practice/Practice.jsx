import gsap from 'gsap';
import { Fragment, useMemo, useRef, useState } from 'react';
import { profile } from '../../content.js';
import Scene from '../../story/Scene.jsx';
import { catchUp, clamp, HIDDEN, lerp, ramp, smooth } from '../../story/track.js';
import { isStory, usePortrait, useStory } from '../../story/useStory.js';
import { mixShots } from '../../world/camera.js';
import { shadowDetail, useModel } from '../../world/useModel.js';
import { crossing, turnTo, wedge } from '../plan/flight.js';
import { lastYear, levelOf, monthsOf } from './calendar.js';
import { angleOf, cityAt, hopAt, ringOf } from './city.js';
import './practice.css';

const LENGTH = 6;
const END = LENGTH - 1;
const OPENED = [1.02, 1.88]; // the paper plane uncovers the scene, see flight.js
const HOPS = [1.62, 2.5]; // scene time in which the dot crosses the year
const LANDED = 2.62; // the dot is on the last day of practice
const SWAP = 2.78; // the calendar becomes a model of itself
const RISE = [2.8, 3.75];
const REST = 3.9;
const NEAR = -5; // scene time when the model is fetched
const LEVELS = ['#eaddd5', '#dfb0a8', '#cd746f', '#a92425', '#611214'];
const FIRST_HALF = 27; // weeks in the upper half on a phone

/** Grows from 0 to 1 and a little past it on the way. */
const pop = (t) => 1 + 3 * (t - 1) ** 3 + 2 * (t - 1) ** 2;
const long = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const short = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
const dateOf = (day) => long.format(new Date(day));
const nameOf = ({ key }) => short.format(new Date(`${key}-01`));
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const leetCodeUrl = profile.links.find(({ label }) => label === 'LeetCode').href;
const mixRooms = (a, b, t) => Object.fromEntries(['left', 'top', 'width', 'height'].map((key) => [key, lerp(a[key], b[key], t)]));
const boxOf = ({ offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height }) => ({ left, top, width, height });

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
  const weeks = Math.ceil(calendar.length / 7);
  const activeDays = calendar.filter(({ count }) => count > 0).length;
  const latest = Math.max(0, calendar.findLastIndex(({ count }) => count > 0));
  const busiest = calendar.reduce((best, { count }, i) => (count > calendar[best].count ? i : best), 0);

  const story = useStory();
  const portrait = usePortrait();
  const [pointed, setPointed] = useState(null); // the day that you point at, and the one with the ball if you chose it
  const [chosen, setChosen] = useState(null);
  const [isCity, setCity] = useState(false);
  const view = useRef(null);
  const canvas = useRef(null);
  const anchor = useRef(null);
  const counter = useRef(null);
  const grid = useRef(null);
  const blocks = useRef([]);
  const raised = useRef([]);
  const live = useRef(null);

  const getLive = () => {
    live.current ??= {
      cells: null,
      size: '',
      ball: { from: latest, to: latest, t: 1 },
      turn: { angle: 0, speed: 0, goal: null, held: null, moved: 0 },
      pointer: null, // where the pointer is on the canvas
      pointed: null,
      time: 0,
      drawn: '',
    };
    return live.current;
  };

  const { model, wake, isReady } = useModel(story, async () => {
    const { createCity } = await import('./cityModel.js');
    getLive().drawn = '';
    return createCity(canvas.current, {
      colors: calendar.map(({ count }) => LEVELS[levelOf(count)]),
      months: months.map((month) => ({ name: nameOf(month), week: month.week })),
      weeks,
      detail: shadowDetail(),
    });
  });

  const hopTime = (index) => HOPS[0] + ((HOPS[1] - HOPS[0]) * index) / (months.length - 1);

  const play = (timeline) => {
    timeline.from('.practice-more', { ...HIDDEN, y: 30, duration: 0.25 }, RISE[1] - 0.2);
    // The days of a month pop up when the dot lands on its name.
    const all = [...grid.current.querySelectorAll('[data-day]')];
    blocks.current = monthsOf(calendar).flatMap(({ key }) => {
      const at = hopTime(Math.max(0, months.findIndex((month) => month.key === key)));
      const own = all.filter(({ dataset }) => dataset.day.startsWith(key));
      return own.map(({ style }, i) => ({ style, start: at + (0.07 * i) / own.length }));
    });
  };

  // Counts the days of the months that the dot has passed.
  const activeUntil = months.map((_, i) => calendar.filter(({ day, count }) => count > 0 && (!months[i + 1] || day < months[i + 1].key)).length);
  const onTime = (time) => {
    const now = getLive();
    now.time = time;
    if (time > NEAR) wake.current();

    // The scene shows in the wake of the paper plane.
    const stage = view.current.parentElement;
    const { offsetWidth: width, offsetHeight: height } = stage;
    const points = wedge(crossing(ramp(time, ...OPENED), width, height).tip, width, height);
    stage.style.clipPath = time >= OPENED[1] ? '' : `polygon(${points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;

    const passed = months.findLastIndex((_, i) => time >= hopTime(i));
    const text = `${activeUntil[passed] ?? 0} days of practice in a year`;
    if (counter.current.textContent !== text) counter.current.textContent = text;

    // There are more than 360 blocks. GSAP would read each one before changing it, which is too slow for that many.
    for (const block of blocks.current) {
      const size = pop(ramp(time, block.start, block.start + 0.11));
      if (size !== block.size) block.style.setProperty('--pop', size);
      block.size = size;
    }

    const isUp = Boolean(model.current) && time > SWAP;
    view.current.classList.toggle('risen', isUp);
    setCity(isUp && time > RISE[1] - 0.1);
    if (time > RISE[0]) return;
    // Whoever comes back finds the ball on the latest day again.
    Object.assign(now, { ball: { from: latest, to: latest, t: 1 }, turn: { angle: 0, speed: 0, goal: null, held: null, moved: 0 }, pointed: null });
    setChosen(null);
  };

  /** Where the days are in the flat calendar, in weeks from its middle. */
  const measure = (now, room) => {
    const cells = [...grid.current.querySelectorAll('[data-day]')].map(boxOf);
    const unit = cells[7].left - cells[0].left;
    now.unit = unit;
    now.cells = calendar.map(({ count }, i) => {
      const { left, top, width, height } = cells[i];
      const flat = { x: (left + width / 2 - room.left - room.width / 2) / unit, z: (top + height / 2 - room.top - room.height / 2) / unit, width: width / unit, depth: height / unit };
      return { week: Math.floor(i / 7), row: i % 7, count, flat };
    });
  };

  const onFrame = (time, seconds) => {
    const now = getLive();
    if (!model.current || time < SWAP) return;
    const { turn, ball } = now;
    const page = boxOf(grid.current.querySelector('.halves'));
    const size = JSON.stringify(page);
    if (size !== now.size) measure(now, page);
    now.size = size;

    // The ring turns when you drag it, and to a day that you have pressed.
    if (turn.goal !== null) turn.angle += turnTo(turn.angle, turn.goal) * catchUp(seconds, 0.28);
    else if (!turn.held) turn.angle += turn.speed * seconds;
    if (!turn.held) turn.speed *= 1 - catchUp(seconds, 0.4);
    const rise = ramp(time, ...RISE);
    const around = (-angleOf(now.cells[latest].week, weeks) + turn.angle + ramp(time, RISE[1], END) * 0.5) * smooth(ramp(rise, 0.15, 1));
    const towers = cityAt(now.cells, weeks, rise, around);

    ball.t = Math.min(1, ball.t + seconds / 0.7);
    const top = (i) => ({ x: towers[i].x, y: towers[i].height + 0.66, z: towers[i].z });
    const place = hopAt(top(ball.from), top(ball.to), ball.t);

    const k = smooth(rise);
    const day = smooth(ramp(time, RISE[0], RISE[0] + 0.5));
    const flat = { look: [0, 0, 0], azimuth: 0, elevation: 90, span: Math.min(page.width, page.height) / now.unit };
    const free = boxOf(view.current.querySelector('.city-room'));
    const wide = (34 * free.height) / free.width; // the ring is wider than it looks tall
    const city = { look: [0, 1.4, -ringOf(weeks)], azimuth: -16, elevation: portrait ? 36 : 33, span: portrait ? 34 : Math.max(28, wide) };
    // At the end you go down to the street, where the city is a skyline like the one that comes up in front of it.
    const shot = mixShots(mixShots(flat, city, k), { ...city, azimuth: 12, elevation: 5, span: city.span + 3 }, smooth(ramp(time, END - 0.1, LENGTH - 0.2)));
    const room = mixRooms(page, free, k);

    if (now.pointer && rise === 1 && !turn.held) {
      const found = model.current.dayAt(now.pointer.x, now.pointer.y);
      if (found !== now.pointed) setPointed(found === null ? null : calendar[found].day);
      now.pointed = found;
    } else if (!now.pointer && now.pointed !== null) {
      now.pointed = null;
      setPointed(null);
    }

    const state = JSON.stringify([shot, room, time, around, ball, now.pointed, canvas.current.clientWidth], (_, value) => (typeof value === 'number' ? Math.round(value * 2000) : value));
    if (state !== now.drawn) {
      now.drawn = state;
      model.current.draw({
        shot, room, seconds, blocks: towers, rise, turn: around, day, pointed: now.pointed,
        ball: time > LANDED + 0.3 && time <= END ? place : null,
        plain: Math.max(1 - day, ramp(time, END - 0.12, END)),
      });
    }
    const spot = model.current.world.spot(place, 0.66);
    if (anchor.current) gsap.set(anchor.current, { x: spot.x - spot.size / 2, y: spot.y - spot.size / 2, width: spot.size, height: spot.size });
  };

  /** The ball jumps to a day, and the ring brings that day to the front. */
  const choose = (index) => {
    const now = getLive();
    now.ball = { from: now.ball.to, to: index, t: 0 };
    Object.assign(now.turn, { goal: angleOf(now.cells[latest].week, weeks) - angleOf(now.cells[index].week, weeks) - ramp(now.time, RISE[1], END) * 0.5, speed: 0 });
    setChosen(calendar[index].day);
  };

  /** The days around the pointer grow, the nearest one the most. */
  const lift = (event) => {
    if (!isStory() || event.pointerType !== 'mouse' || getLive().time > SWAP) return;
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

  const onPointerDown = (event) => {
    const { turn } = getLive();
    event.currentTarget.setPointerCapture(event.pointerId);
    Object.assign(turn, { held: { x: event.clientX, time: event.timeStamp }, speed: 0, goal: null, moved: 0 });
  };
  const onPointerMove = ({ clientX, clientY, pointerType, timeStamp }) => {
    const now = getLive();
    const { left, top, width, height } = canvas.current.getBoundingClientRect();
    now.pointer = pointerType === 'mouse' ? { x: (clientX - left) / width, y: (clientY - top) / height } : null;
    const { turn } = now;
    if (!turn.held) return;
    const by = (clientX - turn.held.x) * 0.0052;
    turn.angle += by;
    turn.moved += Math.abs(clientX - turn.held.x);
    turn.speed = clamp((by / Math.max(8, timeStamp - turn.held.time)) * 1000, -5, 5);
    turn.held = { x: clientX, time: timeStamp };
  };
  const letGo = ({ clientX, clientY }) => {
    const { turn } = getLive();
    if (!turn.held) return;
    turn.held = null;
    if (turn.moved > 6) return;
    const { left, top, width, height } = canvas.current.getBoundingClientRect();
    const found = model.current?.dayAt((clientX - left) / width, (clientY - top) / height) ?? null;
    if (found !== null) choose(found);
  };
  const leave = () => {
    getLive().pointer = null;
  };

  const shown = calendar.find(({ day }) => day === (pointed ?? chosen));
  let caption = isCity ? 'Drag to turn the year. Press a tower to send the ball there.' : `Each block is a day. Updated ${dateOf(updated)}.`;
  if (shown) caption = `${dateOf(shown.day)}: ${shown.count ? plural(shown.count, 'submission') : 'a day off'}`;
  const isBusiest = chosen === calendar[busiest].day;

  return (
    <Scene id="practice" className={isReady ? 'practice ready' : 'practice'} wipes length={LENGTH} rest={REST} turn={1.75} tone="light" play={play} onTime={onTime} onFrame={onFrame} aria-labelledby="practice-title">
      <div ref={view} className="view practice-view">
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
            <div className="practice-buttons">
              <a className="action" href={leetCodeUrl}>See my LeetCode profile</a>
              {isReady && (
                <button type="button" className="action quiet" onClick={() => choose(isBusiest ? latest : busiest)}>
                  {isBusiest ? 'Show my latest day' : 'Show my busiest day'}
                </button>
              )}
            </div>
          </div>
        </div>

        <figure ref={grid} className="year" onPointerMove={lift} onPointerOver={point} onPointerLeave={() => { settle(); if (!isCity) setPointed(null); }}>
          <div className="halves" aria-hidden="true">
            {halves.map(({ days: cells, weeks: own, months: names }, half) => (
              <div key={cells[0].day} className="half-year" style={{ '--weeks': own, '--earlier': half * FIRST_HALF }}>
                {names.map((month) => {
                  const at = hopTime(months.findIndex(({ key }) => month.key === key)).toFixed(3);
                  return (
                    <span key={month.key} className={month.column > own - 3 ? 'month last' : 'month'} style={{ '--week': month.column + 1 }}>
                      <i className="stone" data-dot={at} data-arc="0.09" />
                      {nameOf(month)}
                    </span>
                  );
                })}
                {cells.map(({ day, count }, i) => (
                  <span key={day} className={`day level-${levelOf(count)}`} data-day={day} style={{ '--week': Math.floor(i / 7) + 1, gridRow: (i % 7) + 2 }}>
                    {day === calendar[latest].day && <i className="last-day" data-dot={isReady ? `${LANDED} ${SWAP}` : `${LANDED} end`} data-arc="0.12" />}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <figcaption>
            <span aria-live="polite">{caption}</span>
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
        <span className="city-room" />
      </div>
      <canvas ref={canvas} className="city" aria-hidden="true" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={letGo} onPointerCancel={letGo} onPointerLeave={leave} />
      {isReady && <i ref={anchor} className="city-ball" data-dot={`${LANDED + 0.3} end`} data-arc="0" data-ghost="" />}
    </Scene>
  );
}
