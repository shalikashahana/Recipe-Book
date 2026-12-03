import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Card } from './ui/Card';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    number: '01',
    title: 'Search a dish',
    description:
      'Find any meal by dish name, pantry ingredients, cuisine, or dietary preference with fast suggestions.',
    accent: 'var(--color-accent)',
  },
  {
    number: '02',
    title: 'Open the recipe book',
    description:
      'Flip through step-by-step instructions, check nutrition values, and toggle to a low-oil healthy version.',
    accent: 'var(--color-green)',
  },
  {
    number: '03',
    title: 'Cook with the AI tutor',
    description:
      'Ask ingredient swap questions, texture checks, or step-by-step guidance while your hands are at the stove.',
    accent: 'var(--color-yellow)',
  },
];

/**
 * Three-step overview section following the pinned hero.
 * Uses GPU-only opacity/transform scroll reveal and stays still under reduced motion.
 */
export function HowItWorks() {
  const sectionRef = useRef(null);
  const cardsRef = useRef([]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardsRef.current.filter(Boolean),
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          ease: 'power2.out',
          stagger: 0.12,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            once: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="border-t border-line bg-bg py-16 sm:py-24"
    >
      <div className="wrap flex flex-col gap-12">
        <div className="flex max-w-2xl flex-col gap-3">
          <span className="text-[13px] font-medium text-muted">
            Three steps
          </span>
          <h2>How it works</h2>
          <p className="text-[18px] leading-relaxed text-muted">
            Pick what you want to cook, flip open its illustrated book, and get clear answers at every step.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <div
              key={step.number}
              ref={(el) => {
                cardsRef.current[index] = el;
              }}
              className="flex"
            >
              <Card className="flex w-full flex-col gap-4 p-6 sm:p-8" accentColor={step.accent}>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line-strong text-[13px] font-medium tabular-nums text-ink">
                  {step.number}
                </span>
                <h3 className="font-body text-[20px] font-medium tracking-tight text-ink">
                  {step.title}
                </h3>
                <p className="text-[16px] leading-relaxed text-muted">
                  {step.description}
                </p>
              </Card>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
