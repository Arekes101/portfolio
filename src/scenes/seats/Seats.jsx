import gsap from 'gsap';
import { useCallback, useEffect, useRef, useState } from 'react';
import ProjectText from '../../components/ProjectText.jsx';
import { projects } from '../../content.js';
import Scene from '../../story/Scene.jsx';
import { HIDDEN, ramp } from '../../story/track.js';
import { isStory } from '../../story/useStory.js';
import { CROWD, drawLot, personAt } from './crowd.js';
import './seats.css';

const ROWS = [...'ABCDEFG'];
const COLUMNS = 9;
const OURS = 'D5';
const seats = ROWS.flatMap((row) => Array.from({ length: COLUMNS }, (_, i) => `${row}${i + 1}`));

const RUSH = [0.8, 2.5]; // scene time in which 100 people run for the seat

export default function Seats() {
  const canvas = useRef(null);
  const house = useRef(null);
  const run = useRef(null);
  const [booked, setBooked] = useState([]);
  const [focus, setFocus] = useState(OURS);
  const [result, setResult] = useState('');

  /** Draws the crowd around a seat. */
  const draw = useCallback((seat, progress) => {
    const context = canvas.current.getContext('2d');
    const { width, height, left, top } = canvas.current.getBoundingClientRect();
    const density = Math.min(2, window.devicePixelRatio);
    if (canvas.current.width !== Math.round(width * density)) {
      canvas.current.width = Math.round(width * density);
      canvas.current.height = Math.round(height * density);
    }
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, width, height);
    if (progress <= 0 || progress >= 1) return;

    const place = house.current.querySelector(`[data-seat="${seat}"]`).getBoundingClientRect();
    const [x, y] = [place.left + place.width / 2 - left, place.top + place.height / 2 - top];
    const scale = Math.max(1, place.width / 44);
    const reach = Math.hypot(width, height) / scale;
    context.fillStyle = '#fff6f2';
    for (let person = 0; person < CROWD; person += 1) {
      const at = personAt(person, progress, reach);
      context.globalAlpha = at.alpha;
      context.beginPath();
      context.arc(x + at.x * scale, y + at.y * scale, 4.2 * scale, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }, []);

  const play = (timeline, { portrait }) => {
    if (portrait) timeline.to('.narration', { ...HIDDEN, duration: 0.12 }, 1.8);
    timeline
      .from('.seat-row', { y: (i) => 60 + i * 55, duration: 0.95, ease: 'power2.out' }, 0.15)
      .from('.seats-result', { ...HIDDEN, yPercent: 60, duration: 0.14, ease: 'back.out(2)' }, 1.8)
      .to('.seats-claim', { opacity: 0.5, duration: 0.14 }, 1.8)
      .from('.seats-more', { ...HIDDEN, y: 30, duration: 0.25 }, 1.95);
  };
  const onTime = (time) => {
    if (run.current?.isActive()) return;
    const progress = ramp(time, ...RUSH);
    draw(OURS, progress);
  };

  useEffect(() => () => run.current?.kill(), []);

  const book = (seat) => {
    setFocus(seat);
    if (seat === OURS || booked.includes(seat)) {
      setResult(`${seat} is already booked. Nobody can take it twice.`);
      return;
    }
    if (run.current?.isActive()) return;
    const winner = drawLot();
    const settle = () => {
      setBooked((taken) => [...taken, seat]);
      setResult(`Person ${winner} got ${seat}. The other 99 were turned away.`);
    };
    if (!isStory()) {
      settle();
      return;
    }
    setResult(`100 people are after ${seat}.`);
    const rush = { progress: 0 };
    run.current = gsap
      .timeline()
      .to(rush, { progress: 1, duration: 2.6, ease: 'none', onUpdate: () => draw(seat, rush.progress) })
      .call(settle, null, 1.5);
  };

  /** The seats are one stop for the Tab key, and arrow keys move between them. */
  const move = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLUMNS, ArrowUp: -COLUMNS }[event.key];
    const next = seats[seats.indexOf(focus) + step];
    if (!next) return;
    event.preventDefault();
    setFocus(next);
    house.current.querySelector(`[data-seat="${next}"]`).focus();
  };

  return (
    <Scene id="seats" className="seats" length={4} rest={2.7} tone="dark" play={play} onTime={onTime} aria-labelledby="seats-title">
      <div className="view seats-view">
        <div className="seats-words">
          <h2 id="seats-title" className="title">
            <span className="seats-claim">100 people want seat {OURS}</span>{' '}
            <span className="seats-result">One gets it</span>
          </h2>
          <ProjectText project={projects.seats} className="seats-more" />
        </div>

        <div className="seats-map">
          <div ref={house} className="house" role="group" aria-label="Seats" onKeyDown={move}>
            {ROWS.map((row, i) => (
              <div key={row} className="seat-row" data-depth={i / (ROWS.length - 1)}>
                {seats.filter((seat) => seat.startsWith(row)).map((seat, i) => {
                  const taken = seat === OURS || booked.includes(seat);
                  return (
                    <button
                      key={seat}
                      type="button"
                      className={booked.includes(seat) ? 'seat taken' : 'seat'}
                      style={{ '--from-middle': Math.abs(i - (COLUMNS - 1) / 2) }}
                      data-seat={seat}
                      tabIndex={seat === focus ? 0 : -1}
                      aria-label={`Seat ${seat}${taken ? ', booked' : ''}`}
                      onClick={() => book(seat)}
                    >
                      {seat === OURS && (
                        <>
                          <i className="first-in-line" data-dot="1.05 1.62" data-arc="0" />
                          <i className="our-seat" data-dot="1.79 end" data-arc="0.05" />
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <p className="seats-status" role="status">{result || 'Pick another seat and 100 people will try for it.'}</p>
        </div>

        <p className="narration seats-narration">Here the dot is someone booking a seat.</p>
        <canvas ref={canvas} className="crowd" aria-hidden="true" />
      </div>
    </Scene>
  );
}
