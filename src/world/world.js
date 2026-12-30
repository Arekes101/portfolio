import {
  AmbientLight, Color, DirectionalLight, Mesh, MeshLambertMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial, Vector3, WebGLRenderer,
} from 'three';
import { aim } from './camera.js';

const SHADE = [0.62, 0.55, 0.51]; // how much of its colour is left on a side that the sun does not reach
const SUN = new Vector3(-0.5, 1, 0.62).normalize();
const SLOW = 1 / 36; // seconds for one frame

/**
 * A small 3D world on a see-through canvas. Its colours are exactly those of the page: without sun everything is flat,
 * and with it whatever faces up keeps its colour. The ground only shows shadows, so the page is the ground.
 * `size` is the radius of the part that can throw shadows, around `middle`.
 */
export function createWorld(canvas, { size, middle = [0, 0, 0], detail = 2048 }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera(24);
  const sky = new AmbientLight();
  const sun = new DirectionalLight();
  sun.position.set(...middle).addScaledVector(SUN, size * 3);
  sun.target.position.set(...middle);
  sun.castShadow = true;
  sun.shadow.mapSize.set(detail, detail);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: size, far: size * 5 });
  const ground = new Mesh(new PlaneGeometry(size * 6, size * 6), new ShadowMaterial({ color: '#3b2016' }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(sky, sun, sun.target, ground);

  /** All painted shapes share this material. */
  const paint = new MeshLambertMaterial({ vertexColors: true });

  let [width, height, ratio] = [0, 0, Math.min(2, window.devicePixelRatio)];
  let pace = 0;

  const resize = () => {
    [width, height] = [canvas.clientWidth, canvas.clientHeight];
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
  };

  return {
    scene,
    camera,
    paint,
    resize,

    /** 0 is no sun, 1 is full sun. */
    light(day) {
      // Light counts in linear colours, and a surface gives back 1 / pi of what falls on it.
      const shade = SHADE.map((part) => 1 + (part ** 2.2 - 1) * day);
      sky.color.setRGB(...shade.map((part) => part * Math.PI));
      sun.color.setRGB(...shade.map((part) => ((1 - part) * Math.PI) / SUN.y));
      ground.material.opacity = day * 0.26;
      sun.castShadow = day > 0.01;
    },

    /** Prepares everything for the first picture, so that it does not hold up the page. */
    async warmUp() {
      await renderer.compileAsync(scene, camera);
    },

    /** Draws a picture. `seconds` since the last one, to draw fewer dots when this machine is too slow for them all. */
    draw(shot, room, seconds) {
      if (canvas.clientWidth !== width || canvas.clientHeight !== height) resize();
      if (seconds > 0) pace += (seconds - pace) * 0.04;
      if (pace > SLOW && ratio > 0.8) {
        ratio = Math.max(0.8, ratio * 0.8);
        pace = 0;
        resize();
      }
      aim(camera, shot, { width, height }, room);
      renderer.render(scene, camera);
    },

    /** Where a ball is on the canvas and how wide it looks. Call it after `draw`. */
    spot({ x, y, z }, radius) {
      const middleOf = new Vector3(x, y, z).project(camera);
      const away = new Vector3(x, y, z).distanceTo(camera.position);
      return {
        x: ((middleOf.x + 1) / 2) * width,
        y: ((1 - middleOf.y) / 2) * height,
        size: (radius * height) / (Math.tan((camera.fov * Math.PI) / 360) * away),
      };
    },

    dispose() {
      scene.traverse(({ geometry, material }) => {
        geometry?.dispose();
        material?.dispose();
      });
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // browsers allow only a few at a time
    },
  };
}

export const COLORS = {
  sand: '#d7c1b3',
  red: '#bf2a2b',
  ink: '#171615',
  paper: '#fff6f2',
  wood: '#a98e7e',
};

/** The sum of two colours, for things that lose their light. */
export const mixColors = (a, b, t) => new Color(a).lerp(new Color(b), t);
