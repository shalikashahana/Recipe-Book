import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HERO_DISHES, HERO_SEQUENCE_CONFIG } from '../data/dishes';
import { ChefMascot } from './ChefMascot';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { Chip } from './ui/Chip';

gsap.registerPlugin(ScrollTrigger);

const TRUST_CHIPS = ['Healthy versions', 'YouTube tutorials', 'AI tutor'];
const HERO_RECIPE_SLUGS = {
  biryani: 'chicken-biryani',
  burger: 'zinger-chicken-burger',
  'butter-chicken': 'butter-chicken',
  'chicken-65': 'chicken-65',
  pizza: 'margherita-pizza',
  ramen: 'ramen',
};
const { totalFrames, initialLoadCount, introEndFrame, cropWidth, cropHeight } =
  HERO_SEQUENCE_CONFIG;

/**
 * Determine which hero UI phase is active for a 1-based frame index:
 * 0 = dark kitchen intro (001..010)
 * 1..6 = Biryani, Burger, Butter Chicken, Chicken 65, Pizza, Ramen
 */
function getPhaseForFrame(frameNumber) {
  if (frameNumber <= introEndFrame) return 0;

  for (let i = 0; i < HERO_DISHES.length; i += 1) {
    const dish = HERO_DISHES[i];
    if (frameNumber >= dish.startFrame && frameNumber <= dish.endFrame) {
      return i + 1;
    }
  }

  // Transition bridge (frames 139..144): hand off cleanly at midpoint 142
  if (frameNumber >= 139 && frameNumber <= 144) {
    return frameNumber < 142 ? 3 : 4;
  }

  return HERO_DISHES.length;
}

/**
 * Resolve frame URL for either desktop (/frames) or mobile (/frames-mobile).
 */
function getFrameUrl(frameNumber, isMobile) {
  const padded = String(frameNumber).padStart(3, '0');
  const folder = isMobile ? '/frames-mobile' : '/frames';
  return `${folder}/frame-${padded}.webp`;
}

/**
 * Full-screen cinematic scroll-scrubbed frame sequence hero on /home:
 * - Renders 300 WebP frames (or every 2nd 800px mobile frame under 768px) to a retina-capped <canvas>
 * - Top-left source crop hides the bottom-right sparkle watermark across all screen sizes
 * - Pinned for ~600vh via GSAP ScrollTrigger + Lenis, smoothed with RAF lerp, pauses off-screen
 * - Preloads first 30 frames behind a ChefMascot loader, streams remaining frames progressively
 * - Falls back to a static 6-dish poster grid under prefers-reduced-motion or load errors
 */
export function HeroSequence() {
  const navigate = useNavigate();
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);

  // Mutable animation state kept in refs so RAF & scroll never trigger excess React renders
  const framesRef = useRef(new Array(totalFrames + 1).fill(null));
  const targetFrameRef = useRef(1);
  const lerpedFrameRef = useRef(1);
  const lastDrawnFrameRef = useRef(-1);
  const canvasDirtyRef = useRef(true);
  const isVisibleRef = useRef(true);
  const isMobileRef = useRef(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  const [loadProgress, setLoadProgress] = useState(0);
  const [isInitialReady, setIsInitialReady] = useState(false);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [activePhase, setActivePhase] = useState(0);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(query.matches);

    const handleChange = (event) => {
      setPrefersReducedMotion(event.matches);
    };

    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  // Build ordered list of frame numbers to load (every frame on desktop; every 2nd frame on <768px)
  const getActiveFrameNumbers = useCallback((isMobile) => {
    const step = isMobile ? 2 : 1;
    const nums = [];
    for (let f = 1; f <= totalFrames; f += step) {
      nums.push(f);
    }
    return nums;
  }, []);

  // Nearest-loaded-frame fallback so fast scrubbing never displays a blank canvas
  const findNearestLoadedFrame = useCallback((desiredFrame) => {
    const store = framesRef.current;
    if (store[desiredFrame]) return store[desiredFrame];

    for (let offset = 1; offset < totalFrames; offset += 1) {
      const forward = desiredFrame + offset;
      if (forward <= totalFrames && store[forward]) return store[forward];
      const backward = desiredFrame - offset;
      if (backward >= 1 && store[backward]) return store[backward];
    }
    return null;
  }, []);

  // Progressive frame preloader: first 30 frames gate initial reveal, rest stream in batches
  useEffect(() => {
    if (prefersReducedMotion) return undefined;

    let cancelled = false;
    const isMobile = window.innerWidth < 768;
    isMobileRef.current = isMobile;

    const frameNumbers = getActiveFrameNumbers(isMobile);
    const initialQueue = frameNumbers.slice(0, initialLoadCount);
    const backgroundQueue = frameNumbers.slice(initialLoadCount);

    let initialDone = 0;
    let initialSucceeded = 0;

    const loadSingleFrame = (frameNumber) =>
      new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (!cancelled) {
            framesRef.current[frameNumber] = img;
            canvasDirtyRef.current = true;
          }
          resolve(true);
        };
        img.onerror = () => resolve(false);
        img.src = getFrameUrl(frameNumber, isMobile);
      });

    async function loadAllFrames() {
      // Phase A: Load first 30 frames concurrently for crisp fast startup
      await Promise.all(
        initialQueue.map(async (num) => {
          const ok = await loadSingleFrame(num);
          if (cancelled) return;
          initialDone += 1;
          if (ok) initialSucceeded += 1;
          setLoadProgress(Math.round((initialDone / initialQueue.length) * 100));
        })
      );

      if (cancelled) return;

      if (initialSucceeded === 0) {
        setHasLoadError(true);
        setIsInitialReady(true);
        return;
      }

      setIsInitialReady(true);

      // Phase B: Stream remaining frames in gentle batches of 6 in the background
      const batchSize = 6;
      for (let i = 0; i < backgroundQueue.length; i += batchSize) {
        if (cancelled) break;
        const batch = backgroundQueue.slice(i, i + batchSize);
        await Promise.all(batch.map(loadSingleFrame));
      }
    }

    loadAllFrames();

    return () => {
      cancelled = true;
    };
  }, [prefersReducedMotion, getActiveFrameNumbers]);

  // Size canvas sharply with capped devicePixelRatio (<= 2)
  useEffect(() => {
    if (prefersReducedMotion || hasLoadError || !canvasRef.current) return undefined;

    const syncCanvasSize = () => {
      const canvas = canvasRef.current;
      const section = sectionRef.current;
      if (!canvas || !section) return;

      const rect = section.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextWidth = Math.max(1, Math.round(rect.width * dpr));
      const nextHeight = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
        canvasDirtyRef.current = true;
      }
    };

    syncCanvasSize();
    window.addEventListener('resize', syncCanvasSize, { passive: true });
    return () => window.removeEventListener('resize', syncCanvasSize);
  }, [prefersReducedMotion, hasLoadError, isInitialReady]);

  // Pause RAF drawing whenever hero section is scrolled off-screen
  useEffect(() => {
    if (prefersReducedMotion || hasLoadError || !sectionRef.current) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );

    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [prefersReducedMotion, hasLoadError, isInitialReady]);

  // RAF render loop: lerps frame progress smoothly and only draws on frame change
  useEffect(() => {
    if (prefersReducedMotion || hasLoadError || !isInitialReady) return undefined;

    let rafId = null;

    const renderLoop = () => {
      if (isVisibleRef.current) {
        const current = lerpedFrameRef.current;
        const target = targetFrameRef.current;
        const diff = target - current;

        if (Math.abs(diff) > 0.05) {
          lerpedFrameRef.current = current + diff * 0.14;
        } else {
          lerpedFrameRef.current = target;
        }

        let desiredFrame = Math.min(
          totalFrames,
          Math.max(1, Math.round(lerpedFrameRef.current))
        );

        // Mobile uses every 2nd frame (1, 3, 5, ..., 299)
        if (isMobileRef.current && desiredFrame % 2 === 0) {
          desiredFrame = Math.max(1, desiredFrame - 1);
        }

        if (desiredFrame !== lastDrawnFrameRef.current || canvasDirtyRef.current) {
          const img = findNearestLoadedFrame(desiredFrame);
          const canvas = canvasRef.current;

          if (img && canvas) {
            const ctx = canvas.getContext('2d', { alpha: false });
            if (ctx) {
              const cw = canvas.width;
              const ch = canvas.height;

              // Scale source crop proportionally if mobile 800px frames are loaded
              const ratioX = img.naturalWidth / 1280;
              const ratioY = img.naturalHeight / 720;
              const sw = cropWidth * ratioX;
              const sh = cropHeight * ratioY;

              // Cover fit centered on the cropped 1130x636 top-left region (watermark excluded)
              const scale = Math.max(cw / sw, ch / sh);
              const dw = sw * scale;
              const dh = sh * scale;
              const dx = (cw - dw) / 2;
              const dy = (ch - dh) / 2;

              ctx.drawImage(img, 0, 0, sw, sh, dx, dy, dw, dh);

              lastDrawnFrameRef.current = desiredFrame;
              canvasDirtyRef.current = false;
            }
          }
        }
      }

      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion, hasLoadError, isInitialReady, findNearestLoadedFrame]);

  // GSAP ScrollTrigger 600vh pin + scrub synced with Lenis
  useEffect(() => {
    if (prefersReducedMotion || hasLoadError || !isInitialReady || !sectionRef.current) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top top',
        end: () => `+=${window.innerHeight * 6}`,
        pin: true,
        scrub: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate(self) {
          const nextTarget = 1 + self.progress * (totalFrames - 1);
          targetFrameRef.current = nextTarget;

          const scrolledNow = self.progress > 0.015;
          setHasScrolled((prev) => (prev === scrolledNow ? prev : scrolledNow));

          const exactFrame = Math.min(
            totalFrames,
            Math.max(1, Math.round(nextTarget))
          );
          const nextPhase = getPhaseForFrame(exactFrame);
          setActivePhase((prev) => (prev === nextPhase ? prev : nextPhase));
        },
      });

      ScrollTrigger.refresh();
    }, sectionRef);

    return () => {
      ctx.revert();
    };
  }, [prefersReducedMotion, hasLoadError, isInitialReady]);

  const navigateToLibrary = () => {
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/library?q=${encodeURIComponent(trimmed)}` : '/library');
  };

  const handleExploreClick = () => {
    navigateToLibrary();
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    navigateToLibrary();
  };

  const handleOpenRecipeBook = (dishId) => {
    const slug = HERO_RECIPE_SLUGS[dishId] || dishId;
    navigate(`/recipes/${slug}`);
  };

  // Fallback Layout (prefers-reduced-motion OR image load failure): static 6-dish poster grid
  if (prefersReducedMotion || hasLoadError) {
    return (
      <section
        ref={sectionRef}
        aria-label="Featured dishes"
        className="bg-bg pt-24 pb-16 sm:pt-28"
      >
        <div className="wrap flex flex-col gap-12">
          <div className="flex max-w-2xl flex-col gap-5">
            <span className="inline-flex w-fit items-center rounded-pill border border-line bg-surface px-3 py-1 text-[13px] font-medium text-ink">
              6 signature dishes · Static preview
            </span>

            <h1>Pick a dish, open the book, cook with confidence</h1>

            <p className="text-[18px] leading-relaxed text-muted">
              Explore normal and healthier low-oil versions, nutrition estimates, curated videos, and a recipe-grounded AI tutor.
            </p>

            <form
              onSubmit={handleSearchSubmit}
              className="flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <label htmlFor="hero-search-static" className="sr-only">
                Search for a dish or ingredient
              </label>
              <input
                id="hero-search-static"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search biryani, pizza, ramen..."
                className="rb-input h-12 sm:flex-1"
              />
              <Button
                type="button"
                variant="primary"
                className="h-12"
                onClick={handleExploreClick}
              >
                Explore recipes
              </Button>
            </form>

            <div className="flex flex-wrap gap-2">
              {TRUST_CHIPS.map((label) => (
                <Chip key={label} className="pointer-events-none">
                  {label}
                </Chip>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {HERO_DISHES.map((dish) => (
              <Card
                key={dish.id}
                accentColor={dish.accentVar}
                className="flex flex-col overflow-hidden p-0"
              >
                <div className="aspect-video w-full overflow-hidden bg-ink">
                  <img
                    src={dish.posterDesktop}
                    alt={dish.alt}
                    loading="lazy"
                    className="h-full w-full origin-top-left scale-[1.14] object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between gap-4 p-6">
                  <div className="flex flex-col gap-2">
                    <span className="text-[13px] font-medium text-muted">
                      {dish.number} / 06
                    </span>
                    <h3 className="font-display text-[24px] font-medium text-ink">
                      {dish.name}
                    </h3>
                    <p className="text-[15px] leading-relaxed text-muted">
                      {dish.tagline}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => handleOpenRecipeBook(dish.id)}
                    style={{
                      borderColor: `color-mix(in oklab, ${dish.accentVar} 40%, transparent)`,
                    }}
                  >
                    Open recipe book
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const activeDish = activePhase > 0 ? HERO_DISHES[activePhase - 1] : null;
  const activeGlowColor = activeDish
    ? activeDish.accentVar
    : 'var(--color-accent)';

  return (
    <section
      ref={sectionRef}
      aria-label="Cinematic dish showcase"
      className="relative h-[100svh] w-full overflow-hidden bg-ink text-card"
    >
      {/* Loading Screen Overlay with ChefMascot + Progress Bar (until first 30 frames ready) */}
      {!isInitialReady && (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-ink px-6 text-center text-card"
        >
          <ChefMascot className="scale-90" />
          <div className="flex w-full max-w-xs flex-col gap-3">
            <div className="flex items-center justify-between text-[13px] font-medium text-card/85">
              <span>Preparing kitchen frames...</span>
              <span className="tabular-nums">{loadProgress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-pill bg-card/15">
              <div
                className="h-full rounded-pill bg-accent transition-[width] duration-150 ease-out"
                style={{ width: `${loadProgress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Full-bleed Retina <canvas> */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      />

      {/* Strong Left-Weighted Dark Gradient Overlay for Crisp White Text Contrast */}
      <div className="hero-video-scrim pointer-events-none absolute inset-0" aria-hidden="true" />

      {/* Subtle Soft Dish Glow on the Left */}
      <div
        className="pointer-events-none absolute -left-24 top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full opacity-25 blur-3xl transition-colors duration-slow ease-ui"
        style={{ backgroundColor: activeGlowColor }}
        aria-hidden="true"
      />

      {/* Foreground Content Grid */}
      <div className="wrap relative z-10 flex h-full items-center justify-between gap-6 pt-16 sm:pt-[72px]">
        {/* Left Text Region (Phase 0 vs Phases 1-6 crossfading smoothly with transform & opacity only) */}
        <div className="relative flex w-full max-w-xl items-center">
          {/* Phase 0: Dark Kitchen Intro Copy */}
          <div
            className={`w-full transition-[opacity,transform] duration-fast ease-ui ${
              activePhase === 0
                ? 'pointer-events-auto translate-y-0 opacity-100'
                : 'pointer-events-none absolute inset-x-0 -translate-y-4 opacity-0'
            }`}
            aria-hidden={activePhase !== 0}
          >
            <div className="flex flex-col gap-5">
              <span className="inline-flex w-fit items-center gap-2 rounded-pill border border-card/20 bg-ink/55 px-3 py-1 text-[13px] font-medium text-card/90">
                <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
                <span>6 signature dishes · Interactive 3D books</span>
              </span>

              <h1 className="text-[38px] leading-[1.04] text-card sm:text-[52px] lg:text-[62px]">
                Pick a dish, open the book, cook with confidence
              </h1>

              <p className="max-w-lg text-[17px] leading-relaxed text-card/85 sm:text-[18px]">
                Scroll through six signature dishes, switch between classic and healthier low-oil recipes, and get guided answers from your AI tutor.
              </p>

              <form
                onSubmit={handleSearchSubmit}
                className="flex flex-col gap-3 sm:flex-row sm:items-center"
              >
                <label htmlFor="hero-search" className="sr-only">
                  Search dishes, ingredients, or cuisines
                </label>
                <input
                  id="hero-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search biryani, pizza, ramen..."
                  className="rb-input h-12 border-card/25 bg-ink/55 text-card placeholder:text-card/65 hover:border-card/50 focus:border-card sm:flex-1"
                />
                <Button
                  type="button"
                  variant="primary"
                  className="h-12 px-6"
                  onClick={handleExploreClick}
                >
                  Explore recipes
                </Button>
              </form>

              <div className="flex flex-wrap gap-2 pt-1">
                {TRUST_CHIPS.map((label) => (
                  <Chip
                    key={label}
                    className="pointer-events-none border-card/20 bg-ink/50 text-card/90"
                  >
                    {label}
                  </Chip>
                ))}
              </div>
            </div>
          </div>

          {/* Phases 1 to 6: Individual Dish Overlay */}
          {HERO_DISHES.map((dish, index) => {
            const isActive = activePhase === index + 1;
            return (
              <div
                key={dish.id}
                className={`w-full transition-[opacity,transform] duration-fast ease-ui ${
                  isActive
                    ? 'pointer-events-auto translate-y-0 opacity-100'
                    : 'pointer-events-none absolute inset-x-0 translate-y-4 opacity-0'
                }`}
                aria-hidden={!isActive}
              >
                <div className="flex flex-col items-start gap-5">
                  <span
                    className="inline-flex items-center gap-2 rounded-pill border px-3.5 py-1 text-[13px] font-medium text-card"
                    style={{
                      borderColor: `color-mix(in oklab, ${dish.accentVar} 65%, transparent)`,
                      backgroundColor: `color-mix(in oklab, ${dish.accentVar} 26%, color-mix(in oklab, var(--color-ink) 72%, transparent))`,
                    }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: dish.accentVar }}
                      aria-hidden="true"
                    />
                    <span>{dish.number} / 06</span>
                  </span>

                  <h2 className="font-display text-[48px] leading-[1.02] tracking-tight text-card sm:text-[64px] lg:text-[72px]">
                    {dish.name}
                  </h2>

                  <p className="max-w-md text-[18px] leading-relaxed text-card/90 sm:text-[20px]">
                    {dish.tagline}
                  </p>

                  <Button
                    type="button"
                    variant="primary"
                    className="mt-1 h-12 px-6"
                    onClick={() => handleOpenRecipeBook(dish.id)}
                    style={{
                      backgroundColor: dish.accentVar,
                      color: 'var(--color-accent-ink)',
                    }}
                  >
                    Open recipe book
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Scroll Hint During Phase 0 (fades out cleanly once scrolling starts) */}
      <div
        aria-hidden={hasScrolled}
        className={`pointer-events-none absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1.5 text-[12px] font-medium text-card/80 transition-opacity duration-fast ease-ui ${
          hasScrolled || activePhase > 0 ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <span>Scroll</span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-bounce"
          aria-hidden="true"
        >
          <path d="M12 5v14M19 12l-7 7-7-7" />
        </svg>
      </div>
    </section>
  );
}
