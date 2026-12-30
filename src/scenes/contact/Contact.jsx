import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';
import { farewell, profile } from '../../content.js';
import { createBoard, paint } from '../../solid/board.js';
import Scene from '../../story/Scene.jsx';
import { catchUp, HIDDEN, lerp, smooth } from '../../story/track.js';
import { useStory } from '../../story/useStory.js';
import { atHome, hit, isMoving, moveBlock, push, slide } from './pushing.js';
import './contact.css';

const LENGTH = 2.75;
const GROWN = [1, 1.62]; // the bullet point becomes the page
const FALL = [1.42, 2.02]; // the letters fall into their places
const LANDED = 2.3; // and the dot is the full stop
const PATIENCE = 0.7; // seconds that the full stop lies still before it goes back
const WAY_HOME = 0.55; // seconds
const QUARTER = Math.PI / 2;

const PAPER = paint('#fff6f2', '#a5736a', '#ecd5c9');
/** The full stop of the typeface, in type sizes: its corners go round like those of the letters. */
const STOP = { width: 0.198, shapes: [[0, 0, 0, 0.194, 0.198, 0.194, 0.198, 0]] };
const CAPITALS = 0.7;

export default function Contact() {
  const title = useRef(null);
  const canvas = useRef(null);
  const stop = useRef(null);
  const live = useRef(null);
  const story = useStory();

  /** The letters and the full stop. Made when first needed, which is after the page is there. */
  const getLive = () => {
    live.current ??= {
      board: createBoard(
        canvas.current,
        gsap.utils.toArray('.letter', title.current).map((element) => ({
          ...(element.dataset.letter ? { letter: element.dataset.letter } : { glyph: STOP }),
          foot: element.querySelector('.foot'),
          paint: PAPER,
          own: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }, // where the scroll position puts it
          block: atHome(),
        })),
        { shadow: '#8f1d1f' },
      ),
      puck: null, // the full stop while it is not in its place
      held: null, // the pointer that holds it
      pointer: null,
      eye: null,
      time: 0,
    };
    return live.current;
  };

  const play = (timeline) => {
    const letters = getLive().board.players.slice(0, -1);
    letters.forEach(({ own }, i) => {
      const at = lerp(...FALL, i / letters.length);
      const side = i % 2 ? 1 : -1;
      timeline
        .from(own, { y: -1.35, duration: 0.24, ease: 'power2.in' }, at)
        .from(own, {
          x: side * gsap.utils.random(0.02, 0.12), z: gsap.utils.random(0.25, 0.6),
          rx: gsap.utils.random(-3.4, -1.4), ry: side * gsap.utils.random(0.4, 1.4), rz: side * gsap.utils.random(0.2, 0.8),
          duration: 0.24, ease: 'power1.in',
        }, at)
        .to(own, { z: 0.035, duration: 0.03, ease: 'power1.out', yoyo: true, repeat: 1 }, at + 0.24);
    });
    timeline
      .from('.contact-links li', { ...HIDDEN, y: 40, duration: 0.2, stagger: 0.05 }, 2.08)
      .from('.contact .narration', { ...HIDDEN, duration: 0.15 }, LANDED + 0.05);
  };

  // The bullet point of the scene before grows until it fills the window.
  const onTime = (time) => {
    const stage = title.current.closest('.stage');
    const grown = (time - GROWN[0]) / (GROWN[1] - GROWN[0]);
    if (grown <= 0 || grown >= 1) {
      stage.style.clipPath = grown <= 0 ? 'circle(0)' : 'none';
    } else {
      const { left, top, width, height } = document.querySelector('.bullet').getBoundingClientRect();
      const [x, y] = [left + width / 2, top + height / 2];
      const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, stage.offsetHeight - y));
      stage.style.clipPath = `circle(${width / 2 + (reach - width / 2) * grown ** 2.2}px at ${x}px ${y}px)`;
    }

    // The words shake when the full stop lands.
    const now = getLive();
    if (now.time < LANDED && time >= LANDED && time < LANDED + 0.4) shake(now, 260);
    if (time < LANDED) now.puck = null;
    now.time = time;
  };

  const middleOf = ({ x, y, size, glyph }) => ({ x: x + (glyph.width * size) / 2, y: y - ((glyph === STOP ? 0.194 : CAPITALS) * size) / 2 });
  const shake = ({ board: { players } }, strength) => {
    const from = middleOf(players.at(-1));
    for (const player of players.slice(0, -1)) {
      const at = middleOf(player);
      const [dx, dy] = [at.x - from.x, at.y - from.y];
      const away = Math.hypot(dx, dy) || 1;
      push(player.block, { x: dx / away, y: dy / away }, strength / (1 + away / (player.size * 1.4)));
    }
  };

  /** Moves the full stop: with the pointer, by itself, or back to its place. */
  const movePuck = (now, home, seconds) => {
    const { puck, held, board } = now;
    if (puck.back !== undefined) {
      puck.back += seconds / WAY_HOME;
      const t = Math.min(1, puck.back);
      puck.x = lerp(puck.from.x, home.x, smooth(t));
      puck.y = lerp(puck.from.y, home.y, smooth(t));
      puck.z = 0.9 * t * (1 - t);
      puck.turn = puck.from.turn * (1 - t);
      if (t === 1) {
        now.puck = null;
        shake(now, 420);
      }
      return;
    }
    if (held) {
      const step = catchUp(seconds, 0.035);
      const [dx, dy] = [(held.x - puck.x) * step, (held.y - puck.y) * step];
      [puck.vx, puck.vy] = [dx, dy].map((way, i) => lerp(i ? puck.vy : puck.vx, way / Math.max(seconds, 0.004), 0.5));
      puck.x += dx;
      puck.y += dy;
    } else slide(puck, { width: canvas.current.clientWidth, height: canvas.current.clientHeight }, seconds);

    for (const player of board.players.slice(0, -1)) {
      const { x, y } = middleOf(player);
      const { block, glyph, size } = player;
      const contact = hit(puck, { x: x + block.x, y: y + block.y, width: (glyph.width * size) / 2, height: (CAPITALS * size) / 2 });
      if (contact) push(block, contact.way, contact.speed, contact.lever);
    }
    puck.turn += puck.vx * 0.004 * seconds;
    puck.still = held || Math.hypot(puck.vx, puck.vy) > 24 ? 0 : puck.still + seconds;
    // It looks the same after each quarter of a turn, so it never has to go back by more than half of one.
    if (puck.still > PATIENCE) Object.assign(puck, { back: 0, from: { x: puck.x, y: puck.y, turn: puck.turn - Math.round(puck.turn / QUARTER) * QUARTER } });
  };

  const onFrame = (time, seconds) => {
    if (time < FALL[0] - 0.1) return;
    const now = getLive();
    const { board, pointer } = now;
    const { offsetWidth: width, offsetHeight: height } = canvas.current;
    const goal = pointer ?? { x: width * 0.62, y: height * 0.05 };
    now.eye ??= { ...goal };
    now.eye.x += (goal.x - now.eye.x) * catchUp(seconds, 0.17);
    now.eye.y += (goal.y - now.eye.y) * catchUp(seconds, 0.17);
    if (!board.players[0].size) board.measure();

    const last = board.players.at(-1);
    const home = middleOf(last);
    if (now.puck) movePuck(now, home, seconds);
    const { x = home.x, y = home.y, z = 0, turn = 0 } = now.puck ?? {};
    Object.assign(last.own, { x: (x - home.x) / height, y: (y - home.y) / height, z, rz: turn });
    last.pose.grow = time >= LANDED ? 1 : 0;
    stop.current.style.translate = now.puck ? `${x - home.x}px ${y - home.y}px` : '';

    for (const { pose, own, block } of board.players) {
      if (isMoving(block)) moveBlock(block, seconds);
      Object.assign(pose, {
        x: own.x + block.x / height, y: own.y + block.y / height, z: own.z + block.z / height,
        rx: own.rx + block.rx, ry: own.ry + block.ry, rz: own.rz + block.rz,
      });
    }
    board.draw(now.eye);
  };

  useGSAP(() => {
    if (!story) return undefined;
    const measure = () => live.current?.board.measure();
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
      live.current = null;
    };
  }, { dependencies: [story] });

  /** The place of the pointer on the canvas. */
  const placeOf = ({ clientX, clientY }) => {
    const { left, top } = canvas.current.getBoundingClientRect();
    return { x: clientX - left, y: clientY - top };
  };
  const grab = (event) => {
    if (!story) return;
    const now = getLive();
    const home = middleOf(now.board.players.at(-1));
    event.currentTarget.setPointerCapture(event.pointerId);
    now.puck ??= { ...home, z: 0, turn: 0, vx: 0, vy: 0, half: 0.099 * now.board.players[0].size, still: 0 };
    delete now.puck.back;
    now.held = { ...placeOf(event), start: placeOf(event), isPull: false };
  };
  const look = (event) => {
    if (!story) return;
    const now = getLive();
    const place = placeOf(event);
    if (now.held) {
      Object.assign(now.held, place);
      if (Math.hypot(place.x - now.held.start.x, place.y - now.held.start.y) > 6) now.held.isPull = true;
    }
    if (event.pointerType !== 'mouse') return;
    // The letters give way when you brush over them.
    const letter = !now.held && event.target.closest('.letter');
    if (letter && now.pointer && now.time > FALL[1]) {
      const [dx, dy] = [place.x - now.pointer.x, place.y - now.pointer.y];
      const quick = Math.hypot(dx, dy);
      const { block } = now.board.players.find(({ foot }) => letter.contains(foot));
      if (quick > 2) push(block, { x: dx / quick, y: dy / quick }, Math.min(150, quick * 5));
    }
    now.pointer = place;
  };
  const letGo = () => {
    const now = getLive();
    if (!now.held) return;
    stop.current.dataset.pulled = now.held.isPull ? 'yes' : '';
    if (!now.held.isPull) now.puck = null;
    now.held = null;
  };
  const press = () => {
    if (stop.current.dataset.pulled) stop.current.dataset.pulled = '';
    else window.scrollTo(0, 0);
  };

  const [first, second] = farewell.split(' ').map((word) => [...word].map((letter, i) => (
    <span key={i} className="letter" data-letter={letter.toUpperCase()} aria-hidden="true">
      <i className="foot" />
      <span className="face">{letter}</span>
    </span>
  )));

  return (
    <Scene id="contact" className="contact" wipes length={LENGTH} rest={LENGTH - 0.1} turn={1.55} tone="red" play={play} onTime={onTime} onFrame={onFrame} aria-labelledby="contact-title" onPointerMove={look}>
      <canvas ref={canvas} className="contact-blocks" aria-hidden="true" />
      <div className="view contact-view">
        <h2 ref={title} id="contact-title" className="contact-title">
          <span className="sr-only">{farewell}</span>
          <span className="contact-line">{first}</span>
          <span className="contact-line">
            {second}
            <span className="letter end">
              <i className="foot" />
              <i className="above" data-dot="1.55 1.92" data-arc="0" />
              <button ref={stop} type="button" className="full-stop" onPointerDown={grab} onPointerUp={letGo} onPointerCancel={letGo} onClick={press}>
                <i data-dot={`${LANDED} 9`} data-arc="0" data-fall="" data-ghost="" />
                <span className="sr-only">Send the dot back to the start</span>
              </button>
            </span>
          </span>
        </h2>
        <ul className="contact-links">
          {profile.links.map(({ label, href }) => (
            <li key={label}><a href={href}>{label}</a></li>
          ))}
        </ul>
        <p className="narration">And now it’s a full stop. Throw it at the letters, or press it to start again.</p>
      </div>
    </Scene>
  );
}
