import { useImperativeHandle, useRef } from 'react';
import { catchUp, clamp, smooth, spring } from '../../story/track.js';
import Picture from './pictures.jsx';

const STEP = 360 / 7;
const LAMP = [0.55, 0.84]; // how much light comes from above, and how much from the front

/** How bright a side is that faces up by this many degrees. The one in front is 1. */
const lightOn = (angle) => {
  const [up, front] = [Math.sin((angle * Math.PI) / 180), Math.cos((angle * Math.PI) / 180)];
  return 1 + 0.5 * (up * LAMP[0] + front * LAMP[1] - LAMP[1]);
};
/** The same side of the drum, as near as possible to where the drum is now. */
const nearest = (side, now, count) => side + Math.round((now - side) / count) * count;

/**
 * A drum with a picture on each of its seven sides. `ref.current.turn` moves it towards a side on every frame. You can
 * also turn it by hand, and then `onTurn` tells which side is in front.
 */
export default function Drum({ ref, sides, onTurn }) {
  const room = useRef(null);
  const drum = useRef(null);
  const state = useRef({ at: 0, speed: 0, held: null, moved: 0, look: { x: 0, y: 0 }, goal: { x: 0, y: 0 }, drawn: '' });

  useImperativeHandle(ref, () => ({
    /** `side` can lie between two sides. `away` from 0 to 1 is how far the drum still has to come in. */
    turn(side, away, seconds) {
      const now = state.current;
      if (!now.held) Object.assign(now, spring(now, nearest(side, now.at, sides.length), seconds, 130, 17));
      const step = catchUp(seconds, 0.16);
      now.look.x += (now.goal.x - now.look.x) * step;
      now.look.y += (now.goal.y - now.look.y) * step;

      const angle = (now.at - away * 2.6) * STEP;
      const next = [angle, away, now.look.x, now.look.y].map((value) => value.toFixed(3)).join();
      if (next === now.drawn) return;
      now.drawn = next;
      const { style } = room.current;
      style.setProperty('--away', away.toFixed(4));
      style.setProperty('--turn', `${angle.toFixed(3)}deg`);
      style.setProperty('--look-x', now.look.x.toFixed(3));
      style.setProperty('--look-y', now.look.y.toFixed(3));
      drum.current.querySelectorAll('.side').forEach((element, i) => {
        const facing = ((((angle - i * STEP + 180) % 360) + 360) % 360) - 180;
        element.style.visibility = Math.abs(facing) > 95 ? 'hidden' : '';
        element.style.setProperty('--light', lightOn(facing).toFixed(3));
        // The layers of a picture stand up when it comes to the front, like in a pop-up book.
        element.style.setProperty('--open', (0.2 + 0.8 * smooth(clamp(1.15 - Math.abs(facing) / STEP))).toFixed(3));
      });
    },
  }), [sides.length]);

  const look = ({ clientX, clientY, pointerType, currentTarget }) => {
    const now = state.current;
    if (now.held) {
      const by = (now.held.y - clientY) / drum.current.offsetHeight;
      now.at = now.held.at + by;
      now.moved = Math.max(now.moved, Math.abs(now.held.y - clientY));
      return;
    }
    if (pointerType !== 'mouse') return;
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    now.goal = { x: clamp(((clientX - left) / width) * 2 - 1, -1, 1), y: clamp(((clientY - top) / height) * 2 - 1, -1, 1) };
  };
  const hold = ({ clientY, pointerType }) => {
    const now = state.current;
    now.moved = 0;
    // A finger scrolls the page, and that turns the drum as well.
    if (pointerType === 'mouse') Object.assign(now, { held: { y: clientY, at: now.at }, speed: 0 });
  };
  const letGo = () => {
    const now = state.current;
    if (!now.held) return;
    now.held = null;
    if (now.moved < 6) return;
    const side = Math.round(now.at);
    onTurn(((side % sides.length) + sides.length) % sides.length);
  };
  const leave = () => {
    state.current.goal = { x: 0, y: 0 };
    letGo();
  };
  const follow = (event) => {
    if (state.current.moved >= 6) event.preventDefault(); // it was a pull and not a press
  };

  return (
    <div ref={room} className="drum-room" aria-hidden="true" onPointerDown={hold} onPointerMove={look} onPointerUp={letGo} onPointerLeave={leave} onDragStart={(event) => event.preventDefault()}>
      <i className="drum-shadow" />
      <div ref={drum} className="drum">
        <i className="cap" />
        <i className="cap right" />
        {sides.map(({ key, scene, back }, i) => (
          <a key={key} className="side" href={`#${scene}`} tabIndex={-1} onClick={follow} style={{ '--side': i }}>
            <i className="side-back" style={{ background: back }} />
            <Picture of={key} />
          </a>
        ))}
      </div>
    </div>
  );
}
