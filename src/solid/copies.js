/** A copy of an element that is only a picture of it. Nothing in it can be pressed or found, and the dot does not stop in it. */
export function pictureOf(element) {
  const copy = element.cloneNode(true);
  for (const node of copy.querySelectorAll('[data-dot]')) node.remove();
  for (const node of [copy, ...copy.querySelectorAll('[id]')]) node.removeAttribute('id');
  copy.inert = true;
  copy.setAttribute('aria-hidden', 'true');
  return copy;
}
