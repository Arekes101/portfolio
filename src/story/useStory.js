import { useSyncExternalStore } from 'react';

function createMedia(condition) {
  const query = window.matchMedia(condition);
  const subscribe = (notify) => {
    query.addEventListener('change', notify);
    return () => query.removeEventListener('change', notify);
  };
  const matches = () => query.matches;
  return [matches, () => useSyncExternalStore(subscribe, matches)];
}

/** The same condition as in the style sheets: room for a stage, and no request for less motion. */
export const [isStory, useStory] = createMedia('(prefers-reduced-motion: no-preference) and (min-width: 340px) and (min-height: 480px)');

/** Taller than wide, like a phone. Scenes then show their words one after the other to save space. */
export const [isPortrait, usePortrait] = createMedia('(max-aspect-ratio: 1)');
