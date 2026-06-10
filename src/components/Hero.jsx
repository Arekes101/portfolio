import React, { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import ThreeImage from './ThreeImage';

gsap.registerPlugin(ScrollTrigger);

const Hero = () => {
  const container = useRef();
  const introOverlayRef = useRef();
  const hiThereRef = useRef();
  
  const wipeBlackLeft = useRef();
  const wipeBlackRight = useRef();
  const wipeRedLeft = useRef();
  const wipeRedRight = useRef();
  const wipeTanLeft = useRef();
  const wipeTanRight = useRef();
  
  const contentRef = useRef();
  const imageRef = useRef();
  const nameRef = useRef();
  const navRef = useRef();

  useGSAP(() => {
    // Optimization: Pre-calculate values or use specific classes for better performance
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: container.current,
        start: 'top top',
        end: '+=500%',
        pin: true,
        scrub: 1,
        // will-change optimization is done via CSS if needed, 
        // but GSAP handles it well for most cases
      }
    });

    // Initial state: Everything centered/closed
    gsap.set([wipeBlackLeft.current, wipeRedLeft.current, wipeTanLeft.current], { 
      xPercent: 0, left: 0, width: '50.5%', 
      clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)' 
    });
    gsap.set([wipeBlackRight.current, wipeRedRight.current, wipeTanRight.current], { 
      xPercent: 0, right: 0, width: '50.5%',
      clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)'
    });
    
    gsap.set(hiThereRef.current, { opacity: 1, scale: 1 });
    gsap.set(imageRef.current, { x: 0, y: 0, scale: 0.8, rotate: -10, opacity: 0, left: '50%', xPercent: -50 });
    gsap.set(nameRef.current, { opacity: 0, y: 100 });
    gsap.set(navRef.current, { y: -100, opacity: 0 });

    tl.to(hiThereRef.current, {
      opacity: 0,
      scale: 1.2,
      duration: 1
    })
    
    // Optimized Opening Doors
    .to([wipeBlackLeft.current, wipeBlackRight.current], { 
      clipPath: (i) => i === 0 ? 'polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)' : 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)',
      duration: 2, 
      ease: 'power2.inOut' 
    }, "reveal")
    .to([wipeRedLeft.current, wipeRedRight.current], { 
      clipPath: (i) => i === 0 ? 'polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)' : 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)',
      duration: 2, 
      ease: 'power2.inOut' 
    }, "reveal+=0.8")
    .to([wipeTanLeft.current, wipeTanRight.current], { 
      clipPath: (i) => i === 0 ? 'polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)' : 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)',
      duration: 2, 
      ease: 'power2.inOut' 
    }, "reveal+=1.6")
    
    .to(imageRef.current, {
      opacity: 1,
      scale: 1,
      rotate: 0,
      duration: 1.5,
      ease: 'back.out(1.7)'
    }, "reveal+=2")
    
    .to(imageRef.current, {
      left: '75%',
      xPercent: -50,
      rotate: 5,
      duration: 2,
      ease: 'power3.inOut'
    })
    
    .to(nameRef.current, {
      y: 0,
      opacity: 1,
      duration: 1,
      ease: 'power3.out'
    }, "-=1")
    .to(navRef.current, {
      y: 0,
      opacity: 1,
      duration: 1,
      ease: 'power3.out'
    }, "-=0.5")

    .to([nameRef.current, imageRef.current, navRef.current], {
      opacity: 0,
      y: -100,
      stagger: 0.1,
      duration: 1
    });

  }, { scope: container });

  return (
    <section ref={container} className="relative h-screen w-full overflow-hidden bg-brand-bg">
      <div ref={introOverlayRef} className="absolute inset-0 z-50 pointer-events-none">
        <div ref={wipeTanLeft} className="absolute inset-y-0 bg-brand-bg z-10" />
        <div ref={wipeTanRight} className="absolute inset-y-0 bg-brand-bg z-10" />
        <div ref={wipeRedLeft} className="absolute inset-y-0 bg-brand-red z-20" />
        <div ref={wipeRedRight} className="absolute inset-y-0 bg-brand-red z-20" />
        <div ref={wipeBlackLeft} className="absolute inset-y-0 bg-brand-dark z-30" />
        <div ref={wipeBlackRight} className="absolute inset-y-0 bg-brand-dark z-30" />
        
        <div ref={hiThereRef} className="absolute inset-0 flex items-center justify-center z-40">
          <span className="font-notable text-6xl md:text-9xl text-brand-light uppercase tracking-tighter">Hi There</span>
        </div>
      </div>

      <nav ref={navRef} className="absolute top-10 left-1/2 -translate-x-1/2 flex space-x-6 z-20">
        <a href="#about" className="px-8 py-3 bg-brand-dark text-brand-light font-google-sans text-xs uppercase tracking-widest hover:bg-brand-red transition-all duration-300 rounded-full shadow-lg">About Me</a>
        <a href="#contact" className="px-8 py-3 bg-brand-dark text-brand-light font-google-sans text-xs uppercase tracking-widest hover:bg-brand-red transition-all duration-300 rounded-full shadow-lg">Contact</a>
      </nav>

      <div ref={contentRef} className="relative z-10 h-full w-full flex flex-col md:flex-row items-center justify-between px-10 md:px-20">
        <div className="flex-1 mt-20 md:mt-0">
          <h1 
            ref={nameRef}
            className="font-notable text-7xl md:text-[12rem] uppercase leading-[0.8] tracking-tighter text-brand-dark will-change-transform"
          >
            ADHI<br />YAN<br />K R
          </h1>
        </div>
        
        <div ref={imageRef} className="absolute inset-0 w-full h-full will-change-transform z-0">
          <ThreeImage url="/image.png" />
        </div>
      </div>
    </section>
  );
};

export default Hero;
