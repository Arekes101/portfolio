import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import ProjectText from '../../components/ProjectText.jsx';
import { projects, skills } from '../../content.js';
import Scene from '../../story/Scene.jsx';
import { clamp, HIDDEN } from '../../story/track.js';
import { useStory } from '../../story/useStory.js';
import { createGame, play as playOn, serve } from './bricks.js';
import './arcade.css';

const ALL = skills.flatMap(({ items }) => items).length;

export default function Arcade() {
  const story = useStory();
  const court = useRef(null);
  const game = useRef(null);
  const keys = useRef(0);
  const [phase, setPhase] = useState('ready');
  const [cleared, setCleared] = useState(0);

  const bricks = () => [...court.current.querySelectorAll('.brick')];

  /** Reads where the bricks and the paddle are. The layout is the level. */
  const setUp = () => {
    const outer = court.current.getBoundingClientRect();
    const paddle = court.current.querySelector('.paddle');
    const x = game.current?.paddle.x ?? outer.width / 2;
    game.current = createGame({
      width: outer.width,
      height: outer.height,
      radius: court.current.querySelector('.game-ball').offsetWidth / 2,
      speed: Math.hypot(outer.width, outer.height) * 0.52,
      paddle: { x, y: paddle.offsetTop, width: paddle.offsetWidth },
      bricks: bricks().map((brick) => {
        const row = brick.parentElement;
        return { x: row.offsetLeft + brick.offsetLeft, y: row.offsetTop + brick.offsetTop, width: brick.offsetWidth, height: brick.offsetHeight };
      }),
    });
  };

  const rebuild = () => gsap.to(bricks(), { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.4)', stagger: 0.012, overwrite: true });

  const onServe = () => {
    if (game.current?.phase === 'playing') return;
    setUp();
    rebuild();
    setCleared(0);
    serve(game.current);
    setPhase('playing');
  };

  const onFrame = (time, seconds) => {
    if (!game.current) setUp();
    const now = game.current;
    const { paddle, width } = now;
    if (now.phase === 'playing' && (time < 0.7 || time > 2.7)) now.phase = 'lost'; // scrolled away
    paddle.x = clamp(paddle.x + keys.current * width * 0.9 * seconds, paddle.width / 2, width - paddle.width / 2);

    const fallen = playOn(now, seconds);
    for (const index of fallen) {
      const brick = bricks()[index];
      gsap.to(brick, { y: 160, rotation: gsap.utils.random(-30, 30), opacity: 0, duration: 0.6, ease: 'power1.in', overwrite: true });
    }
    if (fallen.length) setCleared((count) => count + fallen.length);
    if (now.phase === 'lost' || now.phase === 'won') {
      setPhase(now.phase);
      setUp();
      rebuild();
    }

    court.current.querySelector('.paddle').style.transform = `translateX(${paddle.x - paddle.width / 2}px)`;
    const { ball, radius } = game.current;
    court.current.querySelector('.game-ball').style.transform = `translate(${ball.x - radius}px, ${ball.y - radius}px)`;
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

  const play = (timeline) => {
    timeline
      .from('.skill-row:nth-child(odd)', { xPercent: -110, duration: 0.55, ease: 'power3.out', stagger: 0.1 }, 0.45)
      .from('.skill-row:nth-child(even)', { xPercent: 110, duration: 0.55, ease: 'power3.out', stagger: 0.1 }, 0.5)
      .from('.arcade-title', { ...HIDDEN, scale: 0.8, duration: 0.3 }, 0.95);
  };

  const message = {
    ready: 'Move to steer. Press to serve.',
    playing: '',
    lost: `You cleared ${cleared} of ${ALL}. Press to serve again.`,
    won: 'You cleared the whole wall. Press to play again.',
  }[phase];

  return (
    <Scene id="arcade" className="arcade" length={3.5} rest={1.6} tone="dark" play={play} onFrame={onFrame} aria-labelledby="arcade-title">
      <div className="view arcade-view">
        <div ref={court} className={`court ${phase}`} onPointerMove={steer} onPointerDown={steer} onClick={onServe} onKeyDown={onKey} onKeyUp={onKey} onBlur={() => { keys.current = 0; }}>
          <div className="skill-wall">
            {skills.map(({ area, items }) => (
              <ul key={area} className="skill-row" aria-label={area}>
                {items.map((skill) => <li key={skill} className="brick">{skill}</li>)}
              </ul>
            ))}
          </div>
          <div className="arcade-title">
            <h2 id="arcade-title" className="title">{story ? 'Your turn' : 'What I work with'}</h2>
            <p role="status">{message}</p>
            <button type="button" className="action">Serve</button>
          </div>
          <span className="paddle" />
          <i className="game-ball" data-dot="1.05 end" data-arc="0.1" />
        </div>
        <div className="arcade-foot">
          <p className="narration">Now it’s a ball, and you have the paddle.</p>
          <ProjectText project={projects.arcade} />
        </div>
      </div>
    </Scene>
  );
}
