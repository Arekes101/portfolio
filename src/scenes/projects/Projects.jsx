import { useMemo, useRef, useState } from 'react';
import { codeOf, projects } from '../../content.js';
import Scene from '../../story/Scene.jsx';
import { blend, catchUp, clamp, HIDDEN, lerp, ramp, smooth } from '../../story/track.js';
import { isPortrait, useStory } from '../../story/useStory.js';
import { lastYear } from '../practice/calendar.js';
import Drum from './Drum.jsx';
import Picture from './pictures.jsx';
import { sides } from './sides.js';
import { skyline, totalsOf } from './skyline.js';
import './projects.css';

const LENGTH = 4.1;
const END = LENGTH - 1;
const READING = [1.12, END - 0.05];
const all = Object.entries(projects).map(([key, project]) => ({ key, ...project, ...sides[key] }));
/** The pages that come up, from the front to the back. The ones behind show the same year from other weeks on. */
const STREETS = [{ shift: 0, lift: 0 }, { shift: 0.36, lift: 0.24 }, { shift: 0.7, lift: 0.52 }];
const PATIENCE = 0.06; // how far you can scroll, in screens, before the page chooses a project again

export default function Projects({ leetCode: { days, updated } }) {
  const calendar = useMemo(() => lastYear(days, updated), [days, updated]);
  const view = useRef(null);
  const column = useRef(null);
  const bullet = useRef(null);
  const drum = useRef(null);
  const chosen = useRef(null); // the project that you point at, with `since`, or that has the focus
  const move = useRef({ from: null, to: null, t: 1, last: null, time: 0, shift: 0, drawn: '' });
  const [active, setActive] = useState(null);
  const story = useStory();

  const play = (timeline) => {
    timeline
      .from('.projects-name', { ...HIDDEN, y: 70, duration: 0.24, ease: 'power2.out' }, 0.72)
      .from('.project', { ...HIDDEN, y: 60, duration: 0.2, ease: 'power2.out', stagger: 0.035 }, 0.78);
  };

  /** Where the bullet stands in front of a project, with the shape that the dot has in its scene. */
  const placeOf = (index) => {
    const list = view.current.querySelector('.project-list');
    const outer = list.getBoundingClientRect();
    const { left, top, width: size, height } = list.children[index].querySelector('.bullet-place').getBoundingClientRect();
    const shape = all[index].bullet;
    const [width, tall] = [shape.width * size, shape.height * size];
    return {
      x: left - outer.left + size / 2, y: top - outer.top + height / 2,
      width, height: tall, round: shape.round * width, rim: shape.ring ? shape.ring * width : Math.max(width, tall) / 2,
    };
  };

  // The page comes up behind a skyline: the weeks of practice from the scene before.
  const onTime = (time) => {
    const t = clamp(time);
    const { offsetWidth: width, offsetHeight: tall } = view.current;
    const state = [t, width, tall].join();
    if (state === move.current.drawn) return;
    move.current.drawn = state;
    const streets = [view.current, ...view.current.parentElement.querySelectorAll('.street')];
    const totals = totalsOf(calendar, isPortrait() ? 2 : 1);
    streets.forEach((street, i) => {
      const { shift, lift } = STREETS[i];
      const start = Math.round(totals.length * shift);
      const height = street.offsetHeight;
      const edge = skyline([...totals.slice(start), ...totals.slice(0, start)], t, { width: street.offsetWidth, height, room: window.innerHeight * 0.42, lift });
      street.style.clipPath = t === 1 ? '' : `polygon(${edge.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join()})`;
      if (i > 0) street.style.visibility = t === 1 ? 'hidden' : '';
    });
  };

  // Scrolling goes through the projects one by one. The one that you point at comes first.
  const onFrame = (time, seconds) => {
    const now = move.current;
    now.time = time;
    if (chosen.current?.since !== undefined && Math.abs(time - chosen.current.since) > PATIENCE) chosen.current = null;
    const read = ramp(time, ...READING);
    const way = read * all.length;
    const passed = Math.min(all.length - 1, Math.floor(way));
    const index = chosen.current?.index ?? passed;
    if (index !== now.to) {
      Object.assign(now, { from: now.last ?? placeOf(index), to: index, t: 0 });
      setActive(index);
    }
    now.t = Math.min(1, now.t + seconds / 0.38);
    now.last = blend(now.from, placeOf(index), now.t, now.t < 1 ? 26 : 0);
    const { x, y, width, height, round, rim } = now.last;
    Object.assign(bullet.current.style, { width: `${width}px`, height: `${height}px`, borderRadius: `${round}px`, transform: `translate(${x - width / 2}px, ${y - height / 2}px)` });
    bullet.current.dataset.ring = rim < Math.max(width, height) / 2 - 0.5 ? rim / width : 0;

    // The drum gives a little with every bit of scrolling, and then it turns to the next side.
    const slack = chosen.current ? 0 : (way - passed - 0.5) * 0.2;
    drum.current.turn(index + slack, 1 - smooth(ramp(time, 0.5, 1.12)), seconds);
    if (time <= 0.05) now.last = null;

    // The list is taller than the window, so it moves up while you go through it. In an upright window the drum stays
    // above it, and there the project that you see on the drum comes up to it, right after the dot has gone there.
    const { offsetTop, offsetHeight, children } = column.current;
    const hidden = Math.max(0, offsetTop + offsetHeight - window.innerHeight);
    if (isPortrait()) {
      const topOf = (i) => children[Math.max(0, i)].offsetTop - children[0].offsetTop;
      const goal = chosen.current ? topOf(index) : lerp(topOf(passed - 1), topOf(passed), smooth(ramp(way - passed, 0.1, 0.6)));
      now.shift = lerp(now.shift, Math.min(hidden, goal), catchUp(seconds, 0.06));
    } else now.shift = hidden * read;
    view.current.style.setProperty('--passed', `${-now.shift.toFixed(1)}px`);
  };

  /** The Tab key goes through the projects as well, and each of them has its moment. */
  const visit = (event) => {
    const index = indexOf(event.target);
    choose(index, true);
    if (!story || !event.target.matches(':focus-visible:not(:active)')) return;
    event.stopPropagation(); // the page would go to the start of the scene
    const scene = view.current.closest('.scene');
    const moment = lerp(...READING, (index + 0.5) / all.length);
    window.scrollTo(0, scene.getBoundingClientRect().top + window.scrollY + (moment - 1) * view.current.parentElement.offsetHeight);
  };
  const indexOf = (target) => [...view.current.querySelectorAll('.project')].indexOf(target.closest('.project'));
  const choose = (index, isFocus = false) => {
    if (index >= 0) chosen.current = isFocus ? { index } : { index, since: move.current.time };
  };

  return (
    <Scene id="projects" className="projects" length={LENGTH} rest={1.1} tone="light" play={play} onTime={onTime} onFrame={onFrame} aria-labelledby="projects-title">
      {story && <><i className="street far" /><i className="street" /></>}
      <div ref={view} className="view projects-view">
        <h2 id="projects-title" className="title"><span className="projects-name">All seven projects</span></h2>
        {story && <Drum ref={drum} sides={all} onTurn={choose} />}
        <ul ref={column} className="project-list" onPointerMove={({ target, pointerType }) => pointerType === 'mouse' && choose(indexOf(target))} onFocus={visit} onBlur={() => { chosen.current = null; }}>
          {all.map((project, i) => (
            <li key={project.key} className={active === i ? 'project active' : 'project'}>
              <i className="bullet-place" />
              <h3><a href={codeOf(project)}>{project.name}</a></h3>
              <p>{project.summary}</p>
              <p className="project-made">
                <span className="project-stack">{project.stack}</span>{' '}
                <a href={`#${project.scene}`}>See it in action<span className="sr-only">: {project.name}</span></a>
              </p>
              {!story && <div className="paper" style={{ background: project.back }}><Picture of={project.key} /></div>}
            </li>
          ))}
          <li aria-hidden="true" className="bullet-holder"><i ref={bullet} className="bullet" data-dot="0.92 end" data-arc="0.06" data-live="" /></li>
        </ul>
        <p className="narration">Now it’s a bullet point.</p>
      </div>
    </Scene>
  );
}
