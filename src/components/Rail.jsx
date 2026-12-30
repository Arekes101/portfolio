import { useEffect, useRef } from 'react';
import { chapters } from '../story/chapters.js';
import { follow } from '../story/conductor.js';
import './rail.css';

/** One mark for each scene, in the shape that the dot has there. The one with the dot is red. */
export default function Rail() {
  const list = useRef(null);

  useEffect(() => {
    let current = null;
    return follow(() => {
      const passed = chapters.findLastIndex(({ id }) => {
        const scene = document.getElementById(id)?.closest('.scene');
        if (!scene) return false;
        const waiting = (Number(scene.dataset.turn) - 1) * window.innerHeight;
        return scene.getBoundingClientRect().top + waiting <= window.innerHeight * 0.3;
      });
      if (passed === current) return;
      current = passed;
      list.current.querySelectorAll('a').forEach((link, i) => {
        if (i === passed) link.setAttribute('aria-current', 'step');
        else link.removeAttribute('aria-current');
      });
    });
  }, []);

  return (
    <nav className="rail" aria-label="Scenes">
      <ul ref={list}>
        {chapters.map(({ id, label, mark }) => (
          <li key={id}>
            <a href={`#${id}`}>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d={mark} fillRule="evenodd" /></svg>
              <span>{label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
