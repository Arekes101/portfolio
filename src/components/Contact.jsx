import React, { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const Contact = () => {
  const container = useRef();
  const titleRef = useRef();
  const linksRef = useRef();
  const footerRef = useRef();

  useGSAP(() => {
    // Spicy Entrance for title
    gsap.from(titleRef.current, {
      scrollTrigger: {
        trigger: titleRef.current,
        start: 'top 95%',
        end: 'top 50%',
        scrub: 1,
      },
      scale: 1.5,
      y: 200,
      opacity: 0,
      filter: 'blur(20px)',
      rotateX: 45,
    });

    // Background text movement
    gsap.to(".bg-text", {
      scrollTrigger: {
        trigger: container.current,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1,
      },
      x: -300,
      ease: 'none'
    });

    // Background color transition
    gsap.to(container.current, {
      scrollTrigger: {
        trigger: container.current,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
      },
      backgroundColor: '#C4AE9F', // A richer, deeper version of the brand tan
    });

    // Final Fix for links - Guaranteed visibility
    gsap.from(".contact-link", {
      scrollTrigger: {
        trigger: linksRef.current,
        start: 'top 100%',
        end: 'top 80%', 
        scrub: 1,
      },
      y: 50,
      stagger: 0.1,
      scale: 0.9,
      ease: 'power2.out'
    });

    // Floating animation for footer
    gsap.to(footerRef.current, {
      y: -10,
      duration: 2,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    });

  }, { scope: container });

  const socialLinks = [
    { label: "Email", href: "mailto:hello@adithyan.com" },
    { label: "LinkedIn", href: "https://linkedin.com" },
    { label: "Instagram", href: "https://instagram.com" },
    { label: "GitHub", href: "https://github.com" },
    { label: "Twitter", href: "https://twitter.com" }
  ];

  return (
    <section id="contact" ref={container} className="min-h-screen w-full bg-brand-bg flex flex-col items-center justify-center px-6 md:px-20 relative overflow-hidden transition-colors duration-1000">
      {/* Sophisticated Background Text - Outline Style (Fitted) */}
      <div className="absolute top-1/2 left-0 -translate-y-1/2 whitespace-nowrap pointer-events-none select-none opacity-[0.05] overflow-hidden w-full z-0">
        <span 
          className="bg-text font-notable text-[12vw] text-transparent uppercase tracking-tighter inline-block will-change-transform"
          style={{ WebkitTextStroke: '1px var(--color-brand-dark)' }}
        >
          GET IN TOUCH • GET IN TOUCH • GET IN TOUCH • GET IN TOUCH •
        </span>
      </div>

      {/* Dynamic background elements */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-brand-red/5 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-brand-dark/5 blur-[120px] rounded-full animate-pulse delay-700" />
      </div>
      
      <div className="text-center z-10 perspective-1000 w-full relative pt-10">
        <h2 
          ref={titleRef}
          className="font-notable text-5xl md:text-[9rem] text-brand-dark uppercase leading-[0.8] mb-12 md:mb-16 tracking-tighter"
        >
          LET'S<br />TALK
        </h2>
        
        <div 
          ref={linksRef}
          className="flex flex-wrap justify-center gap-x-6 md:gap-x-12 gap-y-6 w-full max-w-6xl mx-auto z-20"
        >
          {socialLinks.map((link) => (
            <div key={link.label} className="contact-link-wrapper">
              <a 
                href={link.href} 
                target="_blank"
                rel="noopener noreferrer"
                className="contact-link opacity-100 group relative py-3 px-3 md:py-4 md:px-4 font-google-sans text-lg md:text-2xl uppercase tracking-widest text-brand-dark transition-colors duration-300 hover:text-brand-red inline-block"
              >
                <span className="relative z-10">{link.label}</span>
                <div className="absolute bottom-0 left-0 w-0 h-0.5 bg-brand-red group-hover:w-full transition-all duration-500" />
              </a>
            </div>
          ))}
        </div>
      </div>

      <div 
        ref={footerRef}
        className="absolute bottom-10 flex flex-col items-center space-y-4 font-google-sans text-xs uppercase tracking-[0.5em] text-brand-dark opacity-40"
      >
        <span>Designed & Developed by</span>
        <span className="font-notable text-sm tracking-normal">ADITHYAN K R</span>
        <span>© 2026</span>
      </div>
    </section>
  );
};

export default Contact;
