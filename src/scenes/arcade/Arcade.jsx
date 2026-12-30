import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import ProjectText from '../../components/ProjectText.jsx';
import { projects, skills } from '../../content.js';
import Scene from '../../story/Scene.jsx';
import { catchUp, clamp, HIDDEN } from '../../story/track.js';
import { useStory } from '../../story/useStory.js';
import { createGame, pathOf, play as playOn, POWERS, serve } from './bricks.js';
import { drawCourt, moveShards, shatter } from './court.js';
import './arcade.css';

const ALL = skills.flatMap(({ items }) => items).length;
const LENGTH = 4.5;
const OPEN = [1.5, LENGTH - 0.8]; // scene times between which a round goes on
const TILES = { across: 8, down: 5 };

/** What a power says when its brick falls. */
const NEWS = {
  balls: 'Kafka hands out three balls at once.',
  wide: 'Docker packs you a wider paddle.',
  undo: 'Git will undo your next miss.',
  aim: 'TypeScript tells you where the ball will land.',
  undone: 'Git has undone that miss.',
};

export default function Arcade() {
  const story = useStory();
  const court = useRef(null);
  const canvas = useRef(null);
  const game = useRef(null);
  const shards = useRef([]);
  const eye = useRef(null);
  const drawn = useRef('');
  const keys = useRef(0);
  const [phase, setPhase] = useState('ready');
  const [cleared, setCleared] = useState(0);
  const [news, setNews] = useState('');

  const bricks = () => [...court.current.querySelectorAll('.brick')];

  /** Reads where the bricks and the paddle are. The layout is the level. */
  const setUp = () => {
    const { offsetWidth: width, offsetHeight: height } = court.current;
    const paddle = court.current.querySelector('.paddle');
    paddle.style.width = ''; // it may still be as wide as Docker made it
    game.current = createGame({
      width,
      height,
      radius: court.current.querySelector('.game-ball').offsetWidth / 2,
      speed: Math.hypot(width, height) * 0.52,
      paddle: { x: game.current?.paddle.x ?? width / 2, y: paddle.offsetTop, width: paddle.offsetWidth },
      bricks: bricks().map((brick) => {
        const row = brick.parentElement;
        const { power, tone } = brick.dataset;
        return { x: row.offsetLeft + brick.offsetLeft, y: row.offsetTop + brick.offsetTop, width: brick.offsetWidth, height: brick.offsetHeight, power, tone };
      }),
    });
  };

  const onServe = () => {
    if (['playing', 'rewinding'].includes(game.current?.phase)) return;
    setUp();
    gsap.set(bricks(), { opacity: 1 });
    setCleared(0);
    setNews('');
    serve(game.current);
    setPhase('playing');
  };

  /** Draws the depth behind the bricks, seen from where the ball is. */
  const draw = (seconds) => {
    const { balls, paddle, radius, aims, phase: now } = game.current;
    const [red, ...others] = balls;
    eye.current ??= { x: red.x, y: red.y };
    const step = catchUp(seconds, 0.12);
    eye.current.x += (red.x - eye.current.x) * step;
    eye.current.y += (red.y - eye.current.y) * step;
    const shifts = bricks().map(({ parentElement: row }) => (gsap.getProperty(row, 'xPercent') / 100) * row.offsetWidth);

    // Between two rounds nothing moves, and then the picture can stay as it is.
    const { width, height, bricks: wall } = game.current;
    const places = [width, height, paddle.x, paddle.width, red.x, red.y, eye.current.x, eye.current.y, ...shifts].map((value) => value.toFixed(1));
    const picture = [now, shards.current.length, wall.filter(({ standing }) => standing).length, ...places].join();
    if (picture === drawn.current && now !== 'playing' && !shards.current.length) return;
    drawn.current = picture;

    drawCourt(canvas.current, {
      eye: eye.current,
      bricks: wall.map((brick, i) => ({ ...brick, x: brick.x + shifts[i] })).filter(({ standing }) => standing), // rows come in from the side
      paddle: { x: paddle.x - paddle.width / 2, y: paddle.y, width: paddle.width, height: court.current.querySelector('.paddle').offsetHeight, tone: 'paper' },
      shards: shards.current,
      balls: others,
      radius,
      path: aims && now === 'playing' ? pathOf(game.current) : null,
    });
    const bar = court.current.querySelector('.paddle');
    bar.style.width = `${paddle.width}px`;
    bar.style.transform = `translateX(${paddle.x - paddle.width / 2}px)`;
    court.current.querySelector('.game-ball').style.transform = `translate(${red.x - radius}px, ${red.y - radius}px)`;
  };

  const onFrame = (time, seconds) => {
    if (time < 1) return;
    if (!game.current) setUp();
    const now = game.current;
    const { paddle, width, height } = now;
    if (now.phase === 'playing' && (time < OPEN[0] || time > OPEN[1])) now.phase = 'lost'; // scrolled away
    paddle.x = clamp(paddle.x + keys.current * width * 0.9 * seconds, paddle.width / 2, width - paddle.width / 2);

    const events = playOn(now, seconds);
    for (const { brick, power, undone, ...from } of events) {
      if (brick !== undefined) {
        gsap.set(bricks()[brick], { opacity: 0 });
        shards.current.push(...shatter(now.bricks[brick], from));
      }
      if (power || undone) setNews(NEWS[power ?? 'undone']);
    }
    const fallen = events.filter(({ brick }) => brick !== undefined).length;
    if (fallen) setCleared((count) => count + fallen);
    if (shards.current.length) shards.current = moveShards(shards.current, seconds, height);
    if (now.phase === 'lost' || now.phase === 'won') {
      setPhase(now.phase);
      setNews('');
      setUp();
      gsap.to(bricks(), { opacity: 1, duration: 0.3, stagger: 0.015, overwrite: true });
    }
    draw(seconds);
  };

  useEffect(() => {
    const reset = () => {
      game.current = null;
      setPhase('ready');
    };
    window.addEventListener('resize', reset);
    return () => window.removeEventListener('resize', reset);
  }, []);

  const steer = ({ clientX }) => {
    if (game.current) game.current.paddle.x = clientX - court.current.getBoundingClientRect().left;
  };
  const onKey = (event) => {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    keys.current = event.type === 'keydown' ? direction : 0;
  };

  // Dark blocks turn over, one after the other, until they are the room of the game.
  const play = (timeline) => {
    timeline
      .fromTo('.tile', { rotationX: -92, rotationY: 34, scale: 0.6 }, { rotationX: 0, rotationY: 0, scale: 1, duration: 0.3, ease: 'power2.out', stagger: { amount: 0.42, grid: [TILES.down, TILES.across], from: 'end' } }, 1)
      .set('.stage', { backgroundColor: '#171615' }, 1.73)
      .set('.tiles', { autoAlpha: 0 }, 1.74)
      .from('.arcade-view', { ...HIDDEN, duration: 0.08 }, 1.66)
      .from('.skill-row:nth-child(odd)', { xPercent: -110, duration: 0.5, ease: 'power3.out', stagger: 0.1 }, 1.66)
      .from('.skill-row:nth-child(even)', { xPercent: 110, duration: 0.5, ease: 'power3.out', stagger: 0.1 }, 1.7)
      .from('.arcade-title', { ...HIDDEN, scale: 0.8, duration: 0.25 }, 2.05);
  };

  const message = {
    ready: 'Move to steer. Press to serve. The four darker skills help you.',
    playing: news,
    lost: `You cleared ${cleared} of ${ALL}. Press to serve again.`,
    won: 'You cleared the whole wall. Press to play again.',
  }[phase];

  return (
    <Scene id="arcade" className="arcade" wipes length={LENGTH} rest={2.45} turn={1.6} tone="dark" play={play} onFrame={onFrame} aria-labelledby="arcade-title">
      <div className="tiles" aria-hidden="true">
        {Array.from({ length: TILES.across * TILES.down }, (_, i) => <i key={i} className="tile" />)}
      </div>
      <div className="view arcade-view">
        <div ref={court} className={`court ${phase}`} onPointerMove={steer} onPointerDown={steer} onClick={onServe} onKeyDown={onKey} onKeyUp={onKey} onBlur={() => { keys.current = 0; }}>
          <canvas ref={canvas} className="court-depth" aria-hidden="true" />
          <div className="skill-wall">
            {skills.map(({ area, items }, row) => (
              <ul key={area} className="skill-row" aria-label={area}>
                {items.map((skill) => (
                  <li key={skill} className="brick" data-power={POWERS[skill]} data-tone={POWERS[skill] ? 'wood' : ['paper', 'sand'][row % 2]}>{skill}</li>
                ))}
              </ul>
            ))}
          </div>
          <div className="arcade-title">
            <h2 id="arcade-title" className="title">{story ? 'Your turn' : 'What I work with'}</h2>
            <p role="status">{message}</p>
            <button type="button" className="action">Serve</button>
          </div>
          <span className="paddle" />
          <i className="game-ball" data-dot="1.78 end" data-arc="0.1" />
        </div>
        <div className="arcade-foot">
          <p className="narration">Now it’s a ball, and you have the paddle.</p>
          <ProjectText project={projects.arcade} />
        </div>
      </div>
    </Scene>
  );
}
