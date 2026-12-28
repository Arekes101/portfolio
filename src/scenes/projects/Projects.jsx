import { useEffect, useRef, useState } from 'react';
import { codeOf, projects } from '../../content.js';
import Scene from '../../story/Scene.jsx';
import { blend } from '../../story/track.js';
import './projects.css';

const all = Object.values(projects);

/** Where the dot goes when nobody points at a project: the one nearest to this height of the window. */
const EYE_LEVEL = 0.52;

export default function Projects() {
  const list = useRef(null);
  const bullet = useRef(null);
  const chosen = useRef(null);
  const move = useRef({ from: null, to: null, t: 1 });
  const [active, setActive] = useState(null);

  // The list can be taller than the window. It scrolls until its end and then waits for the last scene.
  useEffect(() => {
    const stage = list.current.closest('.stage');
    const watch = new ResizeObserver(() => stage.parentElement.style.setProperty('--tall', `${stage.offsetHeight}px`));
    watch.observe(stage);
    return () => watch.disconnect();
  }, []);

  const placeOf = (row) => {
    const outer = list.current.getBoundingClientRect();
    const { left, top, width, height } = row.querySelector('.bullet-place').getBoundingClientRect();
    return { x: left - outer.left + width / 2, y: top - outer.top + height / 2, width, height, round: 0 };
  };

  const onFrame = (_, seconds) => {
    const rows = [...list.current.querySelectorAll('.project')];
    const nearest = () => {
      const middle = window.innerHeight * EYE_LEVEL;
      const away = (row) => {
        const { top, height } = row.getBoundingClientRect();
        return Math.abs(top + height / 2 - middle);
      };
      return rows.reduce((best, row) => (away(row) < away(best) ? row : best));
    };
    const target = chosen.current ?? nearest();
    const now = move.current;
    if (target !== now.to) {
      Object.assign(now, { from: now.last ?? placeOf(target), to: target, t: 0 });
      setActive(target.dataset.name);
    }
    now.t = Math.min(1, now.t + seconds / 0.38);
    now.last = blend(now.from, placeOf(target), now.t, now.t < 1 ? 26 : 0);
    const { x, y, width } = now.last;
    Object.assign(bullet.current.style, { width: `${width}px`, height: `${width}px`, transform: `translate(${x - width / 2}px, ${y - width / 2}px)` });
  };

  const choose = ({ target }) => {
    chosen.current = target.closest('.project') ?? chosen.current;
  };
  const release = () => {
    chosen.current = null;
  };

  return (
    <Scene id="projects" className="projects" rest={1} tone="list" onFrame={onFrame} aria-labelledby="projects-title">
      <div className="projects-view">
        <h2 id="projects-title" className="title">All seven projects</h2>
        <ul ref={list} className="project-list" onPointerOver={choose} onPointerLeave={release} onFocus={choose} onBlur={release}>
          {all.map((project) => (
            <li key={project.name} className={active === project.name ? 'project active' : 'project'} data-name={project.name}>
              <a href={codeOf(project)}>
                <i className="bullet-place" />
                <h3>{project.name}</h3>
                <span>
                  {project.summary}
                  <span className="project-stack">{project.stack}</span>
                </span>
              </a>
            </li>
          ))}
          <li aria-hidden="true" className="bullet-holder"><i ref={bullet} className="bullet" data-dot="0.92 end" data-arc="0.06" /></li>
        </ul>
        <p className="narration">Now it’s a bullet point.</p>
      </div>
    </Scene>
  );
}
