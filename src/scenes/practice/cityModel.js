import { BoxGeometry, Color, InstancedMesh, Mesh, MeshLambertMaterial, Object3D, Raycaster, Sphere, Vector2, Vector3 } from 'three';
import { ramp, smooth } from '../../story/track.js';
import { createMarble } from '../../world/marble.js';
import { wordGeometry } from '../../world/word.js';
import { COLORS, createWorld } from '../../world/world.js';
import { placeOf, ringOf } from './city.js';

export const BALL = 0.66;
const OUTSIDE = 9.1; // the row in which the names of the months stand

/**
 * Builds the year in 3D. `colors` has one for each day, and `months` have a `name` and the `week` in which they start.
 */
export function createCity(canvas, { colors, months, weeks, detail }) {
  const middle = new Vector3(0, 0, -ringOf(weeks));
  const world = createWorld(canvas, { size: 19, middle: middle.toArray(), detail });
  const { scene, camera, paint } = world;

  const block = new BoxGeometry(1, 1, 1);
  block.translate(0, 0.5, 0);
  const towers = new InstancedMesh(block, new MeshLambertMaterial(), colors.length);
  Object.assign(towers, { castShadow: true, receiveShadow: true, frustumCulled: false, boundingSphere: new Sphere(middle, 70) });
  const own = colors.map((color) => new Color(color));
  own.forEach((color, i) => towers.setColorAt(i, color));
  const highlight = new Color(COLORS.ink);

  const names = months.map(({ name, week }) => {
    const mesh = new Mesh(wordGeometry(name, { height: 1.25, depth: 0.4, front: COLORS.ink, side: '#6d5c52' }), paint);
    mesh.castShadow = true;
    mesh.rotation.order = 'YXZ';
    return { mesh, week };
  });
  const marble = createMarble(BALL);
  scene.add(towers, marble.ball, ...names.map(({ mesh }) => mesh));

  const puppet = new Object3D();
  const ray = new Raycaster();
  let marked = null;

  return {
    world,

    /**
     * `blocks` are the days as they come from `cityAt` for this `rise` and `turn`. `day` is how much sun there is, `ball`
     * the place of the ball, and `plain` makes it look flat. `pointed` is the day that you point at.
     */
    draw({ shot, room, seconds, blocks, rise, turn, day, ball, plain, pointed }) {
      world.light(day);
      blocks.forEach(({ x, z, width, height, depth, facing }, i) => {
        puppet.position.set(x, 0, z);
        puppet.rotation.y = facing;
        puppet.scale.set(width, height, depth);
        puppet.updateMatrix();
        towers.setMatrixAt(i, puppet.matrix);
      });
      towers.instanceMatrix.needsUpdate = true;
      if (pointed !== marked) {
        if (marked !== null) towers.setColorAt(marked, own[marked]);
        if (pointed !== null) towers.setColorAt(pointed, highlight);
        towers.instanceColor.needsUpdate = true;
        marked = pointed;
      }

      const up = smooth(ramp(rise, 0.7, 1));
      for (const { mesh, week } of names) {
        const { x, z, facing } = placeOf({ week: week + 1.6, row: OUTSIDE }, weeks, 1, turn);
        mesh.visible = up > 0;
        mesh.position.set(x, 0.02, z);
        mesh.rotation.set(-0.62, facing, 0);
        mesh.scale.set(1, Math.max(0.001, up), 1);
      }
      marble.show(ball, plain);
      world.draw(shot, room, seconds);
    },

    /** The day at a point of the canvas, in parts of its width and height, or null. */
    dayAt(x, y) {
      ray.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), camera);
      return ray.intersectObject(towers)[0]?.instanceId ?? null;
    },
  };
}
