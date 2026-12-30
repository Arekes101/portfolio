import { useEffect, useRef } from 'react';
import { isStory } from '../story/useStory.js';
import './nav.css';

const LINKS = [
  { label: 'Projects', id: 'projects' },
  { label: 'LeetCode', id: 'practice' },
  { label: 'Contact', id: 'contact' },
];

export default function Nav() {
  const header = useRef(null);

  // The menu and the marks at the edge lie on top of the scenes, so they take the colour that can be read on the one below.
  useEffect(() => {
    const recolour = () => {
      const middle = header.current.offsetHeight / 2;
      const under = [...document.querySelectorAll('.scene')].findLast((scene) => {
        const waiting = isStory() ? (Number(scene.dataset.turn) - 1) * window.innerHeight : 0;
        return scene.getBoundingClientRect().top + waiting <= middle;
      });
      document.documentElement.dataset.tone = under?.dataset.tone ?? 'light';
    };
    recolour();
    window.addEventListener('scroll', recolour, { passive: true });
    window.addEventListener('resize', recolour);
    return () => {
      window.removeEventListener('scroll', recolour);
      window.removeEventListener('resize', recolour);
    };
  }, []);

  return (
    <header ref={header} className="menu">
      <a href="#top" className="menu-home">
        <span aria-hidden="true">AKR</span>
        <span className="sr-only">Back to the start</span>
      </a>
      <nav aria-label="Main">
        {LINKS.map(({ label, id }) => (
          <a key={id} href={`#${id}`}>{label}</a>
        ))}
      </nav>
    </header>
  );
}
