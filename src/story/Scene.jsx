import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';
import { addScene, slipOf } from './conductor.js';
import { clamp } from './track.js';
import { usePortrait, useStory } from './useStory.js';

gsap.registerPlugin(useGSAP);

/**
 * One chapter of the page.
 * `play` adds animations to a timeline whose clock is the scene's time (see conductor.js), so a position of 1.5
 * means half a screen after the scene has filled the window. `onTime` gets the same clock whenever it moves, and
 * `onFrame` on every frame. All three are read once, when the scene is set up. `rest` is the moment when everything is
 * there. A link to the scene leads to it.
 *
 * A scene normally slides over the one before it. There are two other ways to change scenes, and in both the two stages
 * lie on top of each other for one screen: from time 1 to 2 of the scene that comes, which `wipes`. Either it uncovers
 * itself, or the scene before it `leaves`: that one then lies on top and has to be gone by the end of its length.
 * `turn` is the moment when the scene has reached the top of the window, where the menu is.
 */
export default function Scene({
  id, className = '', length = 2, rest = length - 1.1, wipes = false, leaves = false, turn = wipes ? 1.5 : 1, tone, play, onTime, onFrame, children, ...props
}) {
  const root = useRef(null);
  const story = useStory();
  const portrait = usePortrait();

  // While two scenes lie on top of each other, the pointer belongs to the one that you see most of. What leaves on top
  // must stay in place until it is gone. It is not hidden with `visibility`, for the same reason as in track.js.
  const place = (stage, time) => {
    const [isComing, isLeaving, isGone] = [wipes && time < turn, leaves && time > length - 1, leaves && time >= length];
    Object.assign(stage.style, {
      pointerEvents: isComing || isLeaving ? 'none' : '',
      translate: isLeaving && !isGone ? `0 ${slipOf(stage)}px` : '',
      opacity: isGone ? 0 : '',
    });
  };

  useGSAP(
    () => {
      if (!story) return undefined;
      const stage = root.current.lastElementChild;
      const timeline = gsap.timeline({ paused: true, defaults: { ease: 'none', duration: 0.5 } });
      // GSAP notes how things are when it first moves them. That has to be now, while all of it is there to be pressed.
      stage.removeAttribute('style');
      stage.classList.add('unplayed');
      play?.(timeline, { portrait });
      timeline.set({}, {}, length); // makes the timeline as long as the scene
      timeline.progress(1).progress(0);
      stage.classList.remove('unplayed');
      return addScene({
        element: root.current,
        rest,
        update: (time) => {
          timeline.time(clamp(time, 0, length));
          onTime?.(time);
          place(stage, time);
        },
        frame: onFrame,
      });
    },
    { scope: root, dependencies: [story, portrait], revertOnUpdate: true },
  );

  return (
    <section
      ref={root}
      className={`scene ${wipes ? 'wipes' : ''} ${leaves ? 'leaves' : ''} ${className}`}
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
