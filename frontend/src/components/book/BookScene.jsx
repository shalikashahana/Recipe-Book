import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  buildBookPages,
  clampPageNumber,
  pairPagesIntoSpreads,
} from '../../lib/bookPagination';
import { BookCover } from './BookCover';
import { BookPage } from './BookPage';
import { PageLeaf } from './PageLeaf';
import { BookControls } from './BookControls';
import { IntroPage } from './IntroPage';
import { IngredientsPage } from './IngredientsPage';
import { StepsPage } from './StepsPage';
import { NutritionPage } from './NutritionPage';
import { ClosingPage } from './ClosingPage';
import { TutorialPlayerPage } from './TutorialPlayerPage';
import { TutorialAlternativesPage } from './TutorialAlternativesPage';

/**
 * Interactive CSS 3D Recipe Book Stage.
 * - Starts closed with "Open the book" cover animation (~1s) unless ?p= > 1
 * - Desktop: 2-page spread with 3D turning leaf; Phone (<768px): single page with swipe
 * - Supports click, drag/swipe, arrow keys, mouse parallax, and reduced motion
 */
export function BookScene({
  recipe,
  versionData,
  normalVersion,
  healthyVersion,
  activeVersion,
  servings,
  onServingsChange,
  initialPage = 1,
  onPageChange,
  onSwitchToSimpleView,
  prefersReducedMotion = false,
}) {
  const stageRef = useRef(null);
  const activePageRef = useRef(null);
  const dragStartXRef = useRef(null);

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [isOpen, setIsOpen] = useState(() => Number(initialPage) > 1);
  const [isOpening, setIsOpening] = useState(false);
  const [currentPage, setCurrentPage] = useState(() => Number(initialPage) || 1);
  const [flipState, setFlipState] = useState(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const videos = useMemo(
    () => (Array.isArray(recipe?.videos) ? recipe.videos : []),
    [recipe?.videos]
  );
  const [selectedVideo, setSelectedVideo] = useState(
    () => videos.find((v) => v.is_primary) || videos[0] || null
  );

  useEffect(() => {
    setSelectedVideo(videos.find((v) => v.is_primary) || videos[0] || null);
  }, [videos]);

  // Track responsive mobile (<768px) vs desktop spread
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    setIsMobile(mq.matches);
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const pages = useMemo(
    () =>
      buildBookPages(recipe, versionData, {
        activeVersion,
        normalVersion,
        healthyVersion,
      }),
    [recipe, versionData, activeVersion, normalVersion, healthyVersion]
  );

  const spreads = useMemo(() => pairPagesIntoSpreads(pages), [pages]);
  const totalPages = pages.length;

  // Keep currentPage clamped when switching versions or resizing
  const safePage = clampPageNumber(currentPage, totalPages);
  useEffect(() => {
    if (safePage !== currentPage) {
      setCurrentPage(safePage);
    }
  }, [safePage, currentPage]);

  // Sync ?p= URL parameter
  useEffect(() => {
    if (onPageChange && isOpen) {
      onPageChange(safePage);
    }
  }, [safePage, isOpen, onPageChange]);

  const activeSpreadIndex = Math.floor((safePage - 1) / 2);
  const activeSpread = spreads[activeSpreadIndex] || { left: null, right: null };
  const singlePage = pages[safePage - 1] || null;

  const canPrev = isMobile ? safePage > 1 : activeSpreadIndex > 0;
  const canNext = isMobile
    ? safePage < totalPages
    : activeSpreadIndex < spreads.length - 1;

  const focusActivePage = useCallback(() => {
    requestAnimationFrame(() => {
      if (activePageRef.current) {
        activePageRef.current.focus({ preventScroll: true });
      }
    });
  }, []);

  const announcePage = useCallback(
    (nextPageNum) => {
      if (isMobile) {
        setLiveAnnouncement(`Page ${nextPageNum} of ${totalPages}`);
      } else {
        const left = nextPageNum % 2 === 0 ? nextPageNum - 1 : nextPageNum;
        const right = Math.min(totalPages, left + 1);
        setLiveAnnouncement(
          left === right
            ? `Page ${left} of ${totalPages}`
            : `Pages ${left} to ${right} of ${totalPages}`
        );
      }
    },
    [isMobile, totalPages]
  );

  const jumpToTutorial = useCallback(() => {
    const idx = pages.findIndex((p) => p.type === 'tutorial-player');
    if (idx === -1) return;
    const targetPageNum = idx + 1;
    setCurrentPage(targetPageNum);
    announcePage(targetPageNum);
    focusActivePage();
  }, [pages, announcePage, focusActivePage]);

  const renderPageContent = useCallback(
    (page) => {
      if (!page) return null;
      switch (page.type) {
        case 'intro':
          return (
            <IntroPage
              recipe={page.recipe}
              hasHealthyVersion={Boolean(healthyVersion)}
              onWatchTutorial={jumpToTutorial}
            />
          );
        case 'ingredients':
          return (
            <IngredientsPage
              ingredients={page.ingredients}
              baseServings={recipe?.servings}
              servings={servings}
              onServingsChange={onServingsChange}
              isContinuation={page.isContinuation}
            />
          );
        case 'steps':
          return <StepsPage steps={page.steps} />;
        case 'kitchen-note':
          return (
            <div className="flex h-full flex-col justify-center gap-3 text-center">
              <span className="text-[36px] leading-none" aria-hidden="true">
                {recipe?.emoji || '🍽️'}
              </span>
              <h2 className="m-0 font-display text-[22px] font-medium text-ink">
                Ready for the tutorial?
              </h2>
              <p className="m-0 text-[14px] text-muted">
                Turn the page to watch the step-by-step video guide.
              </p>
            </div>
          );
        case 'tutorial-player':
          return (
            <TutorialPlayerPage
              recipeTitle={page.recipeTitle}
              activeVideo={selectedVideo}
            />
          );
        case 'tutorial-alternatives':
          return (
            <TutorialAlternativesPage
              recipeTitle={page.recipeTitle}
              videos={videos}
              activeVideoId={selectedVideo?.youtube_id || ''}
              onSelectVideo={setSelectedVideo}
            />
          );
        case 'nutrition':
          return (
            <NutritionPage
              versionData={page.versionData}
              activeVersion={page.activeVersion}
            />
          );
        case 'closing':
          return (
            <ClosingPage
              activeVersion={page.activeVersion}
              notes={page.notes}
              description={page.description}
            />
          );
        default:
          return null;
      }
    },
    [
      healthyVersion,
      jumpToTutorial,
      recipe?.servings,
      recipe?.emoji,
      servings,
      onServingsChange,
      selectedVideo,
      videos,
    ]
  );

  const handleOpenBook = useCallback(() => {
    if (isOpen || isOpening) return;
    if (prefersReducedMotion) {
      setIsOpen(true);
      announcePage(1);
      focusActivePage();
      return;
    }

    setIsOpening(true);
    setTimeout(() => {
      setIsOpen(true);
      setIsOpening(false);
      announcePage(1);
      focusActivePage();
    }, 520);
  }, [isOpen, isOpening, prefersReducedMotion, announcePage, focusActivePage]);

  const handleCloseBook = useCallback(() => {
    setFlipState(null);
    setIsOpen(false);
    setCurrentPage(1);
    if (onPageChange) onPageChange(1);
    setLiveAnnouncement('Book closed');
  }, [onPageChange]);

  const goNext = useCallback(() => {
    if (!isOpen || !canNext || flipState) return;
    const nextPageNum = isMobile
      ? safePage + 1
      : (activeSpreadIndex + 1) * 2 + 1;

    if (isMobile || prefersReducedMotion) {
      setCurrentPage(nextPageNum);
      announcePage(nextPageNum);
      focusActivePage();
      return;
    }

    const nextSpread = spreads[activeSpreadIndex + 1];
    setFlipState({
      direction: 'next',
      frontPage: activeSpread.right,
      backPage: nextSpread?.left || null,
      targetPage: nextPageNum,
    });
  }, [
    isOpen,
    canNext,
    flipState,
    isMobile,
    safePage,
    activeSpreadIndex,
    prefersReducedMotion,
    spreads,
    activeSpread.right,
    announcePage,
    focusActivePage,
  ]);

  const goPrev = useCallback(() => {
    if (!isOpen || !canPrev || flipState) return;
    const prevPageNum = isMobile
      ? safePage - 1
      : (activeSpreadIndex - 1) * 2 + 1;

    if (isMobile || prefersReducedMotion) {
      setCurrentPage(prevPageNum);
      announcePage(prevPageNum);
      focusActivePage();
      return;
    }

    const prevSpread = spreads[activeSpreadIndex - 1];
    setFlipState({
      direction: 'prev',
      frontPage: prevSpread?.right || null,
      backPage: activeSpread.left,
      targetPage: prevPageNum,
    });
  }, [
    isOpen,
    canPrev,
    flipState,
    isMobile,
    safePage,
    activeSpreadIndex,
    prefersReducedMotion,
    spreads,
    activeSpread.left,
    announcePage,
    focusActivePage,
  ]);

  // Keyboard arrow navigation when no form input is focused
  useEffect(() => {
    const handleKeyDown = (event) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      const isEditable =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        document.activeElement?.isContentEditable;
      if (isEditable) return;

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goNext, goPrev]);

  // Subtle damped mouse parallax on desktop fine pointers
  const handleMouseMove = (event) => {
    if (prefersReducedMotion || isMobile || !stageRef.current) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;

    setTilt({
      rx: Number((-ny * 2.2).toFixed(2)),
      ry: Number((nx * 2.6).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  // Swipe / drag gesture handlers
  const handlePointerDown = (event) => {
    dragStartXRef.current = event.clientX;
  };

  const handlePointerUp = (event) => {
    if (dragStartXRef.current === null) return;
    const deltaX = event.clientX - dragStartXRef.current;
    dragStartXRef.current = null;

    if (Math.abs(deltaX) < 48) return;
    if (deltaX < 0) {
      goNext();
    } else {
      goPrev();
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <BookControls
        isOpen={isOpen}
        isMobile={isMobile}
        currentPage={safePage}
        totalPages={totalPages}
        canPrev={canPrev}
        canNext={canNext}
        onPrev={goPrev}
        onNext={goNext}
        onCloseBook={handleCloseBook}
        onSwitchToSimpleView={onSwitchToSimpleView}
      />

      {/* Screen-reader page change announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* 3D Book Stage */}
      <div
        ref={stageRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        className="rb-book-perspective relative mx-auto w-full overflow-x-clip py-4 select-none sm:py-6"
      >
        <motion.div
          animate={{
            rotateX: tilt.rx,
            rotateY: tilt.ry,
          }}
          transition={{ type: 'spring', stiffness: 160, damping: 24 }}
          className="rb-book-3d mx-auto w-full"
        >
          {!isOpen ? (
            <motion.div
              animate={
                isOpening && !prefersReducedMotion
                  ? { rotateY: -35, scale: 1.03, opacity: 0.7 }
                  : { rotateY: 0, scale: 1, opacity: 1 }
              }
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: 'left center' }}
            >
              <BookCover
                recipe={recipe}
                onOpen={handleOpenBook}
                isOpening={isOpening}
              />
            </motion.div>
          ) : isMobile ? (
            /* Mobile: Single-page swipeable view */
            <div className="mx-auto h-[540px] w-full max-w-[440px]">
              <BookPage
                side="single"
                pageNumber={safePage}
                totalPages={totalPages}
                pageRef={activePageRef}
              >
                {renderPageContent(singlePage)}
              </BookPage>
            </div>
          ) : (
            /* Desktop & Tablet: 2-page open spread */
            <div className="rb-book-3d relative mx-auto grid h-[560px] w-full max-w-[980px] grid-cols-2 rounded-lg shadow-hover lg:h-[600px]">
              {/* Left Page */}
              <div className="relative h-full">
                <BookPage
                  side="left"
                  pageNumber={activeSpread.left?.pageNumber}
                  totalPages={totalPages}
                  pageRef={activePageRef}
                >
                  {renderPageContent(activeSpread.left)}
                </BookPage>

                {canPrev && (
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Turn to previous spread"
                    className="absolute inset-y-0 left-0 z-20 w-8 cursor-pointer bg-transparent"
                  />
                )}
              </div>

              {/* Right Page */}
              <div className="relative h-full">
                <BookPage
                  side="right"
                  pageNumber={activeSpread.right?.pageNumber}
                  totalPages={totalPages}
                >
                  {renderPageContent(activeSpread.right)}
                </BookPage>

                {canNext && (
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Turn to next spread"
                    className="absolute inset-y-0 right-0 z-20 w-8 cursor-pointer bg-transparent"
                  />
                )}
              </div>

              {/* Animated 3D Page Leaf */}
              {flipState && (
                <PageLeaf
                  direction={flipState.direction}
                  prefersReducedMotion={prefersReducedMotion}
                  frontContent={
                    <div className="h-full p-6">
                      {renderPageContent(flipState.frontPage)}
                    </div>
                  }
                  backContent={
                    <div className="h-full p-6">
                      {renderPageContent(flipState.backPage)}
                    </div>
                  }
                  onComplete={() => {
                    const target = flipState.targetPage;
                    setFlipState(null);
                    setCurrentPage(target);
                    announcePage(target);
                    focusActivePage();
                  }}
                />
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
