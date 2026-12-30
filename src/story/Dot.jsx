import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import { dot, follow } from './conductor.js';
import { blend, clamp, locate, tailOf } from './track.js';

const TAIL = 110; // milliseconds that the tail reaches back

function boxOf({ anchor, radius, ring, live }) {
  if (live) [radius, ring] = [anchor.style.borderRadius || radius, Number(anchor.dataset.ring ?? 0)];
  let { left, top, width, height } = anchor.getBoundingClientRect();
  const [x, y] = [left + width / 2, top + height / 2];
  const whole = Math.max(width, height);
  if (radius === '50%') [width, height] = [whole, whole]; // a ball looks round from every side, also on something that tilts
  const size = parseFloat(radius);
  const round = Math.min(radius.endsWith('%') ? (size / 100) * width : size, width / 2, height / 2);
  return { x, y, width, height, round, rim: ring ? ring * width : whole / 2 };
}

/**
 * The red dot. Elements with a `data-dot="start end"` attribute are its stops: from `start` to `end`, in scene time,
 * the dot takes their exact place, size, corners and colour. An end of "end" is when the next scene arrives.
 * Between two stops the dot flies, `data-arc` screens high, or drops if the second has `data-fall`.
 * At a stop with `data-ring` it opens into a ring, whose rim is that part of its width. A stop with `data-live` can
 * change its corners and its ring while it holds the dot. At a stop with `data-ghost` the dot cannot be seen, because
 * the scene draws it itself.
 */
export default function Dot() {
  const element = useRef(null);
  const tail = useRef(null);

  useEffect(() => {
    const { style } = element.current;
    let last = null;
    let stretch = 0;
    let places = [];

    return follow((position, stops, elapsed) => {
      if (!stops.length) return;
      const { from, to, t } = locate(stops, position);
      const [a, b] = [stops[from], stops[to]];
      const box = from === to ? boxOf(a) : blend(boxOf(a), boxOf(b), t, b.arc, b.fall);
      const color = from === to ? a.color : gsap.utils.interpolate(a.color, b.color, t);
      const isHidden = from === to && a.ghost;

      // A ball stretches in the direction it flies. Bars and squares keep their shape.
      const [dx, dy] = last ? [box.x - last.x, box.y - last.y] : [0, 0];
      const speed = Math.hypot(dx, dy) / elapsed;
      const isBall = box.round > Math.max(box.width, box.height) * 0.47;
      const goal = isBall && from !== to ? clamp((speed - 0.6) * 0.12, 0, 0.35) : 0;
      stretch += (goal - stretch) * Math.min(1, elapsed / 60);
      const lean = Math.atan2(dy, dx);
      last = box;
      Object.assign(dot, box);

      const isSolid = box.rim >= Math.max(box.width, box.height) / 2 - 0.5;
      style.opacity = isHidden ? 0 : 1;
      style.width = `${box.width}px`;
      style.height = `${box.height}px`;
      style.borderRadius = `${box.round}px`;
      style.backgroundColor = isSolid ? color : 'transparent';
      style.boxShadow = isSolid ? 'none' : `inset 0 0 0 ${box.rim}px ${color}`;
      style.transform = `translate(${box.x - box.width / 2}px, ${box.y - box.height / 2}px)${
        stretch > 0.01 ? ` rotate(${lean}rad) scale(${1 + stretch}, ${1 - stretch * 0.6})` : ''
      }`;

      // A dot that jumps, for example after a link, has no tail.
      const now = performance.now();
      if (isHidden || !isBall || !isSolid || speed > 14) places = [];
      else places.push({ x: box.x, y: box.y, time: now });
      places = places.filter(({ time }) => now - time < TAIL);
      const outline = tailOf(places, (box.width / 2) * 0.86);
      tail.current.setAttribute('d', outline ? `M${outline.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z` : '');
      if (outline) tail.current.style.fill = color;
    });
  }, []);

  return (
    <>
      <svg className="dot-tail" aria-hidden="true"><path ref={tail} /></svg>
      <div ref={element} className="dot" aria-hidden="true" />
    </>
  );
}
