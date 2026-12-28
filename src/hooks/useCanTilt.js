import { useSyncExternalStore } from 'react';

const query = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
const subscribe = (notify) => {
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const hasWebGL = (() => {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
})();

/** True where the 3D portrait makes sense: a mouse, WebGL, and no request for less motion. */
export const useCanTilt = () => useSyncExternalStore(subscribe, () => query.matches) && hasWebGL;
