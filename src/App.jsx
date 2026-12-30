import { useEffect } from 'react';
import Nav from './components/Nav.jsx';
import Rail from './components/Rail.jsx';
import Arcade from './scenes/arcade/Arcade.jsx';
import Balance from './scenes/balance/Balance.jsx';
import Contact from './scenes/contact/Contact.jsx';
import Journey from './scenes/journey/Journey.jsx';
import News from './scenes/news/News.jsx';
import Opening from './scenes/opening/Opening.jsx';
import Payment from './scenes/payment/Payment.jsx';
import Plan from './scenes/plan/Plan.jsx';
import Practice from './scenes/practice/Practice.jsx';
import { useLeetCode } from './scenes/practice/useLeetCode.js';
import Projects from './scenes/projects/Projects.jsx';
import Search from './scenes/search/Search.jsx';
import Seats from './scenes/seats/Seats.jsx';
import { reveal } from './story/conductor.js';
import Dot from './story/Dot.jsx';
import { keepPlace } from './story/place.js';
import { useParallax } from './story/useParallax.js';
import { useStory } from './story/useStory.js';

export default function App() {
  const story = useStory();
  const leetCode = useLeetCode();
  const year = `${leetCode.updated} ${Object.keys(leetCode.days).length}`; // the scenes that show it start afresh with new numbers
  useParallax(story);
  useEffect(keepPlace, []);

  // A link such as /#projects opens the scene, which did not exist yet when the browser looked for it.
  useEffect(() => {
    if (window.scrollY === 0) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

  // Moving through the page with the Tab key must show the scene that has the focus. A press must not move the page.
  const onFocus = ({ target }) => {
    if (story && target.matches(':focus-visible:not(:active)')) reveal(target);
  };

  // The scenes start afresh when the story is switched on or off, for example when a phone is turned.
  return (
    <>
      <Nav />
      <main key={story} onFocus={onFocus}>
        <Opening />
        <Seats />
        <Search />
        <Payment />
        <Journey />
        <Balance />
        <Arcade />
        <News />
        <Plan />
        <Practice key={`calendar ${year}`} leetCode={leetCode} />
        <Projects key={`skyline ${year}`} leetCode={leetCode} />
        <Contact />
      </main>
      {story && <Rail />}
      {story && <Dot />}
    </>
  );
}
