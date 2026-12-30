import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';
import { profile } from '../../content.js';
import { createBoard, paint } from '../../solid/board.js';
import { dot } from '../../story/conductor.js';
import { quadMatrix } from '../../story/quad.js';
import Scene from '../../story/Scene.jsx';
import { catchUp, HIDDEN, lerp, ramp, smooth } from '../../story/track.js';
import { useStory } from '../../story/useStory.js';
import './opening.css';

const FIRST_HOP = 1.1; // scene time when the dot leaves for the first letter
const HOP = 0.082;
const FALL = 0.46; // how long a letter that was hit takes to leave the screen
const ORDER = [...'RK', ...'ADITHYAN']; // the dot rests after the R, so it goes back over the K and then along the first name
const LENGTH = 3.4;
const TIP = [LENGTH - 1, LENGTH - 0.05]; // the page falls over
const landingTime = (step) => FIRST_HOP + step * HOP;

const INK = paint('#171615', '#38302b', '#8c7365');
const RED = paint('#bf2a2b', '#6d1415', '#a02324');

function Letter({ children, step }) {
  return (
    <span className="letter" data-step={step} data-letter={children}>
      <i className="landing" data-dot={landingTime(step)} data-arc="0.13" />
      <i className="foot" />
      <span className="face" data-letter={children}>{children}</span>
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

/** The corners of a page that has tipped back by `angle` around its bottom edge. */
function tipped(width, height, angle) {
  const eye = 1250;
  const [up, away] = [height * Math.cos(angle), height * Math.sin(angle)];
  const scale = eye / (eye + away);
  const top = height / 2 + (height / 2 - up) * scale;
  const [left, right] = [width / 2 - (width / 2) * scale, width / 2 + (width / 2) * scale];
  return [{ x: left, y: top }, { x: right, y: top }, { x: width, y: height }, { x: 0, y: height }];
}

export default function Opening() {
  const name = useRef(null);
  const canvas = useRef(null);
  const board = useRef(null);
  const pointer = useRef(null);
  const eye = useRef(null);
  const story = useStory();

  /** The letters on the canvas, in the order of their steps. Made when first needed, which is after the page is there. */
  const getBoard = () => {
    board.current ??= createBoard(
      canvas.current,
      gsap.utils.toArray('.letter', name.current).map((element) => ({
        letter: element.dataset.letter,
        step: Number(element.dataset.step),
        foot: element.querySelector('.foot'),
        paint: element.closest('.last-name') ? RED : INK,
        element,
      })),
      { shadow: '#bda394' },
    );
    return board.current;
  };
  const poseOf = (letter) => getBoard().players.find(({ element }) => element === letter).pose;

  const play = (timeline) => {
    timeline.to('.opening-text', { ...HIDDEN, y: -40, duration: 0.14 }, 1.02);
    for (const { step, pose } of getBoard().players) {
      const at = landingTime(step);
      const side = step % 2 ? 1 : -1;
      timeline
        .to(pose, { grow: 0.84, duration: 0.02 }, at - 0.008)
        .to(pose, {
          x: side * gsap.utils.random(0.02, 0.16), y: 1.25, z: gsap.utils.random(0.15, 0.62),
          rx: gsap.utils.random(1.8, 4.4), ry: side * gsap.utils.random(0.4, 1.6), rz: side * gsap.utils.random(0.2, 0.9),
          grow: 1, duration: FALL, ease: 'power2.in',
        }, at + 0.012);
    }
  };

  // The page tips back, and then it is the stage of the theatre in the next scene.
  const onTime = (time) => {
    const stage = name.current.closest('.stage');
    const t = ramp(time, ...TIP);
    if (t <= 0) {
      stage.style.transform = '';
      return;
    }
    const [width, height] = [stage.offsetWidth, stage.offsetHeight];
    const corners = [...document.querySelectorAll('.podium-corner')].map((corner) => corner.getBoundingClientRect());
    const floor = tipped(width, height, Math.min(1, t / 0.62) ** 1.8 * 1.42);
    const settled = smooth(ramp(t, 0.4, 1));
    const quad = floor.map(({ x, y }, i) => ({ x: lerp(x, corners[i].x, settled), y: lerp(y, corners[i].y, settled) }));
    stage.style.transform = `matrix3d(${quadMatrix(width, height, quad).join()})`;
  };

  // You see the blocks from where the pointer is. While the dot hops, it leads the eye instead.
  const onFrame = (time, seconds) => {
    if (time > TIP[0] + 0.1) return;
    const { offsetWidth: width, offsetHeight: height } = canvas.current;
    const goal = time < 1.05 && pointer.current ? pointer.current : { x: dot.x, y: height * 0.08 };
    eye.current ??= { x: width / 2, y: height * 0.08 };
    const step = catchUp(seconds, 0.17);
    eye.current.x += (goal.x - eye.current.x) * step;
    eye.current.y += (goal.y - eye.current.y) * step;
    getBoard().draw(eye.current);
  };

  // Before you scroll, the ball builds the name letter by letter. After that it visits the letter you point at.
  useGSAP(
    (_, contextSafe) => {
      if (!story) return undefined;
      const measure = () => getBoard().measure();
      window.addEventListener('resize', measure);
      const stopMeasuring = () => window.removeEventListener('resize', measure);
      if (window.scrollY > 40) return stopMeasuring;

      const ball = name.current.querySelector('.ball');
      const letters = gsap.utils.toArray('.letter', name.current).toSorted((a, b) => orderInName(a) - orderInName(b));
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
      intro.set(ball, from, 0).set(letters.map(poseOf), { grow: 0, thick: 0 }, 0);
      intro.to(ball, { y: above(letters[0]).y, duration: 0.42, ease: 'power1.in' }, at);
      at += 0.42;
      letters.forEach((letter, i) => {
        from = above(letter);
        intro
          .to(poseOf(letter), { grow: 1, duration: 0.7, ease: 'elastic.out(1, 0.45)' }, at - 0.05)
          .to(poseOf(letter), { thick: 1, duration: 1, ease: 'elastic.out(1.2, 0.4)' }, at + 0.02);
        const next = letters[i + 1] ? above(letters[i + 1]) : { x: 0, y: 0 };
        const duration = i === letters.length - 1 ? 0.34 : 0.17;
        addHop(intro, ball, from, next, { at, height: drop, duration });
        at += duration;
      });
      intro.to(ball, { y: -drop * 0.35, duration: 0.13, ease: 'power1.out', yoyo: true, repeat: 1 }, at);

      let visiting = null;
      let hop = intro;
      const isBusy = () => intro.isActive() || window.scrollY > window.innerHeight * 0.05;
      const visit = contextSafe((letter) => {
        if (letter === visiting || isBusy()) return;
        visiting = letter;
        hop.kill();
        hop = gsap.timeline();
        const here = { x: gsap.getProperty(ball, 'x'), y: gsap.getProperty(ball, 'y') };
        const there = letter ? above(letter) : { x: 0, y: 0 };
        const duration = 0.34 + Math.min(0.2, Math.abs(there.x - here.x) / 4000);
        addHop(hop, ball, here, there, { at: 0, height: window.innerHeight * 0.13, duration });
        if (!letter) return;
        hop
          .to(poseOf(letter), { grow: 0.72, duration: 0.07, ease: 'power2.out' }, duration)
          .to(poseOf(letter), { grow: 1, duration: 0.9, ease: 'elastic.out(1.1, 0.35)' }, duration + 0.07)
          .to(ball, { y: there.y - window.innerHeight * 0.05, duration: 0.16, ease: 'power1.out', yoyo: true, repeat: 1 }, duration + 0.07);
      });
      const spin = contextSafe((letter) => {
        if (!letter || isBusy()) return;
        const pose = poseOf(letter);
        if (gsap.isTweening(pose)) gsap.killTweensOf(pose, 'ry,z');
        const round = Math.PI * 2;
        gsap.fromTo(pose, { ry: pose.ry % round }, { ry: round, duration: 1.1, ease: 'power3.inOut', onComplete: () => { pose.ry = 0; } });
        gsap.to(pose, { z: 0.2, duration: 0.5, ease: 'power2.out', yoyo: true, repeat: 1 });
      });

      const block = name.current;
      const onOver = ({ target }) => visit(target.closest('.letter') ?? visiting);
      const onLeave = () => visit(null);
      const onPress = ({ target }) => spin(target.closest('.letter'));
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
      block.addEventListener('click', onPress);
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => {
        stopMeasuring();
        block.removeEventListener('pointerover', onOver);
        block.removeEventListener('pointerleave', onLeave);
        block.removeEventListener('click', onPress);
        window.removeEventListener('scroll', onScroll);
      };
    },
    { scope: name, dependencies: [story], revertOnUpdate: true },
  );

  const look = ({ clientX, clientY, pointerType }) => {
    if (pointerType !== 'mouse') return;
    pointer.current = { x: clientX, y: clientY };
    // Without the story there is no canvas, and only the paper shadows move.
    name.current.style.setProperty('--light-x', (clientX / window.innerWidth) * 2 - 1);
    name.current.style.setProperty('--light-y', (clientY / window.innerHeight) * 2 - 1);
  };

  let step = 2;
  const spell = (letters) => [...letters].map((letter) => <Letter key={step} step={step++}>{letter}</Letter>);

  return (
    <Scene id="top" className="opening" length={LENGTH} rest={1} leaves tone="light" play={play} onTime={onTime} onFrame={onFrame} aria-label="Introduction" onPointerMove={look}>
      <canvas ref={canvas} className="blocks" aria-hidden="true" />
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
            <i className="ball" data-dot="0 1.03" />
          </span>
        </h1>
        <p className="opening-text">{profile.intro}</p>
        {/* The dot jumps on the top edge of the page and pushes it over. */}
        <i className="page-edge" data-dot={`${TIP[0] + 0.02} ${TIP[0] + 0.3}`} data-arc="0.1" />
      </div>
    </Scene>
  );
}

/** The name is read from A to R, while the dot takes the R first when you scroll. */
function orderInName(letter) {
  const step = Number(letter.dataset.step);
  return step > 1 ? step : ORDER.length + (1 - step);
}
