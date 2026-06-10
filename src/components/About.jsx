import React, { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const About = () => {
  const container = useRef();
  const titleRef = useRef();
  const textRef = useRef();
  const carouselRef = useRef();
  const buttonRef = useRef();

  const cards = [
    { title: "Innovation", desc: "Pushing boundaries of digital interaction." },
    { title: "Design", desc: "Aesthetic excellence meets functional art." },
    { title: "Strategy", desc: "Logical precision in every creative step." },
    { title: "Art", desc: "Digital expression without limitations." },
    { title: "Code", desc: "Robust architecture for fluid experiences." },
  ];

  useGSAP(() => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: container.current,
        start: 'top top',
        end: '+=200%',
        pin: true,
        scrub: 1,
      }
    });

    // Accelerated Entrance - Elements come in almost together for smoothness
    tl.from(titleRef.current, {
      y: 100,
      opacity: 0,
      rotateX: -45,
      filter: 'blur(10px)',
      duration: 1,
      ease: 'power3.out'
    }, "start")
    .from(textRef.current, {
      y: 50,
      opacity: 0,
      filter: 'blur(5px)',
      duration: 0.8,
      ease: 'power2.out'
    }, "start+=0.2");

    // Carousel starts coming in much earlier now
    const carouselCards = gsap.utils.toArray(carouselRef.current.querySelectorAll('.carousel-card'));
    tl.from(carouselCards, {
      x: '100vw',
      y: 50,
      opacity: 0,
      stagger: 0.08,
      duration: 1.2,
      ease: 'power2.out'
    }, "start+=0.1")
    .from(carouselRef.current, {
      opacity: 0,
      duration: 1,
    }, "start");

    // Performance Optimization: Use x instead of xPercent for constant motion if possible, 
    // but xPercent is fine for infinite loops.
    const carouselInner = carouselRef.current.querySelector('.carousel-inner');
    gsap.to(carouselInner, {
      xPercent: -50, 
      ease: "none",
      duration: 15,
      repeat: -1,
    });

    // Performance Optimization: Simplified parallax
    gsap.to(carouselRef.current, {
      scrollTrigger: {
        trigger: container.current,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
      x: -50, // Reduced distance for smoother feel
    });

  }, { scope: container });

  return (
    <section id="about" ref={container} className="min-h-screen w-full bg-brand-bg flex flex-col justify-center relative overflow-hidden">
      <div className="absolute top-0 right-0 w-1/3 h-full bg-brand-light opacity-5 skew-x-12 transform translate-x-1/2" />
      
      <div className="w-full z-10 space-y-20">
        <div className="px-10 md:px-20 max-w-4xl self-start">
          <h2 
            ref={titleRef}
            className="font-notable text-6xl md:text-8xl text-brand-dark mb-6 uppercase tracking-tighter leading-none will-change-transform"
          >
            Creative<br/><span className="text-brand-red">Soul</span>
          </h2>
          <p 
            ref={textRef}
            className="font-bodoni text-xl md:text-3xl text-brand-dark leading-tight max-w-2xl"
          >
            I am a creative developer focused on building <span className="italic">immersive</span> digital experiences that blend art and technology. My work explores the intersection of fluid animations and modern design principles.
          </p>
        </div>
        
        {/* Truly Full Width Carousel Container */}
        <div ref={carouselRef} className="w-[calc(100%-80px)] ml-20 overflow-hidden py-10 will-change-transform">
          <div className="carousel-inner flex space-x-6 w-max">
            {/* Multi-layered duplication (6x) for absolute screen coverage */}
            {[...cards, ...cards, ...cards, ...cards, ...cards, ...cards].map((card, index) => (
              <div 
                key={index}
                className="carousel-card w-[20rem] h-[28rem] md:w-[25rem] md:h-[35rem] bg-brand-light p-10 flex flex-col justify-between relative group hover:bg-brand-dark transition-colors duration-500 will-change-transform"
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-brand-red scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left" />
                <div className="w-16 h-1 bg-brand-red" />
                <div>
                  <p className="font-google-sans text-brand-dark group-hover:text-brand-light opacity-50 mb-4 uppercase tracking-[0.3em] text-xs">Project Phase {(index % cards.length) + 1}</p>
                  <h3 className="font-notable text-3xl md:text-4xl text-brand-dark group-hover:text-brand-light uppercase leading-none">{card.title}</h3>
                </div>
                <p className="font-bodoni text-brand-dark group-hover:text-brand-light italic text-lg md:text-xl opacity-70">
                  {card.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
