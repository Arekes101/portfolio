/** One flat picture for each topic, in a box of 160 by 120. `a` is the main colour of a card and `b` the second one. */
const PICTURES = {
  technology: (
    <>
      <path className="a" d="M50 6h8v18h-8zM76 6h8v18h-8zM102 6h8v18h-8zM50 96h8v18h-8zM76 96h8v18h-8zM102 96h8v18h-8zM26 30h18v8H26zM26 56h18v8H26zM26 82h18v8H26zM116 30h18v8h-18zM116 56h18v8h-18zM116 82h18v8h-18z" />
      <path className="a" d="M44 24h72v72H44z" />
      <path className="b" d="M62 42h36v36H62z" />
    </>
  ),
  business: (
    <>
      <path className="a" d="M28 50h104v62H28z" />
      <path className="b" d="M40 62h42v32H40zM94 62h26v50H94z" />
      <path className="a" d="M20 14h24v36a12 12 0 0 1-24 0zM68 14h24v36a12 12 0 0 1-24 0zM116 14h24v36a12 12 0 0 1-24 0z" />
      <path className="b" d="M44 14h24v36a12 12 0 0 1-24 0zM92 14h24v36a12 12 0 0 1-24 0z" />
    </>
  ),
  sports: (
    <>
      <path className="line" d="M52 22H30a22 22 0 0 0 24 32M108 22h22a22 22 0 0 1-24 32" />
      <path className="a" d="M48 10h64v28a32 32 0 0 1-64 0zM74 66h12v22H74zM58 86h44v10H58z" />
      <path className="b" d="M46 96h68v16H46z" />
    </>
  ),
  science: (
    <>
      <circle className="a" cx="80" cy="60" r="33" />
      <ellipse className="ring" cx="80" cy="60" rx="66" ry="16" transform="rotate(-18 80 60)" />
      <path className="a" d="M47 60a33 33 0 0 1 66 0z" transform="rotate(-18 80 60)" />
      <path className="b" d="M18 20h5v5h-5zM136 88h6v6h-6zM30 98h4v4h-4zM124 12h4v4h-4z" />
    </>
  ),
  world: (
    <>
      <path className="b" d="M64 0c-14 30 34 46 12 78-8 14-2 30 4 42h34c-6-14-10-26-3-40 20-34-26-46-13-80z" />
      <path className="a" d="M40 62h86v9H40zM52 71h8v15h-8zM106 71h8v15h-8zM8 58l15-34 15 34zM24 108l13-28 13 28zM124 40l15-13 15 13zM127 40h24v18h-24zM128 100l12-26 12 26z" />
    </>
  ),
  entertainment: (
    <>
      <path className="b" d="M62 62l92-44v92L62 78z" />
      <path className="a" d="M14 52h48v36H14zM24 88h8l-8 24h-8zM44 88h8l8 24h-8z" />
      <path className="a" fillRule="evenodd" d="M25 22a15 15 0 1 0 .01 0zM25 32a5 5 0 1 1-.01 0zM54 26a13 13 0 1 0 .01 0zM54 35a4 4 0 1 1-.01 0z" />
    </>
  ),
  health: (
    <>
      <path className="a" d="M64 10h32v34h34v32H96v34H64V76H30V44h34z" />
      <path className="beat" d="M20 60h36l9-20 15 42 12-30 6 8h42" />
    </>
  ),
  politics: (
    <>
      <path className="a" d="M22 44l58-34 58 34zM28 48h104v8H28zM36 60h11v38H36zM61 60h11v38H61zM88 60h11v38H88zM113 60h11v38h-11zM22 102h116v10H22z" />
      <circle className="b" cx="80" cy="31" r="7" />
    </>
  ),
};

export default function Picture({ topic }) {
  return <svg className="picture" viewBox="0 0 160 120" aria-hidden="true">{PICTURES[topic]}</svg>;
}
