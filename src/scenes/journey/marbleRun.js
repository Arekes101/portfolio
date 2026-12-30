import { BoxGeometry, Group, InstancedMesh, Mesh, MeshPhongMaterial, Object3D, SphereGeometry } from 'three';
import { createMarble } from '../../world/marble.js';
import { wordGeometry } from '../../world/word.js';
import { COLORS, createWorld } from '../../world/world.js';
import { PLACES, placeAt, RADIUS } from './course.js';
import { armModel, bellModel, COIN, coinModel, hatchModel, panModel, signModel, standingModel } from './model.js';
import { BELL, SCALES, SIGN, WORDS } from './plan.js';

const { ink, paper, red } = COLORS;
const DRAWN = 0.015; // how tall things are while the world is only a drawing
const MOST = 160; // marbles besides the red one
const quarter = Math.PI / 2;

/**
 * Builds the marble run. `draw` shows it as it is at one moment. In the drawing everything lies flat on the ground and
 * is seen from above. When it rises, the track gets its height and the words stand up.
 */
export function createMarbleRun(canvas, { detail }) {
  const world = createWorld(canvas, { size: 10.5, middle: [0, 2, 0], detail });
  const { scene, paint } = world;

  const add = (geometry, { material = paint, parent = scene, receives = true } = {}) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = receives;
    parent.add(mesh);
    return mesh;
  };
  const group = () => {
    const holder = new Group();
    scene.add(holder);
    return holder;
  };
  const word = (text, height, look = {}) => add(wordGeometry(text, { height, depth: height * 0.42, front: ink, side: '#54483f', ...look }), { receives: false });

  const standing = add(standingModel());
  const words = Object.values(WORDS).map(({ text, height, ...place }) => ({ mesh: word(text, height), ...place }));
  const hatch = add(hatchModel());

  const sign = group();
  add(signModel(), { parent: sign });
  const letters = SIGN.height * 0.48;
  const pending = add(wordGeometry('Pending', { height: letters, depth: 0.06, front: ink, side: ink }), { parent: sign });
  pending.position.set(0, -letters / 2, 0.12);
  const success = add(wordGeometry('Success', { height: letters, depth: 0.06, front: paper, side: paper }), { parent: sign });
  success.position.set(0, letters / 2, -0.12);
  success.rotation.x = Math.PI;

  const arm = add(armModel());
  const pans = [['You', -1], ['Shop', 1]].map(([name, side]) => ({ mesh: add(panModel()), label: word(name, 0.27), side }));
  const coins = Array.from({ length: 4 }, () => add(coinModel()));
  const bell = add(bellModel(), { material: new MeshPhongMaterial({ vertexColors: true, specular: '#8a7468', shininess: 40 }) });

  const marble = createMarble(RADIUS);
  scene.add(marble.ball);
  const cube = add(new BoxGeometry(0.52, 0.52, 0.52), { material: new MeshPhongMaterial({ color: red, specular: '#5a2018' }) });
  const crowd = new InstancedMesh(new SphereGeometry(RADIUS, 24, 16), new MeshPhongMaterial({ color: '#2b2725', specular: '#a08a7d', shininess: 50 }), MOST);
  crowd.castShadow = true;
  crowd.frustumCulled = false;
  scene.add(crowd);
  const puppet = new Object3D();

  /** A word lies on its back in the drawing, so that it can be read from above. */
  const stand = (mesh, { x, y, z }, up) => {
    mesh.position.set(x, y + 0.04, z);
    mesh.rotation.x = (up - 1) * quarter;
  };

  return {
    world,

    /** Where something that has rolled `s` along the track is, while the world rises. */
    on(s, rise) {
      const { x, y, z } = placeAt(s);
      return { x, y: y * (DRAWN + (1 - DRAWN) * rise) + RADIUS, z };
    },

    /**
     * `rise` and `day` go from 0 to 1. `gate` tells how far the gate is open, `flip` how far the sign has turned, `tip`
     * how far the scales have tipped, and `ring` how the bell shakes. `red` is the place of the red marble, if it is
     * there, and `plain` makes it look flat. `others` are places with a size, and so is `forged`.
     */
    draw({ shot, room, seconds, rise, day, gate, flip, tip, ring, red: place, plain, others, forged }) {
      const tall = DRAWN + (1 - DRAWN) * rise;
      const wave = (delay) => Math.max(0, Math.min(1.2, rise * (1 + delay) - delay));
      world.light(day);
      standing.scale.y = tall;
      words.forEach(({ mesh, x, y, z }, i) => stand(mesh, { x, y: y * tall, z }, wave(i * 0.5)));

      const door = placeAt(PLACES.gate);
      hatch.position.set(door.x - 0.2, (door.y + RADIUS + 0.02 + gate * 0.86) * tall, door.z);
      hatch.scale.y = tall;

      sign.position.set(SIGN.x, SIGN.y * tall + 0.06, SIGN.z);
      sign.rotation.x = (wave(0.3) - 1) * quarter - flip * Math.PI;

      const lean = 0.17 * (1 - 2 * tip) * rise;
      arm.position.set(SCALES.x, SCALES.y * tall + 0.1, SCALES.z);
      arm.rotation.z = lean;
      const [left, right] = pans.map(({ mesh, label, side }) => {
        const at = {
          x: SCALES.x + side * SCALES.arm * Math.cos(lean),
          y: (SCALES.y + side * SCALES.arm * Math.sin(lean) - SCALES.drop) * tall,
          z: SCALES.z,
        };
        mesh.position.set(at.x, at.y + 0.05, at.z);
        mesh.scale.y = tall;
        stand(label, { x: at.x, y: at.y - 0.42 * rise, z: at.z + 1 - 0.55 * rise }, wave(0.6));
        return at;
      });
      coins.forEach((coin, i) => {
        // Three of the four stay with you. The last one goes to the shop.
        const way = i === 3 ? tip : 0;
        const level = 0.1 + COIN * (i === 3 ? 3 * (1 - way) : i) + 0.8 * 4 * way * (1 - way);
        coin.position.set(left.x + (right.x - left.x) * way, left.y + (right.y - left.y) * way + 0.05 + level * tall, SCALES.z);
        coin.scale.y = tall;
      });

      bell.position.set(BELL.x, 0.1 * tall, BELL.z);
      bell.scale.set(1 + Math.abs(ring) * 0.06, tall * (1 - Math.abs(ring) * 0.08), 1 + Math.abs(ring) * 0.06);
      bell.rotation.z = ring * 0.12;

      marble.show(place, plain);
      cube.visible = Boolean(forged);
      if (forged) {
        cube.position.set(forged.x, forged.y, forged.z);
        cube.rotation.set(forged.rx ?? 0, forged.ry ?? 0, forged.rz ?? 0);
        cube.scale.setScalar(forged.size);
      }
      crowd.count = Math.min(MOST, others.length);
      for (let i = 0; i < crowd.count; i += 1) {
        const { x, y, z, size } = others[i];
        puppet.position.set(x, y, z);
        puppet.scale.setScalar(Math.max(0.001, size));
        puppet.updateMatrix();
        crowd.setMatrixAt(i, puppet.matrix);
      }
      crowd.instanceMatrix.needsUpdate = true;

      world.draw(shot, room, seconds);
    },
  };
}
