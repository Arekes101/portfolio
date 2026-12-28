import About from './components/About.jsx';
import Contact from './components/Contact.jsx';
import Hero from './components/Hero.jsx';
import Nav from './components/Nav.jsx';
import Work from './components/Work.jsx';

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Work />
        <About />
      </main>
      <Contact />
    </>
  );
}
