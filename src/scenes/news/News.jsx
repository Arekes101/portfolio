import gsap from 'gsap';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import ProjectText from '../../components/ProjectText.jsx';
import { projects } from '../../content.js';
import { pictureOf } from '../../solid/copies.js';
import { dot } from '../../story/conductor.js';
import Scene from '../../story/Scene.jsx';
import { catchUp, clamp, ramp } from '../../story/track.js';
import { isStory } from '../../story/useStory.js';
import { cardAt, flightOf, noteAt, readingPath } from './lens.js';
import Picture from './pictures.jsx';
import { describeReader, learn, newReader, rank, TOPICS } from './ranking.js';
import { ON_PAGE, STORIES } from './stories.js';
import './news.css';

const LENGTH = 5;
const END = LENGTH - 1; // the paper starts to fold
const LANDED = 1.7; // scene time when the paper fills the window
const LENS = [2.1, END - 0.2]; // from when to when the dot is a lens
const ZOOM = 1.15;
const STAY = 5; // seconds on one story that count as reading it
const HIGHEST = 8; // no topic gets higher than this with likes

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const firstEdition = () => {
  const weights = newReader();
  return { number: 1, weights, stories: rank(STORIES, weights, false).slice(0, ON_PAGE) };
};

/** A story as it is printed, or as NewsLens sees it, which the lens shows. */
function Story({ story: { topic, title, hours, score, reason }, onLike, onSkip, isInGlass }) {
  const Skip = isInGlass ? 'span' : 'button';
  return (
    <li className="story" data-topic={topic} data-story={title}>
      <Picture topic={topic} />
      {isInGlass ? (
        <div className="note">
          <strong>{score.toFixed(2)}</strong>
          <span>{reason}</span>
          <i className="stay" />
        </div>
      ) : (
        <h3>
          <button type="button" onClick={onLike}>{title}<span className="sr-only">. Like it.</span></button>
        </h3>
      )}
      {!isInGlass && <p className="reason">{reason}</p>}
      <p className="story-foot">
        <span>{topic}<span className="hours">, {plural(hours, 'hour')} ago</span></span>
        <Skip className="skip" {...(!isInGlass && { type: 'button', onClick: onSkip, 'aria-label': `Skip: ${title}` })}>Skip</Skip>
      </p>
    </li>
  );
}

export default function News() {
  const [edition, setEdition] = useState(firstEdition);
  const { number, weights, stories } = edition;
  const front = useRef(null);
  const page = useRef(null);
  const glass = useRef(null);
  const learned = useRef(null);
  const why = useRef(null);
  const folded = useRef(null);
  const live = useRef({ cards: [], before: null, goal: null, isHeld: false, heldAt: 0, x: 0, y: 0, swing: 0, story: null, stay: 0, time: 0, spin: '' });

  /** Where each story is on the page. The spinning of the page does not matter for this. */
  const measure = () => {
    const { offsetLeft: left, offsetTop: top } = page.current;
    live.current.cards = [...page.current.children].filter(({ offsetWidth }) => offsetWidth).map((card) => ({
      id: card.dataset.story, topic: card.dataset.topic, x: left + card.offsetLeft, y: top + card.offsetTop, width: card.offsetWidth, height: card.offsetHeight,
    }));
    const { style } = glass.current.querySelector('.front-page');
    Object.assign(style, { left: `${left}px`, top: `${top}px`, width: `${page.current.offsetWidth}px`, height: `${page.current.offsetHeight}px` });
  };

  useEffect(() => {
    const watch = new ResizeObserver(measure);
    watch.observe(page.current);
    return () => watch.disconnect();
  }, []);

  const layersOf = (id) => [page.current, glass.current].map((layer) => layer.querySelector(`[data-story="${CSS.escape(id)}"]`));

  // When a new edition is printed, the stories fly from their old places to the new ones.
  useLayoutEffect(() => {
    const { before } = live.current;
    measure();
    if (!before) return;
    live.current.before = null;
    if (before.focus !== null) page.current.children[before.focus].querySelector('h3 button').focus({ preventScroll: true });
    if (!isStory()) return;
    live.current.cards.forEach((card, i) => {
      const from = before.boxes[card.id];
      const layers = layersOf(card.id);
      gsap.killTweensOf(layers);
      if (from) {
        const { x, y, scale } = flightOf(from, card);
        gsap.fromTo(layers, { x, y, scale, rotation: clamp(x * 0.02, -9, 9), zIndex: card.id === before.pressed ? 9 : 1 }, { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.8, ease: 'power3.inOut', clearProps: 'transform,zIndex' });
      } else {
        gsap.fromTo(layers, { rotationX: -100, transformPerspective: 900, transformOrigin: '50% 0%' }, { rotationX: 0, duration: 0.6, delay: 0.3 + i * 0.03, ease: 'back.out(1.6)', clearProps: 'transform,transformOrigin' });
      }
    });
  }, [number]);

  /** Learns from the reader. Everything but a stay leads to a new edition. */
  const notice = (event, topic) => setEdition((last) => {
    const next = learn(last.weights, topic, event, STAY);
    if (event === 'stay') return { ...last, weights: next };
    return { number: last.number + 1, weights: next, stories: rank(STORIES, next).slice(0, ON_PAGE) };
  });

  const press = (event, { title, topic }, place, isKeyboard) => {
    const corner = front.current.getBoundingClientRect();
    const boxes = Object.fromEntries([...page.current.children].map((card) => {
      const { left, top, width, height } = card.getBoundingClientRect();
      return [card.dataset.story, { x: left - corner.left, y: top - corner.top, width, height }];
    }));
    live.current.stay = 0;
    if (event === 'like' || !isStory()) {
      live.current.before = { boxes, pressed: title, focus: event === 'dislike' && isKeyboard ? place : null };
      notice(event, topic);
      return;
    }
    // A skipped story falls off the page first.
    const layers = layersOf(title);
    if (gsap.isTweening(layers[0])) return;
    delete boxes[title];
    gsap.set(layers, { zIndex: 9 });
    gsap.to(layers, {
      y: window.innerHeight, x: gsap.utils.random(-60, 60), rotation: gsap.utils.random(-20, 20), duration: 0.5, ease: 'power2.in',
      onComplete: () => {
        gsap.set(layers, { clearProps: 'transform,zIndex' });
        live.current.before = { boxes, pressed: title, focus: isKeyboard ? place : null };
        notice(event, topic);
      },
    });
  };

  // The paper spins towards you with the ball as its pin, like in old films, and is folded up when you are done.
  const play = (timeline) => {
    const fold = { duration: 0.36, ease: 'power1.inOut' };
    timeline
      .fromTo('.front', { opacity: 0 }, { opacity: 1, duration: 0.01 }, 1)
      .fromTo('.lens-handle', { scaleX: 0 }, { scaleX: 1, duration: 0.16, ease: 'back.out(2)' }, LENS[0] - 0.04)
      .to('.lens-handle', { scaleX: 0, duration: 0.1 }, LENS[1])
      .set('.front', { opacity: 0 }, END + 0.001)
      .fromTo('.folded', { opacity: 0 }, { opacity: 1, duration: 0.001 }, END)
      .fromTo('.fold-top', { rotationX: 0, z: 1 }, { rotationX: -180, ...fold }, END + 0.04)
      .fromTo('.fold-right', { rotationY: 0, z: 3 }, { rotationY: -180, ...fold }, END + 0.38)
      .to('.folded', { xPercent: -60, yPercent: 30, rotation: -38, scale: 0.6, duration: 0.28, ease: 'power2.in' }, END + 0.7);
  };

  const onTime = (time) => {
    const now = live.current;
    const isFolding = time > END && time < LENGTH + 0.05;
    const places = [...folded.current.querySelectorAll('.quarter')];
    if (isFolding === places[0].hasChildNodes()) return;
    for (const place of places) place.replaceChildren(...(isFolding ? [pictureOf(front.current)] : []));
    if (isFolding) now.goal = null;
  };

  const onFrame = (time, seconds) => {
    if (time < 1 || time > END) return;
    const now = live.current;
    const { style, offsetWidth: width, offsetHeight: height } = front.current;
    now.time = time;

    const p = ramp(time, 1, LANDED);
    const spin = p < 1 ? `translate(${dot.x - width / 2}px, ${dot.y - height / 2}px) rotate(${-1000 * (1 - p) ** 1.7}deg) rotateX(${50 * (1 - p)}deg) scale(${0.02 + 0.98 * p ** 2.6})` : 'none';
    if (spin !== now.spin) style.transform = spin;
    now.spin = spin;
    if (p < 1 || !now.cards.length) return;

    // The lens follows the pointer or the focus. When you scroll on without them, it reads the page by itself.
    if (now.goal && !now.isHeld && Math.abs(time - now.heldAt) > 0.1) now.goal = null;
    const goal = now.goal ?? readingPath(now.cards, ramp(time, LENS[0] + 0.25, LENS[1] - 0.05));
    const step = time < LENS[0] ? 1 : catchUp(seconds, now.goal ? 0.06 : 0.14);
    const [dx, dy] = [(goal.x - now.x) * step, (goal.y - now.y) * step];
    now.x += dx;
    now.y += dy;
    now.swing += (clamp((dx + dy) * 0.9, -34, 34) - now.swing) * catchUp(seconds, 0.12);
    front.current.querySelector('.lens-place').style.transform = `translate(${now.x}px, ${now.y}px)`;
    front.current.querySelector('.lens-handle').style.rotate = `${45 + now.swing}deg`;

    // What you see through it. While it opens and closes, the dot tells how large it is.
    const isOpen = time >= LENS[0] && time <= LENS[1];
    const size = front.current.querySelector('.lens').offsetWidth;
    const [x, y, radius] = isOpen ? [now.x, now.y, size * 0.48] : [dot.x, dot.y, dot.width / 2 - dot.rim];
    glass.current.style.clipPath = `circle(${Math.max(0, radius)}px at ${x}px ${y}px)`;
    glass.current.firstElementChild.style.transform = `translate(${x}px, ${y}px) scale(${ZOOM}) translate(${-x}px, ${-y}px)`;

    const card = cardAt(now.cards, now);
    const notes = glass.current.querySelectorAll('.note');
    now.cards.forEach((own, i) => {
      const { x: left, y: top } = noteAt(own, { width: notes[i].offsetWidth, height: notes[i].offsetHeight }, { x, y });
      notes[i].style.transform = `translate(${left}px, ${top}px)`;
      notes[i].lastElementChild.style.transform = `scaleX(${own === card && now.goal ? clamp(now.stay / STAY) : 0})`;
    });
    const reason = card && page.current.querySelector(`[data-story="${CSS.escape(card.id)}"] .reason`).textContent;
    if (reason && why.current.textContent !== reason) why.current.textContent = reason;
    if (card && card.id !== now.story) {
      now.story = card.id;
      now.stay = 0;
      for (const row of learned.current.querySelectorAll('[data-topic]')) row.toggleAttribute('data-current', row.dataset.topic === card.topic);
    }
    if (!now.goal || !card || !isOpen) return;
    if (now.stay < STAY && now.stay + seconds >= STAY) notice('stay', card.topic);
    now.stay += seconds;
  };

  const look = ({ clientX, clientY, pointerType }) => {
    if (pointerType !== 'mouse') return;
    const { left, top } = front.current.getBoundingClientRect();
    Object.assign(live.current, { goal: { x: clientX - left, y: clientY - top }, isHeld: true });
  };
  const letGo = () => Object.assign(live.current, { isHeld: false, heldAt: live.current.time });
  /** The lens goes to the story that was tapped or that has the focus. */
  const lookAt = ({ target }) => {
    const card = live.current.cards.find(({ id }) => id === target.closest('.story')?.dataset.story);
    if (!card || live.current.isHeld) return;
    Object.assign(live.current, { goal: { x: card.x + card.width / 2, y: card.y + card.height / 2 }, heldAt: live.current.time });
  };

  return (
    <Scene id="news" className="news" wipes leaves length={LENGTH} rest={2.3} turn={1.62} tone="light" play={play} onTime={onTime} onFrame={onFrame} aria-labelledby="news-title">
      <i className="pin" data-dot={`1.5 ${LANDED}`} data-arc="0.05" />
      <div ref={front} className="front">
        <div className="view news-view">
          <header className="masthead">
            <h2 id="news-title" className="title">This paper reads you back</h2>
            <p className="dateline">
              <span role="status">Edition {number}, printed for {describeReader(weights)}.</span>
              <span>Press a story you like, or skip it.</span>
            </p>
          </header>
          <ol ref={page} className="front-page" onPointerMove={look} onPointerLeave={letGo} onFocus={lookAt} onClick={lookAt}>
            {stories.map((story, place) => (
              <Story
                key={story.title}
                story={story}
                onLike={({ detail }) => press('like', story, place, detail === 0)}
                onSkip={({ detail }) => press('dislike', story, place, detail === 0)}
              />
            ))}
          </ol>
          <p ref={why} className="why" aria-hidden="true" />
          <section ref={learned} className="learned" aria-labelledby="learned-title">
            <h3 id="learned-title">What it knows about you</h3>
            <dl>
              {TOPICS.map((topic) => (
                <div key={topic} data-topic={topic}>
                  <dt>{topic}</dt>
                  <dd>{weights[topic].toFixed(2)}</dd>
                  <i className="weight" style={{ '--weight': weights[topic] / HIGHEST, '--start': 1 / HIGHEST }} />
                </div>
              ))}
            </dl>
            <p>A story’s score is the number of its topic, and less when it is older. <span>Staying on one for five seconds counts too.</span></p>
          </section>
          <div className="news-foot">
            <p className="narration">Now it’s a lens. <span>Hold it over a story to see why it is there.</span></p>
            <ProjectText project={projects.news} />
          </div>
        </div>
        <div ref={glass} className="glass" aria-hidden="true">
          <div className="seen">
            <ol className="front-page">
              {stories.map((story) => <Story key={story.title} story={story} isInGlass />)}
            </ol>
          </div>
        </div>
        <div className="lens-place" aria-hidden="true">
          <span className="lens-handle" />
          <i className="lens" data-dot={LENS.join(' ')} data-ring="0.045" />
          <i className="lens closed" data-dot={END} data-arc="0" />
        </div>
      </div>
      <div ref={folded} className="folded" aria-hidden="true">
        {['left', 'right'].map((side) => (
          <div key={side} className={`fold-${side}`}>
            <div className="quarter low" />
            <div className="back-page low" />
            <div className="fold-top">
              <div className="quarter top" />
              <div className="back-page top" />
            </div>
          </div>
        ))}
      </div>
    </Scene>
  );
}
