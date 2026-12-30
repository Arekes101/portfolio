import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import ProjectText from '../../components/ProjectText.jsx';
import { projects } from '../../content.js';
import Scene from '../../story/Scene.jsx';
import { HIDDEN } from '../../story/track.js';
import { isStory } from '../../story/useStory.js';
import './payment.css';

const START = 2000;
const AMOUNT = 500;
const LENGTH = 5;
const ARRIVAL = 2.32; // scene time when the coin crosses the middle
const rupees = new Intl.NumberFormat('en-IN');

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export default function Payment() {
  const stage = useRef(null);
  const [paid, setPaid] = useState(() => (isStory() ? 0 : 1)); // payments that have arrived
  const [repeats, setRepeats] = useState(() => (isStory() ? 0 : 1)); // repeats that were ignored
  const [lost, setLost] = useState(() => !isStory());
  const counts = useRef({ paid: isStory() ? 0 : 1 });
  const touched = useRef(false);

  // Both balances roll to their new amount together.
  useEffect(() => {
    const tween = gsap.to(counts.current, {
      paid,
      duration: isStory() ? 0.45 : 0,
      ease: 'power2.out',
      onUpdate: () => {
        const moved = Math.round((counts.current.paid * AMOUNT) / 10) * 10;
        stage.current.querySelector('.sender .payment-sum').textContent = rupees.format(START - moved);
        stage.current.querySelector('.receiver .payment-sum').textContent = rupees.format(moved);
      },
    });
    return () => tween.kill();
  }, [paid]);

  /** Sends a coin from the sender towards the receiver. A repeat bounces off the middle. */
  const throwCoin = (isRepeat) => {
    if (!isStory()) {
      if (isRepeat) setRepeats((count) => count + 1);
      else setPaid((count) => count + 1);
      return;
    }
    const [from, to] = ['.sender .slot', '.receiver .slot'].map((slot) => stage.current.querySelector(slot).getBoundingClientRect());
    const view = stage.current.getBoundingClientRect();
    const coin = document.createElement('i');
    coin.className = isRepeat ? 'coin repeat' : 'coin';
    coin.style.cssText = `left:${from.left - view.left}px;top:${from.top - view.top}px;width:${from.width}px;height:${from.height}px`;
    stage.current.append(coin);
    const [x, y] = [to.left - from.left, to.top - from.top];
    const flight = gsap.timeline({ onComplete: () => coin.remove() });
    if (isRepeat) {
      flight
        .to(coin, { x: x * 0.42, y: y * 0.42, duration: 0.32, ease: 'power1.in' })
        .call(() => setRepeats((count) => count + 1))
        .fromTo('.guard', { opacity: 1 }, { opacity: 0, duration: 0.5 }, '<')
        .to(coin, { x: x * 0.12, y: y * 0.12, duration: 0.5, ease: 'power2.out' }, '<')
        .to(coin, { opacity: 0, duration: 0.3 }, '<0.2');
    } else {
      flight.to(coin, { x, y, duration: 0.7, ease: 'power1.inOut' }).call(() => setPaid((count) => count + 1), null, 0.36);
    }
  };

  // The two halves are the doors of a vault. They swing shut in front of you, and later they open inwards. On a phone one
  // hangs above the other, so they turn around their outer edges there too.
  const play = (timeline, { portrait }) => {
    const [axis, side] = portrait ? ['rotationX', 1] : ['rotationY', -1];
    const [open, shut, inwards] = [90, 0, -90].map((angle) => angle * side);
    const swing = { duration: 0.64, ease: 'power2.inOut' };
    timeline
      .fromTo('.sender', { [axis]: open }, { [axis]: shut, ...swing }, 1)
      .fromTo('.receiver', { [axis]: -open }, { [axis]: shut, ...swing }, 1)
      .fromTo('.door-shade', { opacity: 0.55 }, { opacity: 0, ...swing }, 1)
      .to('.sender', { [axis]: inwards, ...swing, duration: 0.8 }, LENGTH - 0.92)
      .to('.receiver', { [axis]: -inwards, ...swing, duration: 0.8 }, LENGTH - 0.92)
      .to('.door-shade', { opacity: 0.55, ...swing, duration: 0.8 }, LENGTH - 0.92)
      .from('.receiver .title', { ...HIDDEN, y: 40, duration: 0.2 }, 2.95)
      .from('.payment-more', { ...HIDDEN, y: 30, duration: 0.25 }, 3)
      .from('.payment-buttons', { ...HIDDEN, y: 30, duration: 0.25 }, 3);
  };

  const story = useRef({ paid: 0, lost: false, repeated: false });
  const onTime = (time) => {
    if (touched.current) {
      if (time < 1) touched.current = false;
      return;
    }
    const now = { paid: time > ARRIVAL ? 1 : 0, lost: time > 2.55, repeated: time > 2.75 };
    const before = story.current;
    if (now.paid !== before.paid) setPaid(now.paid);
    if (now.lost !== before.lost) setLost(now.lost);
    if (now.repeated && !before.repeated && time < LENGTH - 0.1) throwCoin(true);
    if (!now.repeated && before.repeated) setRepeats(0);
    story.current = now;
  };

  const left = START - paid * AMOUNT;
  const payNew = () => {
    touched.current = true;
    if (left <= 0) {
      setPaid(0);
      setRepeats(0);
      setLost(false);
      return;
    }
    setLost(false);
    setRepeats(0);
    throwCoin(false);
  };
  const sendAgain = () => {
    if (paid === 0) return;
    touched.current = true;
    throwCoin(true);
  };

  return (
    <Scene id="payment" className="payment" wipes leaves length={LENGTH} rest={3.6} turn={1.4} tone="split" play={play} onTime={onTime} aria-labelledby="payment-title">
      <div ref={stage} className="view payment-view">
        <h2 id="payment-title" className="sr-only">Sent twice, paid once</h2>
        <div className="half sender">
          <p className="title" aria-hidden="true">Sent twice</p>
          <div className="account">
            <p className="owner">You have</p>
            <p className="amount">
              <span className="payment-sum">{rupees.format(START)}</span> rupees
              <i className="slot" data-dot="1.62 2.08" data-arc="0.1" />
            </p>
            <p className="payment-note" role="status">
              {left <= 0 ? 'You have spent it all.' : lost ? 'No reply came back, so you send it again.' : ''}
            </p>
            <div className="payment-buttons">
              <button type="button" className="action" onClick={sendAgain} aria-disabled={paid === 0}>Send it again</button>
              <button type="button" className="action quiet" onClick={payNew}>{left <= 0 ? 'Start over' : `Pay another ${AMOUNT}`}</button>
            </div>
          </div>
          <p className="narration">Now it’s {AMOUNT} rupees.</p>
          <i className="door-shade" />
        </div>
        <div className="half receiver">
          <p className="title" aria-hidden="true">Paid once</p>
          <div className="account">
            <p className="owner">The shop has</p>
            <p className="amount">
              <span className="payment-sum">0</span> rupees
              <i className="slot" data-dot="2.5 end" data-arc="0.16" />
            </p>
            <p className="payment-note" role="status">
              {repeats > 0 ? `Already paid. ${plural(repeats, 'repeat')} ignored.` : ''}
            </p>
          </div>
          <ProjectText project={projects.payment} className="payment-more" />
          <i className="door-shade" />
        </div>
        <i className="guard" />
      </div>
    </Scene>
  );
}
