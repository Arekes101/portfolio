import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { remeasure } from '../story/conductor.js';

/**
 * A 3D model for a scene. The code for it is large, so it is only fetched when the scene calls `wake.current()`, which
 * it does when it comes near. `create` gets it and builds the model. Where that fails, for example without WebGL, the
 * scene keeps its flat picture.
 */
export function useModel(story, create) {
  const model = useRef(null);
  const wake = useRef(() => {});
  const [isReady, setReady] = useState(false);
  const build = useEffectEvent(create);

  useEffect(() => {
    if (!story) return undefined;
    let made = null;
    let isAsked = false;
    let isGone = false;
    wake.current = async () => {
      if (isAsked) return;
      isAsked = true;
      try {
        made = await build();
        await made.world.warmUp();
        if (isGone) return;
        model.current = made;
        setReady(true);
      } catch (error) {
        console.warn('This scene stays flat.', error);
      }
    };
    return () => {
      isGone = true;
      wake.current = () => {};
      model.current = null;
      setReady(false);
      made?.world.dispose();
    };
  }, [story]);

  useEffect(remeasure, [isReady]); // the dot's stops may have changed
  return { model, wake, isReady };
}

/** Phones get smaller shadows, which nobody can see there. */
export const shadowDetail = () => (window.matchMedia('(pointer: coarse)').matches ? 1024 : 2048);
