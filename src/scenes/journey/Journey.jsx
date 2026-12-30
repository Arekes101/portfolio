import gsap from 'gsap';
import { useRef, useState } from 'react';
import Scene from '../../story/Scene.jsx';
import { catchUp, clamp, HIDDEN, ramp, smooth } from '../../story/track.js';
import { useStory } from '../../story/useStory.js';
import { mixShots, shotAt } from '../../world/camera.js';
import { shadowDetail, useModel } from '../../world/useModel.js';
import { LENGTH as TRACK, PLACES, placeAt, RADIUS } from './course.js';
import CourseMap from './CourseMap.jsx';
import { letLoose, moveLoose } from './loose.js';
import { AT_GATE, FLAT, LENGTH, momentAt, othersAt, REST, RINGS, SHOTS, stepAt } from './moments.js';
import { BELL, fallAt } from './plan.js';
import { STEPS } from './steps.js';
import { createTraffic } from './traffic.js';
import './journey.css';

const HUNDRED = 100;
const END = LENGTH - 1; // the next scene starts to cover this one
const NEAR = -7; // scene time when the model is fetched
const between = (low, high) => low + Math.random() * (high - low);

/** What the scene says about the marbles that you send. */
const NEWS = {
  none: '',
  sent: 'They are on their way.',
  done: 'All of them arrived, each one once.',
  forged: 'A forged one is on its way.',
  refused: 'The signature does not match, so the gateway turned it away.',
};

export default function Journey() {
  const story = useStory();
  const canvas = useRef(null);
  const map = useRef(null);
  const anchor = useRef(null);
  const live = useRef(null);
  const [step, setStep] = useState(-1);
  const [count, setCount] = useState({ sent: 0, arrived: 0 });
  const [news, setNews] = useState('none');

  /** Everything that moves by itself, and not with the scroll position. */
  const getLive = () => {
    live.current ??= {
      traffic: createTraffic({ length: TRACK, gate: PLACES.gate - 0.6, exit: PLACES.exit }),
      loose: [], // marbles that have rung the bell, and forged ones that were turned away
      hit: Infinity, // seconds since the bell was hit
      gate: 0,
      focus: 0, // how much the camera looks at the gate
      watch: 0, // seconds that it still does
      look: { x: 0, y: 0, goalX: 0, goalY: 0 }, // where the pointer is
      turn: { azimuth: 0, elevation: 0, speed: 0, held: null }, // how far you have turned the model
      time: 0,
      drawn: '',
    };
    return live.current;
  };

  const { model, wake, isReady } = useModel(story, async () => {
    const { createMarbleRun } = await import('./marbleRun.js');
    getLive().drawn = '';
    return createMarbleRun(canvas.current, { detail: shadowDetail() });
  });

  /** Moves the marbles that you have sent. */
  const moveTraffic = (now, seconds) => {
    const { arrived, refused } = now.traffic.step(seconds);
    const end = placeAt(TRACK);
    for (let i = 0; i < arrived.length; i += 1) now.loose.push(letLoose({ ...end, y: end.y + RADIUS }, [-3.6, 0.5, 0]));
    for (const { s } of refused) {
      const { x, y, z } = placeAt(s);
      now.loose.push({ ...letLoose({ x, y: y + 0.3, z }, [-2.6, 5.2, 2.7], { radius: 0.26, spin: 9 }), isForged: true });
      setNews('refused');
      now.watch = 1.7;
    }
    now.loose = moveLoose(now.loose, seconds, (thing) => {
      if (thing.isForged || thing.hasRung || thing.x > BELL.x + 0.12 || thing.y > BELL.top + RADIUS) return;
      Object.assign(thing, { hasRung: true, age: 0, vx: between(-4, 1), vy: between(4.4, 6.4), vz: between(-1.5, 4) });
      now.hit = 0;
      setCount((last) => ({ ...last, arrived: last.arrived + 1 }));
    });
    if (arrived.length && !now.traffic.left) setNews('done');
  };

  const onTime = (time) => {
    if (time > NEAR) wake.current();
    setStep(stepAt(time));
    const now = getLive();
    if (now.time < RINGS && time >= RINGS && time < RINGS + 0.5) now.hit = 0;
    now.time = time;
    // Whoever leaves takes a clean track along.
    if ((time < 7.4 || time > END + 0.9) && (now.traffic.left || now.loose.length)) {
      now.traffic.clear();
      now.loose = [];
      setCount({ sent: 0, arrived: 0 });
      setNews('none');
    }
  };

  /** Puts the dot's stop on the marble in the drawing. */
  const markOnMap = (time, stage) => {
    const { left, top, width, height } = map.current.getBoundingClientRect();
    const scale = Math.min(width, height) / FLAT.span;
    const { x, z } = time > RINGS ? fallAt(momentAt(time).fall) : placeAt(momentAt(time).rolled);
    return { x: left - stage.left + width / 2 + (x - FLAT.look[0]) * scale, y: top - stage.top + height / 2 + (z - FLAT.look[2]) * scale, size: RADIUS * 2 * scale };
  };

  const onFrame = (time, seconds) => {
    const now = getLive();
    const stage = canvas.current.getBoundingClientRect();
    let spot;
    if (!model.current) {
      spot = markOnMap(time, stage);
    } else {
      const { rise, day, rolled, fall, ...rest } = momentAt(time);
      const { traffic, look, turn } = now;
      if (traffic.left || now.loose.length) moveTraffic(now, seconds);
      now.hit += seconds;
      const ring = now.hit < 1.4 ? Math.sin(now.hit * 42) * Math.exp(-now.hit * 4.5) : 0;
      const isComing = traffic.line.some(({ s, forged }) => !forged && s > PLACES.gate - 2 && s < PLACES.gate + 0.7);
      now.gate += (Number(isComing) - now.gate) * catchUp(seconds, 0.07);
      now.watch = traffic.line.some(({ forged }) => forged) ? 1.7 : Math.max(0, now.watch - seconds);
      now.focus += (Number(now.watch > 0) - now.focus) * catchUp(seconds, 0.32);

      // Where you have turned it counts only while everything can be seen.
      const isOpen = ramp(time, 7.7, 8.2);
      if (!turn.held) {
        turn.azimuth += turn.speed * seconds;
        turn.speed *= 1 - catchUp(seconds, 0.35);
      }
      if (isOpen === 0) Object.assign(turn, { azimuth: 0, elevation: 0, speed: 0 });
      look.x += (look.goalX - look.x) * catchUp(seconds, 0.2);
      look.y += (look.goalY - look.y) * catchUp(seconds, 0.2);

      let shot = shotAt(SHOTS, time, smooth);
      if (now.focus > 0.001) shot = mixShots(shot, AT_GATE, smooth(clamp(now.focus)));
      shot = {
        ...shot,
        azimuth: shot.azimuth + (look.x * 5 + turn.azimuth * isOpen) * day,
        elevation: clamp(shot.elevation - (look.y * 3 - turn.elevation * isOpen) * day, 4, 90),
      };
      const place = fall > 0 ? fallAt(fall) : model.current.on(rolled, rise);
      const isBusy = traffic.left || now.loose.length || ring || now.focus > 0.001;
      const state = JSON.stringify([shot, time, stage.width, stage.height, now.gate], (_, value) => (typeof value === 'number' ? Math.round(value * 1000) : value));
      if (isBusy || state !== now.drawn) {
        now.drawn = state;
        const free = map.current.getBoundingClientRect();
        const forged = now.loose.find(({ isForged }) => isForged) ?? traffic.line.filter(({ forged }) => forged).map(({ s }) => ({ ...placeAt(s), s, size: 1 }))[0];
        model.current.draw({
          ...rest, rise, day, ring,
          shot,
          room: { left: free.left - stage.left, top: free.top - stage.top, width: free.width, height: free.height },
          seconds: isBusy || time !== now.time ? seconds : 0,
          gate: Math.max(rest.gate, now.gate),
          red: time > 1.995 && time <= END ? place : null,
          plain: Math.max(1 - day, ramp(time, END - 0.12, END)),
          others: [
            ...othersAt(time).map((other) => ({ ...other, y: other.y + RADIUS })),
            ...traffic.line.filter((marble) => !marble.forged).map(({ s }) => ({ ...placeAt(s), size: 1 })).map((other) => ({ ...other, y: other.y + RADIUS })),
            ...now.loose.filter(({ isForged }) => !isForged),
          ],
          forged: forged && { ...forged, y: forged.s === undefined ? forged.y : forged.y + 0.3, rz: -(forged.s ?? forged.turned) * 1.6, ry: forged.turned ?? 0 },
        });
      }
      spot = model.current.world.spot(place, RADIUS);
    }
    gsap.set(anchor.current, { x: spot.x - spot.size / 2, y: spot.y - spot.size / 2, width: spot.size, height: spot.size });
  };

  const play = (timeline) => {
    timeline
      .from('.narration', { ...HIDDEN, duration: 0.2 }, 2.75)
      .to('.steps', { ...HIDDEN, y: -20, duration: 0.15 }, REST - 0.42)
      .from('.journey-more', { ...HIDDEN, y: 30, duration: 0.2 }, REST - 0.27);
  };

  const send = (isForged) => () => {
    const { traffic } = getLive();
    const isEmpty = traffic.left === 0;
    traffic.send(isForged ? 1 : HUNDRED, isForged);
    if (!isForged) setCount((last) => (isEmpty ? { sent: HUNDRED, arrived: 0 } : { ...last, sent: last.sent + HUNDRED }));
    setNews(isForged ? 'forged' : 'sent');
  };

  const onPointerMove = ({ clientX, clientY, pointerType, timeStamp }) => {
    const { look, turn } = getLive();
    if (pointerType === 'mouse') {
      look.goalX = (2 * clientX) / window.innerWidth - 1;
      look.goalY = (2 * clientY) / window.innerHeight - 1;
    }
    if (!turn.held) return;
    const { x, y, time } = turn.held;
    const by = (x - clientX) * 0.28;
    turn.azimuth += by;
    turn.elevation = clamp(turn.elevation + (clientY - y) * 0.16, -22, 46);
    turn.speed = clamp((by / Math.max(8, timeStamp - time)) * 1000, -240, 240);
    turn.held = { x: clientX, y: clientY, time: timeStamp };
  };
  const onPointerDown = (event) => {
    if (event.target !== canvas.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    Object.assign(getLive().turn, { held: { x: event.clientX, y: event.clientY, time: event.timeStamp }, speed: 0 });
  };
  const letGo = () => {
    getLive().turn.held = null;
  };

  return (
    <Scene
      id="journey" className={isReady ? 'journey ready' : 'journey'} wipes length={LENGTH} rest={REST} tone="light" play={play} onTime={onTime} onFrame={onFrame}
      onPointerMove={onPointerMove} onPointerDown={onPointerDown} onPointerUp={letGo} onPointerCancel={letGo} aria-labelledby="journey-title"
    >
      <CourseMap ref={map} />
      <canvas ref={canvas} className="model" aria-hidden="true" />
      <div className="view journey-view">
        <div className="journey-words">
          <h2 id="journey-title" className="title">Follow the money</h2>
          <div className="journey-text">
            <ol className="steps">
              {STEPS.map(({ place, name, text }, i) => (
                <li key={place} className={i === step ? 'step now' : 'step'}>
                  <h3>{name}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
            <div className="journey-more">
              <p>Six Spring Boot services share the work. Customers, accounts and transactions each have a database of their own.</p>
              <div className="journey-controls">
                <button type="button" className="action" onClick={send(false)}>Send 100 more</button>
                <button type="button" className="action quiet" onClick={send(true)}>Send a forged one</button>
              </div>
              <p className="journey-news">
                <span role="status">{NEWS[news]}</span>
                {news === 'sent' && <span aria-hidden="true"> {count.arrived} of {count.sent} notified.</span>}
                {news === 'none' && 'Drag to look around.'}
              </p>
            </div>
          </div>
        </div>
        <p className="narration">It was round all along.</p>
      </div>
      <i ref={anchor} className="marble" data-dot="2 end" data-arc="0.1" data-ghost={isReady ? '' : undefined} />
    </Scene>
  );
}
