/**
 * The page plays like a film and the scroll position is its clock. Each scene has its own time, counted in screens:
 *   0       its top edge appears at the bottom of the screen
 *   1       it fills the screen, and then stays there
 *   length  the next scene has covered it
 * The clock follows the scroll position with a short delay, which makes the steps of a mouse wheel smooth.
 */
import gsap from 'gsap';

const DELAY = 0.11; // seconds
const LONGEST_REPLAY = 1.1; // screens that are played after a jump

const scenes = new Set();
const followers = new Set();
let stops = [];
let screen = 1;
let position = 0;
let stale = true;

/** Where the red dot was drawn last, in the window. Dot.jsx writes it and scenes may look at it. */
export const dot = { x: 0, y: 0, width: 0, height: 0 };

/** Reads every size and place again, before the next frame. */
export const remeasure = () => {
  stale = true;
};

/** Goes on from the scroll position at once, without playing the way there. */
export const settle = () => {
  position = window.scrollY;
  stale = true;
};

function measure() {
  const stage = document.querySelector('.stage');
  if (!stage) return;
  stale = false;
  screen = stage.offsetHeight;
  stops = [];
  for (const scene of scenes) {
    scene.top = scene.element.getBoundingClientRect().top + window.scrollY;
    scene.length = scene.element.offsetHeight / screen;
    scene.time = null;
    const at = (time) => scene.top + (time - 1) * screen;
    const untilNext = scene.length - 1; // the next scene starts to cover this one
    for (const anchor of scene.element.querySelectorAll('[data-dot]')) {
      const { dataset } = anchor;
      const [start, end = start] = dataset.dot.split(' ').map((time) => (time === 'end' ? untilNext : Number(time)));
      const { backgroundColor: color, borderTopLeftRadius: radius } = getComputedStyle(anchor);
      stops.push({
        anchor,
        start: at(start),
        end: at(end),
        arc: Number(dataset.arc ?? 0.08) * screen,
        fall: 'fall' in dataset,
        ghost: 'ghost' in dataset,
        ring: Number(dataset.ring ?? 0),
        live: 'live' in dataset,
        color,
        radius,
      });
    }
  }
  stops.sort((a, b) => a.start - b.start);
}

function tick(_, elapsed) {
  if (stale) measure();
  const goal = window.scrollY;
  let gap = goal - position;
  if (Math.abs(gap) > screen * 2.5) gap = Math.sign(gap) * screen * LONGEST_REPLAY;
  position = Math.abs(gap) < 0.4 ? goal : goal - gap * Math.exp(-elapsed / 1000 / DELAY);

  for (const scene of scenes) {
    const time = (position - scene.top) / screen + 1;
    if (time !== scene.time) {
      scene.time = time;
      scene.update(time);
    }
    if (time > 0 && time < scene.length + 0.05) scene.frame?.(time, Math.min(elapsed, 100) / 1000);
  }
  for (const follower of followers) follower(position, stops, elapsed);
}

let running = false;
function run() {
  if (running) return;
  running = true;
  position = window.scrollY;
  gsap.ticker.lagSmoothing(0);
  gsap.ticker.add(tick);
  window.addEventListener('resize', remeasure);
  new ResizeObserver(remeasure).observe(document.body);
}

/**
 * Plays a scene. `update` gets its time whenever that changes, and `frame` gets it on every frame while the scene
 * is on the screen, with the seconds since the last one. Returns a function that stops the scene.
 */
export function addScene(scene) {
  run();
  scenes.add(scene);
  remeasure();
  return () => {
    scenes.delete(scene);
    remeasure();
  };
}

/** Calls `follower` after all scenes have moved. Returns a function that stops it. */
export function follow(follower) {
  followers.add(follower);
  return () => followers.delete(follower);
}

/** Goes to the scene that contains an element, unless that scene is already there with everything in it. */
export function reveal(element) {
  const scene = [...scenes].find((candidate) => candidate.element.contains(element));
  if (!scene || (scene.time >= scene.rest - 0.05 && scene.time <= scene.length - 0.95)) return;
  window.scrollTo(0, scene.top + (scene.rest - 1) * screen);
  // A scene that is taller than the window has to scroll a little further.
  if (element.closest('.stage').offsetHeight > screen + 1) element.scrollIntoView({ block: 'nearest' });
}

/**
 * How far a stage has already been scrolled up, in pixels. The clock runs a little behind the scroll position, so a
 * stage that leaves on top of the next scene uses this to stay where it is until it is gone.
 */
export function slipOf(stage) {
  const { bottom } = stage.parentElement.getBoundingClientRect();
  return Math.max(0, stage.offsetHeight - bottom);
}
