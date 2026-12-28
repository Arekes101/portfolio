import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';
import { profile } from '../../content.js';
import Scene from '../../story/Scene.jsx';
import { HIDDEN } from '../../story/track.js';
import { useStory } from '../../story/useStory.js';
import './opening.css';

const FIRST_HOP = 1.12; // scene time when the dot leaves for the first letter
const HOP = 0.095;
const ORDER = [...'RK', ...'ADITHYAN']; // the dot rests after the R, so it goes back over the K and then along the first name
const DEPTHS = [0.4, 1, 0.55, 0.85, 0.3, 0.7]; // how near each letter hangs
const landingTime = (step) => FIRST_HOP + step * HOP;

function Letter({ children, step }) {
  return (
    <span className="letter" data-step={step} data-depth={`${DEPTHS[step % DEPTHS.length]} 0.25`}>
      <i className="landing" data-dot={landingTime(step)} data-arc="0.13" />
      <span className="tumble">
        <span className="face" data-letter={children}>{children}</span>
      </span>
    </span>
  );
}

/** Adds one hop of the ball to a timeline. It moves like a thrown ball: even sideways, slower near the top. */
function addHop(timeline, ball, from, to, { at, height, duration }) {
  const top = Math.min(from.y, to.y) - height;
  const [rise, fall] = [Math.sqrt(from.y - top), Math.sqrt(to.y - top)];
  const up = (duration * rise) / (rise + fall);
  timeline
    .to(ball, { x: to.x, duration, ease: 'none' }, at)
    .to(ball, { y: top, duration: up, ease: 'power1.out' }, at)
    .to(ball, { y: to.y, duration: duration - up, ease: 'power1.in' }, at + up);
}

export default function Opening() {
  const name = useRef(null);
  const story = useStory();

  const play = (timeline) => {
    const letters = gsap.utils.toArray('.letter', name.current);
    timeline.to('.opening-text', { ...HIDDEN, y: -40, duration: 0.16 }, 1.03);
    for (const letter of letters) {
      const step = Number(letter.dataset.step);
      const at = landingTime(step);
      const lean = gsap.utils.random(-38, 38);
      timeline
        .to(letter.querySelector('.tumble'), { scaleY: 0.82, duration: 0.02 }, at - 0.008)
        .to(letter.querySelector('.tumble'), { y: () => window.innerHeight * 1.15, x: lean * 2, rotation: lean, scaleY: 1, duration: 0.62, ease: 'power2.in' }, at + 0.012);
    }
  };

  // Before you scroll, the ball builds the name letter by letter. After that it visits the letter you point at.
  useGSAP(
    (_, contextSafe) => {
      if (!story || window.scrollY > 40) return undefined;
      const ball = name.current.querySelector('.ball');
      const letters = gsap.utils.toArray('.letter', name.current).toSorted((a, b) => orderInName(a) - orderInName(b));
      const face = (letter) => letter.querySelector('.face');
      const home = () => {
        const { left, top, width } = ball.getBoundingClientRect();
        return { x: left + width / 2 - gsap.getProperty(ball, 'x'), y: top - gsap.getProperty(ball, 'y') };
      };
      const above = (letter) => {
        const { left, top, width } = letter.querySelector('.landing').getBoundingClientRect();
        const start = home();
        return { x: left + width / 2 - start.x, y: top - start.y };
      };

      const drop = window.innerHeight * 0.06;
      let at = 0.15;
      let from = { ...above(letters[0]), y: -window.innerHeight };
      const intro = gsap.timeline();
      intro.set(ball, from, 0).set(letters.map(face), { scaleY: 0 }, 0);
      intro.to(ball, { y: above(letters[0]).y, duration: 0.42, ease: 'power1.in' }, at);
      at += 0.42;
      letters.forEach((letter, i) => {
        from = above(letter);
        intro.to(face(letter), { scaleY: 1, duration: 0.7, ease: 'elastic.out(1, 0.45)' }, at - 0.05);
        const next = letters[i + 1] ? above(letters[i + 1]) : { x: 0, y: 0 };
        const duration = i === letters.length - 1 ? 0.34 : 0.17;
        addHop(intro, ball, from, next, { at, height: drop, duration });
        at += duration;
      });
      intro.to(ball, { y: -drop * 0.35, duration: 0.13, ease: 'power1.out', yoyo: true, repeat: 1 }, at);

      let visiting = null;
      let hop = intro;
      const visit = contextSafe((letter) => {
        if (letter === visiting || intro.isActive() || window.scrollY > window.innerHeight * 0.05) return;
        visiting = letter;
        hop.kill();
        hop = gsap.timeline();
        const here = { x: gsap.getProperty(ball, 'x'), y: gsap.getProperty(ball, 'y') };
        const there = letter ? above(letter) : { x: 0, y: 0 };
        const duration = 0.34 + Math.min(0.2, Math.abs(there.x - here.x) / 4000);
        addHop(hop, ball, here, there, { at: 0, height: window.innerHeight * 0.13, duration });
        if (!letter) return;
        hop
          .to(face(letter), { scaleY: 0.7, duration: 0.07, ease: 'power2.out' }, duration)
          .to(face(letter), { scaleY: 1, duration: 0.9, ease: 'elastic.out(1.1, 0.35)' }, duration + 0.07)
          .to(ball, { y: there.y - window.innerHeight * 0.05, duration: 0.16, ease: 'power1.out', yoyo: true, repeat: 1 }, duration + 0.07);
      });

      const block = name.current;
      const onOver = ({ target }) => visit(target.closest('.letter') ?? visiting);
      const onLeave = () => visit(null);
      const onScroll = () => {
        if (intro.isActive()) intro.progress(1);
        if (visiting) {
          hop.kill();
          visiting = null;
          gsap.to(ball, { x: 0, y: 0, duration: 0.15 });
        }
      };
      block.addEventListener('pointerover', onOver);
      block.addEventListener('pointerleave', onLeave);
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => {
        block.removeEventListener('pointerover', onOver);
        block.removeEventListener('pointerleave', onLeave);
        window.removeEventListener('scroll', onScroll);
      };
    },
    { scope: name, dependencies: [story], revertOnUpdate: true },
  );

  // The light follows the pointer, so the shadows behind the letters move against it.
  const moveLight = ({ clientX, clientY, pointerType }) => {
    if (pointerType !== 'mouse') return;
    name.current.style.setProperty('--light-x', (clientX / window.innerWidth) * 2 - 1);
    name.current.style.setProperty('--light-y', (clientY / window.innerHeight) * 2 - 1);
  };

  let step = 2;
  const spell = (letters) => [...letters].map((letter) => <Letter key={step} step={step++}>{letter}</Letter>);

  return (
    <Scene id="top" className="opening" length={3.1} rest={1} tone="light" play={play} aria-label="Introduction" onPointerMove={moveLight}>
      <div className="view opening-view">
        <h1 ref={name} className="name">
          <span className="sr-only">{profile.name}</span>
          <span className="first-name" aria-hidden="true">
            <span className="syllable">{spell('ADI')}</span>
            <span className="syllable">{spell('THYAN')}</span>
          </span>
          <span className="last-name" aria-hidden="true">
            <Letter step={1}>K</Letter>
            <Letter step={0}>R</Letter>
            <i className="ball" data-dot="0 1.05" />
          </span>
        </h1>
        <p className="opening-text">{profile.intro}</p>
      </div>
    </Scene>
  );
}

/** The name is read from A to R, while the dot takes the R first when you scroll. */
function orderInName(letter) {
  const step = Number(letter.dataset.step);
  return step > 1 ? step : ORDER.length + (1 - step);
}
