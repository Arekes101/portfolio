import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { lazy, Suspense, useRef } from 'react';
import { profile } from '../content.js';
import { useCanTilt } from '../hooks/useCanTilt.js';

gsap.registerPlugin(useGSAP, ScrollTrigger);

// three.js is large, so it loads after the page and only where a mouse can use it.
const TiltPortrait = lazy(() => import('./TiltPortrait.jsx'));

const PORTRAIT = '/portrait.png';
const portraitImage = <img src={PORTRAIT} alt="" className="size-full object-contain" />;

export default function Hero() {
  const root = useRef(null);
  const canTilt = useCanTilt();

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.set('[data-intro]', { display: 'block' });
        gsap
          .timeline({
            defaults: { ease: 'power2.inOut' },
            scrollTrigger: { trigger: root.current, start: 'top top', end: '+=160%', pin: true, scrub: 0.6 },
          })
          .to('[data-greeting]', { autoAlpha: 0, scale: 1.15, duration: 0.6 })
          // Each colour opens on its own axis: upright, level, then upright again.
          .to('[data-wipe="ink"] > :first-child', { xPercent: -100, duration: 1.4 }, 'open')
          .to('[data-wipe="ink"] > :last-child', { xPercent: 100, duration: 1.4 }, 'open')
          .to('[data-wipe="brick"] > :first-child', { yPercent: -100, duration: 1.4 }, 'open+=0.5')
          .to('[data-wipe="brick"] > :last-child', { yPercent: 100, duration: 1.4 }, 'open+=0.5')
          .to('[data-wipe="paper"] > :first-child', { xPercent: -100, duration: 1.4 }, 'open+=1')
          .to('[data-wipe="paper"] > :last-child', { xPercent: 100, duration: 1.4 }, 'open+=1')
          .from('[data-portrait]', { xPercent: -45, rotate: -14, scale: 0.8, duration: 1.4 }, 'open+=1.4')
          .from('[data-name] > span', { yPercent: 60, autoAlpha: 0, stagger: 0.15, duration: 0.8 }, 'open+=1.9')
          .to({}, { duration: 0.4 });
      });
      return () => media.revert();
    },
    { scope: root },
  );

  return (
    <section id="top" ref={root} className="relative h-svh min-h-[34rem] overflow-hidden bg-sand">
      <div className="mx-auto grid h-full max-w-[100rem] content-center items-center gap-6 px-5 pt-14 md:grid-cols-[1.35fr_1fr] md:px-12">
        <h1 data-name aria-label={profile.name} className="font-display text-[21vw] leading-[0.95] md:text-[13vw] 2xl:text-[13rem]">
          <span aria-hidden="true" className="block">ADI</span>
          <span aria-hidden="true" className="block">THYAN</span>
          <span aria-hidden="true" className="block text-brick">K R</span>
        </h1>
        <div data-portrait className="mx-auto h-[34svh] w-full max-w-lg md:h-[68svh]">
          {canTilt ? <Suspense fallback={portraitImage}><TiltPortrait url={PORTRAIT} /></Suspense> : portraitImage}
        </div>
      </div>

      <div data-intro className="pointer-events-none absolute inset-0 hidden" aria-hidden="true">
        <div data-wipe="paper"><Half className="inset-y-0 left-0 w-[50.5%] bg-paper" /><Half className="inset-y-0 right-0 w-[50.5%] bg-paper" /></div>
        <div data-wipe="brick"><Half className="inset-x-0 top-0 h-[50.5%] bg-brick" /><Half className="inset-x-0 bottom-0 h-[50.5%] bg-brick" /></div>
        <div data-wipe="ink"><Half className="inset-y-0 left-0 w-[50.5%] bg-ink" /><Half className="inset-y-0 right-0 w-[50.5%] bg-ink" /></div>
        <div data-greeting className="absolute inset-0 grid place-content-center justify-items-center gap-8 text-paper">
          <p className="font-display text-[13vw] leading-none md:text-9xl">Hi there</p>
          <p className="font-label text-base">Scroll to open</p>
        </div>
      </div>
    </section>
  );
}

const Half = ({ className }) => <div className={`absolute ${className}`} />;
