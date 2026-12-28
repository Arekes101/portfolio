import { useRef } from 'react';
import { profile } from '../../content.js';
import Scene from '../../story/Scene.jsx';
import { HIDDEN } from '../../story/track.js';
import './contact.css';

export default function Contact() {
  const view = useRef(null);

  const play = (timeline) => {
    timeline
      .from('.contact-word', { yPercent: 115, duration: 0.42, ease: 'power3.out', stagger: 0.09 }, 1.42)
      .from('.contact-links li', { ...HIDDEN, y: 40, duration: 0.25, stagger: 0.06 }, 1.62)
      .from('.contact .narration', { ...HIDDEN, duration: 0.15 }, 2);
  };

  // The bullet point of the scene before grows until it fills the window.
  const onTime = (time) => {
    const stage = view.current.parentElement;
    const grown = Math.min(1, (time - 1) / 0.62);
    if (grown <= 0 || grown >= 1) {
      stage.style.clipPath = grown <= 0 ? 'circle(0)' : 'none';
      return;
    }
    const { left, top, width, height } = document.querySelector('.bullet').getBoundingClientRect();
    const [x, y] = [left + width / 2, top + height / 2];
    const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, stage.offsetHeight - y));
    stage.style.clipPath = `circle(${width / 2 + (reach - width / 2) * grown ** 2.2}px at ${x}px ${y}px)`;
  };

  return (
    <Scene id="contact" className="contact" wipes length={2.3} rest={2.29} turn={1.55} tone="dark" play={play} onTime={onTime} aria-labelledby="contact-title">
      <div ref={view} className="view contact-view">
        <h2 id="contact-title" className="contact-title">
          <span className="sr-only">Let’s talk</span>
          <span aria-hidden="true" className="contact-line" data-depth="0.4"><span className="contact-word">Let’s</span></span>
          <span aria-hidden="true" className="contact-line" data-depth="0.8">
            <span className="contact-word">talk</span>
          </span>
          <i className="above" data-dot="1.4" data-arc="0" />
          <button type="button" className="full-stop" data-depth="1.4" onClick={() => window.scrollTo(0, 0)}>
            <i data-dot="2 9" data-arc="0" data-fall />
            <span className="sr-only">Send the dot back to the start</span>
          </button>
        </h2>
        <ul className="contact-links">
          {profile.links.map(({ label, href }) => (
            <li key={label}><a href={href}>{label}</a></li>
          ))}
        </ul>
        <p className="narration">And now it’s a full stop.</p>
      </div>
    </Scene>
  );
}
