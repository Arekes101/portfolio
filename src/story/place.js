/**
 * Keeps the reader's place when the window changes its shape, for example when a phone is turned. Every scene gets
 * another height then, but a browser only remembers how many pixels it has scrolled.
 */
import { settle } from './conductor.js';
import { isStory } from './useStory.js';

const allScenes = () => [...document.querySelectorAll('.scene')];
const stageHeight = () => document.querySelector('.stage').offsetHeight;
/** Two windows with the same shape have the same scenes at the same places. */
const shapeNow = () => (isStory() ? `story ${stageHeight()}` : `still ${window.innerWidth}`);

/** Starts to watch the window. Returns a function that stops it. */
export function keepPlace() {
  let shape = shapeNow();
  let place = null; // the number of a scene, and the time in it, or the part of it that has passed in the still version
  let put = null; // where the page was scrolled to after the last change

  const note = () => {
    if (shapeNow() !== shape) return; // the page became shorter, and the browser scrolled by itself
    if (put !== null && Math.abs(window.scrollY - put) < 2) return; // the reader has not moved since the last change
    put = null;
    const stage = stageHeight();
    const scenes = allScenes().map((scene) => {
      const { top, height } = scene.getBoundingClientRect();
      const time = 1 - top / stage;
      return isStory() ? { time, hasCome: time >= Number(scene.dataset.turn) } : { part: -top / height, hasCome: top <= window.innerHeight / 2 };
    });
    const index = Math.max(0, scenes.findLastIndex(({ hasCome }) => hasCome));
    place = { index, ...scenes[index] };
  };

  const restore = () => {
    if (shapeNow() === shape) return;
    shape = shapeNow();
    const scene = allScenes()[place.index]; // it can be a new element, because the still version is another page
    const { time = Number(scene.style.getPropertyValue('--rest')), part = 0 } = place;
    const { top, height } = scene.getBoundingClientRect();
    window.scrollTo(0, top + window.scrollY + (isStory() ? (time - 1) * stageHeight() : part * height));
    put = window.scrollY;
    settle();
  };

  // The scenes change with the media queries, which the browser looks at right after this event.
  const wait = () => requestAnimationFrame(restore);
  note();
  window.addEventListener('scroll', note, { passive: true });
  window.addEventListener('resize', wait);
  return () => {
    window.removeEventListener('scroll', note);
    window.removeEventListener('resize', wait);
  };
}
