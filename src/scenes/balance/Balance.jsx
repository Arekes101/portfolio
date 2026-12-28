import gsap from 'gsap';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import ProjectText from '../../components/ProjectText.jsx';
import { projects } from '../../content.js';
import Scene from '../../story/Scene.jsx';
import { clamp, HIDDEN, lerp, ramp, smooth } from '../../story/track.js';
import { isStory, usePortrait } from '../../story/useStory.js';
import { advise, heightAt, HOLDINGS, PEAKS, roll, wholeShares, withShare } from './drift.js';
import './balance.css';

const TARGETS = HOLDINGS.map(({ target }) => target);
/** What the market does while you scroll: scene time and the share of each holding. */
const MARKET = [
  [1, TARGETS],
  [1.35, [43, 40, 17]],
  [1.85, [40, 22, 38]],
  [2.2, [40, 22, 38]],
  [2.6, TARGETS],
];
/** `level` is where the level line is, `point` how far the ground rises for each point above the target. Both are parts of its height. */
const WIDE = { level: 0.44, point: 0.0095 };
const TALL = { level: 0.38, point: 0.0095 };

function marketAt(time) {
  const next = MARKET.findIndex(([at]) => at > time);
  if (next === 0) return TARGETS;
  if (next < 0) return MARKET.at(-1)[1];
  const [[from, before], [to, after]] = [MARKET[next - 1], MARKET[next]];
  return before.map((share, i) => lerp(share, after[i], smooth(ramp(time, from, to))));
}

export default function Balance() {
  const { level: levelLine, point } = usePortrait() ? TALL : WIDE;
  const land = useRef(null);
  const state = useRef({ shares: [...TARGETS], ball: { x: 0.24, speed: 0.12 }, touched: false });
  const [shares, setShares] = useState(TARGETS);

  /** Draws the ground, its handles and the ball. */
  const draw = () => {
    const { shares: now, ball } = state.current;
    const { clientWidth: width, clientHeight: height } = land.current;
    const heights = now.map((share, i) => (share - TARGETS[i]) * point * height);
    const level = height * levelLine;

    const points = [[0, 0], ...PEAKS.map((x, i) => [x * width, heights[i]]), [width, 0]].map(([x, rise]) => [x, level - rise]);
    const curve = points.slice(1).map(([x, y], i) => {
      const [x0, y0] = points[i];
      return `C${lerp(x0, x, 1 / 3)} ${y0} ${lerp(x0, x, 2 / 3)} ${y} ${x} ${y}`;
    });
    land.current.querySelector('.ground path').setAttribute('d', `M0 ${level}${curve.join('')}V${height}H0Z`);
    land.current.querySelectorAll('.handle').forEach((handle, i) => {
      handle.style.transform = `translate(${PEAKS[i] * width}px, ${level - heights[i]}px)`;
    });

    // The ball touches the ground with its side on a slope, not with its lowest point.
    const rolling = land.current.querySelector('.rolling');
    const radius = rolling.offsetWidth / 2;
    const slope = (heightAt(heights, ball.x + 0.004) - heightAt(heights, ball.x - 0.004)) / (0.008 * width);
    const steep = Math.hypot(1, slope);
    const x = ball.x * width - (radius * slope) / steep;
    const y = level - heightAt(heights, ball.x) - radius / steep;
    rolling.style.transform = `translate(${x - radius}px, ${y - radius}px)`;
    return { heights, width };
  };

  const show = () => {
    const whole = wholeShares(state.current.shares);
    setShares((last) => (last.every((share, i) => share === whole[i]) ? last : whole));
  };

  const onFrame = (time, seconds) => {
    const now = state.current;
    if (time < 0.9) now.touched = false;
    if (!now.touched) now.shares = marketAt(time);
    const { heights, width } = draw();
    now.ball = roll(now.ball, heights, seconds, width);
    show();
  };

  // Without the story nothing calls onFrame, so changes draw themselves.
  const changed = () => {
    if (!isStory()) draw();
    show();
  };
  const redraw = useEffectEvent(draw);
  useEffect(() => {
    const onResize = () => redraw();
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const steady = shares.every((share, i) => advise(share, TARGETS[i]) === 'Hold');

  const change = (index, share) => {
    gsap.killTweensOf(state.current.shares);
    state.current.touched = true;
    state.current.shares = withShare(state.current.shares, index, share);
    changed();
  };
  const drag = (index) => (event) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const { top, height } = land.current.getBoundingClientRect();
    const rise = (top + height * levelLine - event.clientY) / (point * height);
    change(index, clamp(TARGETS[index] + rise, 2, TARGETS[index] + 24));
  };
  const nudge = (index) => (event) => {
    const by = { ArrowUp: 2, ArrowRight: 2, ArrowDown: -2, ArrowLeft: -2 }[event.key];
    if (!by) return;
    event.preventDefault();
    change(index, state.current.shares[index] + by);
  };
  const rebalance = () => {
    if (steady) return;
    state.current.touched = true;
    state.current.shares = [...state.current.shares];
    gsap.to(state.current.shares, { endArray: TARGETS, duration: isStory() ? 1.4 : 0, ease: 'elastic.out(1, 0.5)', onUpdate: changed, onComplete: changed });
  };

  const play = (timeline) => {
    timeline
      .to('.crest', { scaleY: 0, duration: 0.35 }, 0.65)
      .from('.balance-more', { ...HIDDEN, y: 30, duration: 0.25 }, 1.9);
  };

  return (
    <Scene id="balance" className="balance" length={4} rest={2.85} tone="light" play={play} onFrame={onFrame} aria-labelledby="balance-title">
      <svg className="crest" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 100V60C125 60 125 0 250 0S375 70 500 70 625 20 750 20 875 60 1000 60V100Z" />
      </svg>
      <div className="view balance-view">
        <div className="balance-words">
          <h2 id="balance-title" className="title">Markets move. The plan doesn’t</h2>
          <ProjectText project={projects.balance} className="balance-more" />
        </div>

        <div ref={land} className="land">
          <svg className="ground" aria-hidden="true"><path /></svg>
          <i className="rolling" data-dot="1.05 end" data-arc="0.12" />
          {HOLDINGS.map(({ name, target }, i) => (
            <button
              key={name}
              type="button"
              role="slider"
              className="handle"
              aria-label={`${name}, share of the portfolio`}
              aria-orientation="vertical"
              aria-valuemin={2}
              aria-valuemax={90}
              aria-valuenow={shares[i]}
              aria-valuetext={`${shares[i]}%, target ${target}%: ${advise(shares[i], target)}`}
              onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
              onPointerMove={drag(i)}
              onKeyDown={nudge(i)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l5 6H7zM12 21l-5-6h10z" /></svg>
            </button>
          ))}
          <dl className="holdings">
            {HOLDINGS.map(({ name, target }, i) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd className="share">{shares[i]}%</dd>
                <dd><span>{advise(shares[i], target)},</span> target {target}%</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="balance-foot">
          <p className="narration">Now it’s trying to stay level.</p>
          <p className="balance-try">
            <span>{steady ? 'Drag a handle to move the market.' : 'Something has drifted too far.'}</span>
            <button type="button" className="action" onClick={rebalance} aria-disabled={steady}>Rebalance</button>
          </p>
        </div>
      </div>
    </Scene>
  );
}
