/**
 * A shot tells where a camera is. It looks at `look` from the direction of `azimuth` (0 is from the front, more is from
 * the right) and `elevation` (0 is level, a quarter turn is straight down), both in degrees, and sees `span` units.
 */
export const mixShots = (a, b, t) => ({
  look: a.look.map((value, i) => value + (b.look[i] - value) * t),
  ...Object.fromEntries(['azimuth', 'elevation', 'span'].map((key) => [key, a[key] + (b[key] - a[key]) * t])),
});

/** The shot at a moment, from a list of [time, shot]. `ease` shapes the way from one to the next. */
export function shotAt(list, time, ease) {
  const next = list.findIndex(([at]) => at > time);
  if (next === 0) return list[0][1];
  if (next < 0) return list.at(-1)[1];
  const [[from, a], [to, b]] = [list[next - 1], list[next]];
  return mixShots(a, b, ease((time - from) / (to - from)));
}

/**
 * Puts the camera there. `room` is the part of the window that is free for the picture: what the camera looks at is in
 * its middle, and the span fits into it.
 */
export function aim(camera, { look, azimuth, elevation, span }, { width, height }, room) {
  const [side, tilt] = [(azimuth * Math.PI) / 180, (elevation * Math.PI) / 180];
  const tall = span / Math.min(room.height / height, room.width / height);
  const distance = tall / 2 / Math.tan((camera.fov * Math.PI) / 360);
  const [level, up] = [Math.cos(tilt), Math.sin(tilt)];
  camera.position.set(look[0] + Math.sin(side) * level * distance, look[1] + up * distance, look[2] + Math.cos(side) * level * distance);
  camera.up.set(-Math.sin(side) * up, level, -Math.cos(side) * up); // works from straight above too
  camera.lookAt(...look);
  camera.near = Math.max(0.5, distance - 40);
  camera.far = distance + 60;
  camera.aspect = width / height;
  camera.setViewOffset(width, height, width / 2 - (room.left + room.width / 2), height / 2 - (room.top + room.height / 2), width, height);
}
