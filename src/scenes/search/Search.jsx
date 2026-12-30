import gsap from 'gsap';
import { useEffect, useMemo, useRef, useState } from 'react';
import ProjectText from '../../components/ProjectText.jsx';
import { projects } from '../../content.js';
import Scene from '../../story/Scene.jsx';
import { blend, clamp, HIDDEN, ramp } from '../../story/track.js';
import { isStory } from '../../story/useStory.js';
import lines from './lines.json';
import { createSearch } from './search.js';
import './search.css';

const searchWords = createSearch(lines);

/**
 * Questions from KnowledgeHub's own test set. `line` is what the real project answers with words and meaning together.
 * None of these answers shares its key word with the question, so words alone go wrong.
 */
const QUESTIONS = [
  { text: 'May I have a kitten in the apartment?', line: 20 },
  { text: 'When do wages arrive?', line: 16 },
  { text: 'Can I take my bike on the train?', line: 38 },
];
const [STORY] = QUESTIONS;
const OPEN = 1.86; // scene time when the letter has unfolded
const TYPING = [2.02, 2.6]; // scene time in which the question is typed
const MEANING = 3.2; // scene time when meaning joins in

const NOTES = {
  typing: '',
  words: 'Matching words alone leads here.',
  meaning: 'Matching meaning as well finds it.',
  own: 'The closest line by words alone. That half of the search runs in this page.',
  none: 'No line shares a word with that. This is where searching by meaning helps, and that half needs a server.',
};

const byWords = (text) => ({ ...searchWords(text), step: 'words' });
const byMeaning = ({ line }) => ({ line, words: [], step: 'meaning' });

/** Splits a line so that the words it was found by can be underlined. */
const pieces = (text, words) => text.split(/([\p{L}\p{N}_]+)/u).map((piece, i) => (words.includes(piece.toLowerCase()) ? <u key={i}>{piece}</u> : piece));

function boxIn(view, element) {
  const [outer, inner] = [view.getBoundingClientRect(), element.getBoundingClientRect()];
  return { x: inner.left - outer.left + inner.width / 2, y: inner.top - outer.top + inner.height / 2, width: inner.width, height: inner.height, round: 0 };
}

export default function Search() {
  const view = useRef(null);
  const wall = useRef(null);
  const mark = useRef(null);
  const flight = useRef({ from: null, t: 1 });
  const replay = useRef(null);
  const phase = useRef('');
  const asked = useRef(false); // true once the visitor asks something
  const [text, setText] = useState(() => (isStory() ? '' : STORY.text));
  const [found, setFound] = useState(() => (isStory() ? { line: null, words: [], step: 'typing' } : byMeaning(STORY)));

  const columns = useMemo(() => [0, 1, 2].map((column) => lines.map((line, i) => ({ line, i })).filter(({ i }) => i % 3 === column)), []);

  // Brings the line that was found to the middle of the wall. The other columns move too, each at its own pace.
  useEffect(() => {
    if (found.line === null || found.line === undefined) return;
    const height = wall.current.clientHeight;
    const target = wall.current.querySelector(`[data-line="${found.line}"]`);
    if (flight.current.last) Object.assign(flight.current, { from: flight.current.last, t: 0 });
    gsap.to(flight.current, { t: 1, duration: 0.75, ease: 'none' });
    wall.current.querySelectorAll('.wall-column').forEach((column, i) => {
      const room = Math.min(0, height - column.offsetHeight);
      const y = column.contains(target)
        ? height * 0.46 - target.offsetTop - target.offsetHeight / 2
        : room * (((found.line + 3) * (0.31 + i * 0.17)) % 1);
      gsap.to(column, { y: clamp(y, room, height * 0.3), duration: isStory() ? 1.1 + i * 0.25 : 0, ease: 'power3.out' });
    });
  }, [found]);

  useEffect(() => () => replay.current?.kill(), []);

  const play = (timeline, { portrait }) => {
    gsap.set('.wall-column', { y: 0 });
    if (portrait) timeline.to('.narration', { ...HIDDEN, duration: 0.12 }, MEANING);
    // A sealed letter flies in, and unfolds until it is the page.
    timeline
      .fromTo('.fold-middle', { yPercent: 330, scale: 0.3, rotation: -24 }, { yPercent: 0, scale: 0.42, rotation: 4, duration: 0.3, ease: 'power2.out' }, 1)
      .to('.fold-middle', { scale: 1, rotation: 0, duration: 0.36, ease: 'power2.inOut' }, 1.4)
      .fromTo('.fold-upper', { rotationX: -178, backgroundColor: '#cbbcb2' }, { rotationX: 0, backgroundColor: '#fff6f2', duration: 0.32, ease: 'power1.inOut' }, 1.38)
      .fromTo('.fold-lower', { rotationX: 179, backgroundColor: '#bfb0a6' }, { rotationX: 0, backgroundColor: '#fff6f2', duration: 0.32, ease: 'power1.inOut' }, 1.54)
      .set('.stage', { backgroundColor: '#fff6f2' }, OPEN)
      .from('.search-view', { ...HIDDEN, duration: 0.16 }, OPEN - 0.14)
      .fromTo('.wall', { yPercent: 14 }, { yPercent: -4, duration: 3 }, 1)
      .fromTo('.wall', { '--turn': 1 }, { '--turn': 0, duration: 1.1, ease: 'power2.out' }, OPEN - 0.14)
      .from('.search-more', { ...HIDDEN, y: 30, duration: 0.25 }, MEANING + 0.1);
  };

  const onTime = (time) => {
    if (asked.current) {
      if (time < 1.2) asked.current = false;
      return;
    }
    setText(STORY.text.slice(0, Math.round(ramp(time, ...TYPING) * STORY.text.length)));
    const next = time < TYPING[1] + 0.05 ? 'typing' : time < MEANING ? 'words' : 'meaning';
    if (next === phase.current) return;
    phase.current = next;
    setFound({ typing: () => ({ line: null, words: [], step: 'typing' }), words: () => byWords(STORY.text), meaning: () => byMeaning(STORY) }[next]());
  };

  // Keeps the dot's stop on the line that was found, also while the wall is moving.
  const onFrame = () => {
    const line = wall.current.querySelector('.found .margin');
    if (!line) return;
    const { from, t } = flight.current;
    const target = boxIn(view.current, line);
    const box = from ? blend(from, target, t, 90) : target;
    flight.current.last = box;
    gsap.set(mark.current, { x: box.x - box.width / 2, y: box.y - box.height / 2, width: box.width, height: box.height });
  };

  const ask = (question) => {
    asked.current = true;
    phase.current = '';
    setText(question.text);
    setFound(byWords(question.text));
    replay.current?.kill();
    replay.current = gsap.delayedCall(1.5, () => setFound(byMeaning(question)));
  };
  const typeOwn = ({ target }) => {
    asked.current = true;
    phase.current = '';
    replay.current?.kill();
    setText(target.value);
    const best = searchWords(target.value);
    setFound((last) => (best ? { ...best, step: 'own' } : { ...last, words: [], step: target.value.trim() ? 'none' : 'typing' }));
  };

  const lit = found.line !== null && !['none', 'typing'].includes(found.step);

  return (
    <Scene id="search" className="search" wipes length={5} rest={3.65} turn={1.6} tone="light" play={play} onTime={onTime} onFrame={onFrame} aria-labelledby="search-title">
      <div className="folded" aria-hidden="true">
        <div className="fold-middle">
          <div className="fold-upper" />
          <div className="fold-lower" />
          <i className="seal" data-dot="1.24 1.36" data-arc="0.2" />
        </div>
      </div>
      <div ref={view} className="view search-view">
        <div className="search-words">
          <h2 id="search-title" className="title">The answer is in here somewhere</h2>
          <div className="ask">
            <label className="sr-only" htmlFor="question">Ask about the documents</label>
            <input id="question" type="text" autoComplete="off" spellCheck="false" placeholder="Ask something" value={text} onChange={typeOwn} maxLength={60} />
            <span className="typed" aria-hidden="true">
              {text}
              <i className="cursor" data-dot="1.9 2.66" data-arc="0.1" />
            </span>
          </div>
          <p className="search-note" role="status">
            {NOTES[found.step]}
            {lit && <span className="sr-only"> {lines[found.line]}</span>}
          </p>
          <div className="search-more">
            <p className="examples">
              Ask something yourself, or try{' '}
              {QUESTIONS.slice(1).map((question, i) => (
                <span key={question.text}>
                  {i > 0 && ' or '}
                  <button type="button" onClick={() => ask(question)}>{question.text}</button>
                </span>
              ))}
            </p>
            <ProjectText project={projects.search} />
          </div>
        </div>

        <div ref={wall} className={lit ? 'wall lit' : 'wall'} aria-hidden="true">
          <div className="wall-side">
            {columns.map((column, i) => (
              <div key={i} className="wall-column" data-depth={[0.9, 0.3, 0.6][i]}>
                {column.map(({ line, i: number }) => {
                  const isFound = lit && number === found.line;
                  return (
                    <p key={number} data-line={number} className={isFound ? 'passage found' : 'passage'}>
                      <i className="margin" />
                      {isFound ? pieces(line, found.words) : line}
                    </p>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <p className="narration search-narration">Now it’s a question.</p>
        <i ref={mark} className="search-mark" data-dot="2.88 end" data-arc="0.18" />
      </div>
    </Scene>
  );
}
