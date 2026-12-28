import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';
import { addScene } from './conductor.js';
import { clamp } from './track.js';
import { usePortrait, useStory } from './useStory.js';

gsap.registerPlugin(useGSAP);

/**
 * One chapter of the page.
 * `play` adds animations to a timeline whose clock is the scene's time (see conductor.js), so a position of 1.5
 * means half a screen after the scene has filled the window. `onTime` gets the same clock whenever it moves, and
 * `onFrame` on every frame. All three are read once, when the scene is set up. `rest` is the moment when everything is
 * there. A link to the scene leads to it.
 * `turn` is the moment when the scene has reached the top of the window, where the menu is.
 */
export default function Scene({ id, className = '', length = 2, rest = length - 1.1, wipes = false, turn = wipes ? 1.5 : 1, tone, play, onTime, onFrame, children, ...props }) {
  const root = useRef(null);
  const story = useStory();
  const portrait = usePortrait();

  useGSAP(
    () => {
      if (!story) return undefined;
      const timeline = gsap.timeline({ paused: true, defaults: { ease: 'none', duration: 0.5 } });
      play?.(timeline, { portrait });
      timeline.set({}, {}, length); // makes the timeline as long as the scene
      return addScene({
        element: root.current,
        rest,
        update: (time) => {
          timeline.time(clamp(time, 0, length));
          onTime?.(time);
        },
        frame: onFrame,
      });
    },
    { scope: root, dependencies: [story, portrait], revertOnUpdate: true },
  );

  return (
    <section
      ref={root}
      className={`scene ${wipes ? 'wipes' : ''} ${className}`}
      style={{ '--length': length, '--rest': rest }}
      data-tone={tone}
      data-turn={turn}
      {...props}
    >
      <span id={id} className="entrance" />
      <div className="stage">{children}</div>
    </section>
  );
}
