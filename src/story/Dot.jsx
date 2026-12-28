import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import { follow } from './conductor.js';
import { blend, clamp, locate } from './track.js';

function boxOf({ anchor, radius }) {
  const { left, top, width, height } = anchor.getBoundingClientRect();
  const size = parseFloat(radius);
  const round = Math.min(radius.endsWith('%') ? (size / 100) * width : size, width / 2, height / 2);
  return { x: left + width / 2, y: top + height / 2, width, height, round };
}

/**
 * The red dot. Elements with a `data-dot="start end"` attribute are its stops: from `start` to `end`, in scene time,
 * the dot takes their exact place, size, corners and colour. An end of "end" is when the next scene arrives.
 * Between two stops the dot flies, `data-arc` screens high, or drops if the second has `data-fall`.
 */
export default function Dot() {
  const element = useRef(null);

  useEffect(() => {
    const { style } = element.current;
    let last = null;
    let stretch = 0;

    return follow((position, stops, elapsed) => {
      if (!stops.length) return;
      const { from, to, t } = locate(stops, position);
      const [a, b] = [stops[from], stops[to]];
      const box = from === to ? boxOf(a) : blend(boxOf(a), boxOf(b), t, b.arc, b.fall);

      // A ball stretches in the direction it flies. Bars and squares keep their shape.
      const [dx, dy] = last ? [box.x - last.x, box.y - last.y] : [0, 0];
      const isBall = box.round > Math.max(box.width, box.height) * 0.47;
      const goal = isBall && from !== to ? clamp((Math.hypot(dx, dy) / elapsed - 0.6) * 0.12, 0, 0.35) : 0;
      stretch += (goal - stretch) * Math.min(1, elapsed / 60);
      const lean = Math.atan2(dy, dx);
      last = box;

      style.width = `${box.width}px`;
      style.height = `${box.height}px`;
      style.borderRadius = `${box.round}px`;
      style.backgroundColor = from === to ? a.color : gsap.utils.interpolate(a.color, b.color, t);
      style.transform = `translate(${box.x - box.width / 2}px, ${box.y - box.height / 2}px)${
        stretch > 0.01 ? ` rotate(${lean}rad) scale(${1 + stretch}, ${1 - stretch * 0.6})` : ''
      }`;
    });
  }, []);

  return <div ref={element} className="dot" aria-hidden="true" />;
}
