import React, { useEffect } from 'react';
import Hero from './components/Hero';
import About from './components/About';
import Contact from './components/Contact';

function App() {
  useEffect(() => {
    // Force scroll to top on refresh for the pinned animation to work correctly
    window.history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }, []);

  return (
    <main className="w-full bg-brand-bg transition-colors duration-500 relative">
      {/* Global High-End Grain Texture Overlay */}
      <div className="fixed inset-0 opacity-[0.12] pointer-events-none mix-blend-overlay z-[9999]">
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <filter id="globalNoiseFilter">
            <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
          </filter>
          <rect width="100%" height="100%" filter="url(#globalNoiseFilter)" />
        </svg>
      </div>

      <Hero />
      <About />
      <Contact />
    </main>
  );
}

export default App;
