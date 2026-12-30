import { EARTH, INK, LIGHT, PAPER, RED, SAND, WOOD } from './sides.js';

const Seats = ({ y, size, step, color, red }) =>
  [-3, -2, -1, 0, 1, 2, 3].map((i) => {
    const x = 260 + i * step - size / 2;
    return (
      <g key={i} fill={i === red ? RED : color}>
        <rect x={x} y={y} width={size} height={size} rx={size * 0.27} />
        <rect x={x - 3} y={y + size * 0.86} width={size + 6} height={size * 0.26} rx={size * 0.1} fill={i === red ? '#8f1d1f' : '#2d2723'} />
      </g>
    );
  });

/** Lines of text, drawn as bars. Each number is the length of one. */
const Text = ({ x, y, lines, gap = 17, thick = 7, fill }) => lines.map((width, i) => <rect key={i} x={x} y={y + i * gap} width={width} height={thick} fill={fill} />);
const Box = ({ x, y, done }) => (
  <g>
    <path d={`M${x} ${y}h22v22h-22z`} fill="none" stroke={INK} strokeWidth="3" />
    {done && <path d={`M${x + 5} ${y + 11}l5 6 8-12`} fill="none" stroke={INK} strokeWidth="4" />}
  </g>
);
const Coins = ({ x, y, count, face, edge }) =>
  Array.from({ length: count }, (_, i) => (
    <g key={i}>
      <path d={`M${x - 46} ${y - i * 17}v11a46 14 0 0 0 92 0v-11z`} fill={edge} />
      <ellipse cx={x} cy={y - i * 17} rx="46" ry="14" fill={face} />
    </g>
  ));

/** The layers of each picture from the back to the front, in a box of 520 by 300. */
const pictures = {
  seats: [
    <g key="a"><path d="M96 0h328l30 44H66z" fill={SAND} /><Seats y={70} size={40} step={60} color="#4a403a" /></g>,
    <Seats key="b" y={136} size={48} step={68} color="#5d5049" red={1} />,
    <Seats key="c" y={214} size={58} step={78} color="#756459" />,
  ],
  search: [
    <g key="a" fill="#cdb8ab">
      <Text x={36} y={26} lines={[120, 132, 98, 126, 110, 0, 130, 118, 92, 126, 134, 70, 0, 128, 104, 122]} />
      <Text x={196} y={26} lines={[128, 104, 134, 120, 0, 126, 98, 132, 116, 124, 0, 130, 108, 126, 60, 122]} />
      <Text x={356} y={26} lines={[116, 130, 84, 0, 128, 120, 134, 102, 126, 114, 90, 0, 132, 118, 126, 96]} />
    </g>,
    <g key="b"><path d="M196 92h232v124H196z" fill={PAPER} /><Text x={222} y={114} lines={[172, 150, 180, 164, 92]} thick={8} fill={INK} /></g>,
    <path key="c" d="M178 84h16v140h-16z" fill={RED} />,
  ],
  payment: [
    <path key="a" d="M260 0h260v300H260z" fill={PAPER} />,
    <g key="b"><Coins x={112} y={236} count={7} face={SAND} edge={WOOD} /><Coins x={408} y={236} count={3} face={WOOD} edge={EARTH} /></g>,
    <g key="c">
      <path d="M112 100Q260-8 408 164" fill="none" stroke={WOOD} strokeWidth="4" strokeDasharray="2 13" strokeLinecap="round" />
      <circle cx="260" cy="72" r="44" fill={RED} />
      <circle cx="260" cy="72" r="33" fill="none" stroke="#8f1d1f" strokeWidth="4" />
    </g>,
  ],
  balance: [
    <path key="a" d="M0 150C90 60 170 90 250 128S420 170 520 74V300H0z" fill={WOOD} />,
    <path key="b" d="M0 196C80 130 190 150 270 190S440 214 520 138V300H0z" fill={EARTH} />,
    <g key="c">
      <path d="M0 226C90 268 170 236 260 212S430 170 520 214V300H0z" fill={INK} />
      {[[80, 244], [260, 212], [430, 190]].map(([x, y]) => (
        <g key={x}><circle cx={x} cy={y} r="17" fill={PAPER} /><path d={`M${x} ${y - 10}l5 7h-10zM${x} ${y + 10}l5-7h-10z`} fill={INK} /></g>
      ))}
      <circle cx="342" cy="168" r="25" fill={RED} />
    </g>,
  ],
  arcade: [
    <g key="a">
      <path d="M0 0l120 70v160L0 300M520 0L400 70v160l120 70M120 70h280v160H120z" fill="none" stroke={SAND} strokeOpacity="0.28" strokeWidth="2" />
      <path d="M36 28h104v28H36zM148 28h96v28h-96zM380 28h104v28H380z" fill={WOOD} /><path d="M252 28h120v28H252z" fill={SAND} />
    </g>,
    <path key="b" d="M36 66h78v28H36zM122 66h120v28H122zM352 66h132v28H352z" fill={PAPER} />,
    <g key="c">
      <path d="M196 262h132v16H196z" fill={PAPER} />
      <path d="M300 124l-50 74" stroke={SAND} strokeWidth="5" strokeDasharray="1 14" strokeLinecap="round" />
      <circle cx="240" cy="216" r="21" fill={RED} />
    </g>,
  ],
  news: [
    <g key="a">
      <path d="M34 24h452v26H34zM34 60h452v4H34z" fill={INK} />
      <path d="M34 80h196v116H34z" fill={SAND} /><path d="M34 208h92v68H34z" fill={WOOD} /><path d="M138 208h92v68h-92z" fill={INK} />
      <path d="M242 80h140v54H242z" fill={LIGHT} /><path d="M242 208h140v68H242z" fill={SAND} /><Text x={398} y={82} lines={[88, 70, 80, 62, 84, 74, 66, 80, 58, 84, 70, 76]} fill={WOOD} />
    </g>,
    <g key="b"><path d="M226 122h170v98H226z" fill={WOOD} /><Text x={242} y={138} lines={[60, 48, 64, 40]} thick={8} fill={INK} /></g>,
    <g key="c">
      <path d="M377 208l22-18 58 66-22 19z" fill={INK} />
      <circle cx="330" cy="146" r="68" fill={INK} /><circle cx="330" cy="146" r="68" fill="none" stroke={RED} strokeWidth="13" />
      <Text x={296} y={122} lines={[68, 52, 62]} thick={9} fill={PAPER} />
    </g>,
  ],
  grind: [
    <g key="a">
      <path d="M70 34l226-14 20 280H88z" fill={PAPER} />
      <path d="M104 62h112v14H104z" fill={INK} />
      <Box x={106} y={100} done /><Box x={108} y={144} /><Box x={110} y={188} /><Box x={112} y={232} />
      <Text x={146} y={106} lines={[118, 96, 126, 82]} gap={44} thick={9} fill={SAND} />
    </g>,
    <path key="b" d="M108 152l16 18 32-44" fill="none" stroke={RED} strokeWidth="13" />,
    <g key="c">
      <path d="M250 236Q330 250 372 176" fill="none" stroke={PAPER} strokeWidth="4" strokeDasharray="2 13" strokeLinecap="round" />
      <path d="M478 40L322 96l58 26z" fill={PAPER} /><path d="M478 40l-98 82 40 50z" fill={LIGHT} /><path d="M478 40l-98 82 2 44 18-22z" fill={EARTH} />
    </g>,
  ],
};

/** A paper picture of a project, cut from the scene that shows it. The drum pulls its layers apart. */
export default function Picture({ of }) {
  return pictures[of].map((layer, i) => (
    <svg key={i} viewBox="0 0 520 300" style={{ '--layer': i + 1 }} aria-hidden="true">{layer}</svg>
  ));
}
