import gsap from 'gsap';
import { useLayoutEffect, useRef, useState } from 'react';
import ProjectText from '../../components/ProjectText.jsx';
import { projects } from '../../content.js';
import { pictureOf } from '../../solid/copies.js';
import { around, FLAT, foldPlane, lookAt, turn } from '../../solid/plane.js';
import Scene from '../../story/Scene.jsx';
import { HIDDEN, lerp, ramp, smooth } from '../../story/track.js';
import { isStory } from '../../story/useStory.js';
import { crossing, fly, headingOf, lean, wander } from './flight.js';
import { PLAN, sharedPlan, topics } from './plan.js';
import './plan.css';

const LENGTH = 6.1;
const END = LENGTH - 1; // the plane starts to open the next scene
const TICKED = [2, 2.3, 2.6]; // scene times when the dot finishes a topic
const FOLD = [3.25, 3.6, 3.95, 4.4]; // the corners, the slanted edges and the wings start, and all is folded
const FACETS = Array.from({ length: 16 }, (_, i) => i);
const VIEW = 0.86; // radians between the way you look and the ground that the plane flies over
const FILE = 'data-structures.json';

/** A matrix and a shift after it, as a CSS transform. */
const css = (m, [x, y, z]) => `matrix3d(${[0, 1, 2].map((i) => `${m[0][i]},${m[1][i]},${m[2][i]},0`).join(',')},${x},${y},${z},1)`;
const times = (a, b) => a.map((row) => [0, 1, 2].map((i) => row[0] * b[0][i] + row[1] * b[1][i] + row[2] * b[2][i]));
/** Makes a facet a little larger than it is, so that no light falls between two of them. */
const outline = (corners, half) => {
  const [x, y] = [0, 1].map((i) => corners.reduce((sum, corner) => sum + corner[i], 0) / corners.length);
  return corners.map((corner) => {
    const [dx, dy] = [corner[0] - x, corner[1] - y];
    const k = 1 + 0.6 / Math.hypot(dx, dy);
    return `${(x + dx * k + half).toFixed(1)}px ${(y + dy * k).toFixed(1)}px`;
  }).join(', ');
};

export default function Plan() {
  const [done, setDone] = useState(() => (isStory() ? [] : ['1', '238'])); // numbers of topics, the last one finished last
  const [isSaved, setSaved] = useState(false);
  const stage = useRef(null);
  const sheet = useRef(null);
  const facets = useRef(null);
  const marker = useRef(null);
  const live = useRef({ isTouched: false, time: 0, clock: 0, plane: null, pose: { heading: 0, bank: 0 }, last: null, pointer: null, count: -1 });

  const partOf = (selector) => stage.current.querySelector(selector);

  /** The dot finishes the first topics while you scroll. After the first press the plan is yours. */
  const onTime = (time) => {
    const now = live.current;
    now.time = time;
    if (time < 1) now.isTouched = false;
    const count = TICKED.filter((at) => time >= at).length;
    if (now.isTouched || count === now.count) return;
    now.count = count;
    setDone(topics.slice(0, count).map(({ num }) => num));
  };

  // The dot is always on the topic that was finished last. When you finish one, it hops there.
  const last = done.at(-1);
  useLayoutEffect(() => {
    const box = partOf(`.sheet [data-topic="${last ?? topics[2].num}"]`).parentElement.parentElement;
    const { style } = marker.current;
    const from = Number.parseFloat(style.top);
    style.top = `${box.offsetTop + box.offsetHeight / 2}px`;
    if (!live.current.isTouched || !isStory() || Number.isNaN(from)) return;
    const y = from - box.offsetTop - box.offsetHeight / 2;
    gsap.fromTo(marker.current, { y }, { y: 0, duration: 0.45, ease: 'power2.inOut', overwrite: true });
    gsap.fromTo(marker.current, { x: 0 }, { x: -sheet.current.offsetWidth * 0.12, duration: 0.225, ease: 'power2.out', yoyo: true, repeat: 1 });
  }, [last]);

  const toggle = (num) => {
    live.current.isTouched = true;
    setDone((all) => (all.includes(num) ? all.filter((other) => other !== num) : [...all, num]));
  };

  const save = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(sharedPlan(), null, 2)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: FILE }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSaved(true);
  };

  /** What is done stays here when the sheet leaves. The ticks fly from their boxes to a row beside the count. */
  const moveTicks = (time) => {
    const corner = stage.current.getBoundingClientRect();
    const boxOf = (element) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return { x: left - corner.left + width / 2, y: top - corner.top + height / 2 };
    };
    stage.current.querySelectorAll('.loose-tick').forEach((tick, i) => {
      const from = partOf(`.sheet [data-topic="${tick.dataset.of}"]`);
      const to = stage.current.querySelectorAll('.kept-row i')[i];
      const k = smooth(ramp(time, FOLD[0] + i * 0.05, FOLD[0] + 0.32 + i * 0.05));
      if (!from || !to) return;
      const [a, b] = [boxOf(from), boxOf(to)];
      const lift = Math.sin(Math.PI * k);
      tick.style.opacity = time > FOLD[0] ? 1 : 0;
      tick.style.transform = `translate(${lerp(a.x, b.x, k)}px, ${lerp(a.y, b.y, k) - lift * 40}px) scale(${1 + lift * 0.6})`;
    });
  };

  const onFrame = (time, seconds) => {
    const now = live.current;
    const isFolding = time > FOLD[0];
    sheet.current.style.opacity = isFolding ? 0 : '';
    sheet.current.style.pointerEvents = isFolding ? 'none' : '';
    facets.current.style.opacity = isFolding ? 1 : 0;
    moveTicks(time);
    if (isFolding !== facets.current.firstElementChild.firstElementChild.hasChildNodes()) {
      for (const { firstElementChild: paper } of facets.current.children) paper.replaceChildren(...(isFolding ? [pictureOf(sheet.current)] : []));
    }
    if (!isFolding) return;

    // The sheet folds where it lies, and gets smaller while it takes off.
    const { offsetWidth: width, offsetHeight: height } = sheet.current;
    const { offsetWidth: across, offsetHeight: down } = stage.current;
    const place = sheet.current.parentElement;
    const start = { x: place.offsetLeft + width / 2, y: place.offsetTop + height / 2 };
    const [corners, flaps, pinch] = [0, 1, 2].map((i) => smooth(ramp(time, FOLD[i], FOLD[i + 1])));
    const away = smooth(ramp(time, FOLD[2], FOLD[3]));
    const scale = lerp(1, Math.min(0.52, (across * 0.26) / height), away);
    const reach = height * scale;

    now.clock += seconds;
    if (time < FOLD[3] || !now.plane) now.plane = { ...start, heading: 0 };
    else if (time < END) {
      const room = across > down ? { x: across * 0.45, y: down * 0.2, width: across * 0.42, height: down * 0.55 } : { x: across * 0.18, y: down * 0.26, width: across * 0.6, height: down * 0.3 };
      now.plane = fly(now.plane, now.pointer ?? wander(now.clock, room), seconds, reach * 1.15);
    }
    // At the end it crosses the window, with the next scene in its wake.
    const cross = crossing(ramp(time, END + 0.02, END + 0.88), across, down);
    const nose = { x: cross.tip.x + Math.sin(cross.heading) * reach * 0.42, y: cross.tip.y - Math.cos(cross.heading) * reach * 0.42 };
    const k = smooth(ramp(time, END - 0.24, END + 0.04));
    const spot = { x: lerp(now.plane.x, nose.x, k), y: lerp(now.plane.y, nose.y, k) };
    const [dx, dy] = now.last ? [spot.x - now.last.x, spot.y - now.last.y] : [0, 0];
    const isMoving = Math.hypot(dx, dy) > reach * 0.12 * seconds;
    let heading = now.pose.heading;
    if (time < FOLD[3]) heading = 0;
    else if (k === 1) heading = cross.heading;
    else if (isMoving) heading = headingOf(dx, dy);
    now.pose = time < FOLD[2] ? { heading: 0, bank: 0 } : lean(now.pose, heading, seconds);
    now.last = spot;

    const tilt = lerp(0.42 * smooth(ramp(time, FOLD[0], FOLD[1])), VIEW, away);
    const view = times(times(around([1, 0, 0], tilt), around([0, 0, 1], now.pose.heading)), around([0, 1, 0], now.pose.bank));
    const middle = turn(view, [0, height * lerp(0.5, 0.62, away)]); // it turns around this point, not around its nose
    const shift = middle.map((value) => -value);
    const seen = lookAt(foldPlane({ width, height, corners, flaps, pinch, lift: pinch * 11 }), view);
    seen.forEach(({ corners: own, matrix, order, isFront, light }, i) => {
      const facet = facets.current.children[i];
      const { style } = facet;
      if (facet.dataset.for !== `${width} ${height}`) {
        facet.dataset.for = `${width} ${height}`;
        Object.assign(style, { width: `${width}px`, height: `${height}px`, left: `${-width / 2}px`, clipPath: `polygon(${outline(own, width / 2)})` });
      }
      style.transform = `translate(${spot.x}px, ${spot.y}px) perspective(${height * 2.6}px) scale3d(${scale}, ${scale}, ${scale}) ${css(matrix, shift)}`;
      style.zIndex = Math.round(order * 10);
      facet.classList.toggle('is-back', !isFront);
      facet.lastElementChild.style.opacity = Math.max(0, 1 - light / FLAT) * 0.5;
    });

    // Its shadow lies on the desk, further away the higher it flies.
    const high = reach * 0.42 * away;
    const wings = seen.filter(({ part }, i) => part === 'wing' && i % 8 === 1).map(({ corners: own, matrix }) => own.map(([x, y]) => {
      const [px, py] = turn(matrix, [x, y]);
      return `${(spot.x + (px - middle[0]) * scale + high * 0.35).toFixed(1)} ${(spot.y + (py - middle[1]) * scale + high).toFixed(1)}`;
    }));
    partOf('.plane-shadow path').setAttribute('d', wings.map((points) => `M${points.join('L')}Z`).join(''));
    partOf('.plane-shadow').style.opacity = away * (1 - k);
  };

  const play = (timeline) => {
    timeline
      .from('.kept-more', { ...HIDDEN, duration: 0.2 }, FOLD[0] + 0.35)
      .from('.plan-words .action', { ...HIDDEN, y: 20, duration: 0.2 }, 2.55);
  };

  const point = ({ clientX, clientY, pointerType }) => {
    if (pointerType !== 'mouse') return;
    const { left, top } = stage.current.getBoundingClientRect();
    live.current.pointer = { x: clientX - left, y: clientY - top };
  };
  const release = () => {
    live.current.pointer = null;
  };

  return (
    <Scene id="plan" className="plan" wipes length={LENGTH} rest={2.8} turn={1.4} tone="light" play={play} onTime={onTime} onFrame={onFrame} aria-labelledby="plan-title">
      <div ref={stage} className="view plan-view" onPointerMove={point} onPointerLeave={release}>
        <h2 id="plan-title" className="title">Share the plan, keep the progress</h2>
        <div className="plan-words">
          <ProjectText project={projects.grind} />
          <button type="button" className="action" onClick={save}>Download the plan</button>
          <p className="saved" role="status">{isSaved && `Saved as ${FILE}, without your ticks. GrindLog can open it.`}</p>
        </div>
        <p className="kept">
          <span className="kept-row" aria-hidden="true">
            {done.slice(0, -1).map((num) => <i key={num} />)}
            <i data-dot={`${FOLD[0] + 0.42} end`} data-arc="0.1" />
          </span>
          <span role="status">{done.length} of {topics.length} done</span> <span className="kept-more">and that stays with you.</span>
        </p>
        <p className="narration">Now it’s a topic you finished.</p>

        <div className="sheet-place">
          <div ref={sheet} className="sheet">
            <h3>{PLAN.name}</h3>
            <p>{PLAN.sub}</p>
            {PLAN.sections.map(({ title, items }) => (
              <section key={title}>
                <h4>{title}</h4>
                <ul>
                  {items.map(({ text, tag, num }) => (
                    <li key={num}>
                      <label>
                        <input type="checkbox" checked={done.includes(num)} onChange={() => toggle(num)} data-topic={num} />
                        <span>{text}</span>
                        <small>{tag}</small>
                      </label>
                      {TICKED.slice(0, 2).map((at, i) => topics[i].num === num && <i key={at} className="in-box" data-dot={`${at} ${at + 0.07}`} data-arc="0.07" />)}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            <i ref={marker} className="in-box marker" data-dot={`${TICKED[2]} ${FOLD[0]}`} data-arc="0.07" />
          </div>
        </div>

        <svg className="plane-shadow" aria-hidden="true"><path /></svg>
        <div ref={facets} className="facets" aria-hidden="true">
          {FACETS.map((i) => <div key={i} className="facet"><div className="facet-paper" /><i /></div>)}
        </div>
        {done.map((num) => (
          <svg key={num} className="loose-tick" data-of={num} data-last={num === last || undefined} viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10.5l4.6 4.8L17 4.5" /></svg>
        ))}
      </div>
    </Scene>
  );
}
