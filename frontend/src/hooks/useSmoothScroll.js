import React, { createContext, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const SmoothScrollContext = createContext({ lenis: null });

/**
 * Provides access to the app-level Lenis instance for programmatic scrolling.
 */
export function useLenis() {
  return useContext(SmoothScrollContext);
}

/**
 * Initializes Lenis smooth scroll once at the app level and keeps it synced
 * with GSAP ScrollTrigger. Resets scroll and refreshes triggers on route changes,
 * and disables smooth scroll automatically under prefers-reduced-motion.
 */
export function SmoothScrollProvider({ children }) {
  const { pathname } = useLocation();
  const [lenisInstance, setLenisInstance] = useState(null);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) {
      setLenisInstance(null);
      return undefined;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    setLenisInstance(lenis);

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const handleMotionChange = (event) => {
      if (event.matches) {
        gsap.ticker.remove(tick);
        lenis.destroy();
        setLenisInstance(null);
      }
    };

    motionQuery.addEventListener('change', handleMotionChange);

    return () => {
      motionQuery.removeEventListener('change', handleMotionChange);
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenisInstance(null);
    };
  }, []);

  // Reset scroll position cleanly and recalculate ScrollTrigger bounds on route changes
  useEffect(() => {
    if (lenisInstance) {
      lenisInstance.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }

    const refreshId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => cancelAnimationFrame(refreshId);
  }, [pathname, lenisInstance]);

  return React.createElement(
    SmoothScrollContext.Provider,
    { value: { lenis: lenisInstance } },
    children
  );
}
