import { Mesh, MeshPhongMaterial, SphereGeometry } from 'three';
import { COLORS, mixColors } from './world.js';

const SHINE = '#ffb9a8';

/** The dot as a ball. */
export function createMarble(radius) {
  const paint = new MeshPhongMaterial({ specular: SHINE, shininess: 70 });
  const ball = new Mesh(new SphereGeometry(radius, 48, 32), paint);
  ball.castShadow = true;
  ball.receiveShadow = true;
  return {
    ball,
    /** Puts it there, or hides it without a place. With `plain` at 1 it looks as flat as the dot on the page. */
    show(place, plain) {
      ball.visible = Boolean(place);
      if (!place) return;
      ball.position.set(place.x, place.y, place.z);
      paint.color.copy(mixColors(COLORS.red, '#000', plain));
      paint.emissive.copy(mixColors('#000', COLORS.red, plain));
      paint.specular.copy(mixColors(SHINE, '#000', plain));
    },
  };
}
