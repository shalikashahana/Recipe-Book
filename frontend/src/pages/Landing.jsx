import React from 'react';
import { Navbar } from '../components/Navbar';
import { HeroSequence } from '../components/HeroSequence';
import { HowItWorks } from '../components/HowItWorks';
import { Footer } from '../components/Footer';

/**
 * Landing page ("/home").
 * Renders the transparent-to-blurred Navbar, the pinned 300-frame scroll hero,
 * the 3-step How It Works section, and the Footer.
 */
export function Landing() {
  return (
    <div className="min-h-screen bg-bg text-ink">
      <Navbar overlayHero />
      <main>
        <HeroSequence />
        <HowItWorks />
      </main>
      <Footer />
    </div>
  );
}
