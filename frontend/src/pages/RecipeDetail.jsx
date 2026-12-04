import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { fetchRecipeBySlug } from '../lib/recipesApi';
import {
  formatDietLabel,
  formatDifficulty,
  formatDuration,
  formatTimerSeconds,
  getPlaceholderGradientStyle,
  resolveAccentCssVar,
} from '../lib/recipePresentation';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ChefMascot } from '../components/ChefMascot';
import { BookScene } from '../components/book/BookScene';
import { VersionToggle } from '../components/recipe/VersionToggle';
import { IngredientsPanel } from '../components/recipe/IngredientsPanel';
import { NutritionSummary } from '../components/recipe/NutritionSummary';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

const SIMPLE_VIEW_STORAGE_KEY = 'rb_simple_view';

function supportsCss3D() {
  if (typeof window === 'undefined' || typeof CSS === 'undefined') return true;
  try {
    return CSS.supports('transform-style', 'preserve-3d');
  } catch {
    return false;
  }
}

/**
 * Recipe Detail page ("/recipes/:slug").
 * Renders the interactive CSS 3D Recipe Book by default, with a persistent
 * "Simple view" fallback and automatic CSS 3D feature detection.
 */
export function RecipeDetail() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [recipe, setRecipe] = useState(null);
  const [activeVersion, setActiveVersion] = useState('normal');
  const [servings, setServings] = useState(2);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const [isSimpleView, setIsSimpleView] = useState(() => {
    if (!supportsCss3D()) return true;
    try {
      return window.sessionStorage.getItem(SIMPLE_VIEW_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggleSimpleView = useCallback((nextSimple) => {
    setIsSimpleView(nextSimple);
    try {
      window.sessionStorage.setItem(
        SIMPLE_VIEW_STORAGE_KEY,
        nextSimple ? 'true' : 'false'
      );
    } catch {
      // Ignore storage errors
    }
  }, []);

  const initialPage = Number.parseInt(searchParams.get('p') || '1', 10) || 1;

  const handleBookPageChange = useCallback(
    (nextPage) => {
      const currentP = searchParams.get('p');
      const nextP = String(nextPage);
      if (currentP === nextP) return;
      const next = new URLSearchParams(searchParams);
      if (nextPage <= 1) {
        next.delete('p');
      } else {
        next.set('p', nextP);
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    if (!slug) return undefined;
    const controller = new AbortController();

    setIsLoading(true);
    setNotFound(false);
    setErrorMessage('');

    fetchRecipeBySlug(slug, { signal: controller.signal })
      .then((data) => {
        setRecipe(data);
        setServings(Number(data?.servings || 2));
        if (data?.versions?.normal) {
          setActiveVersion('normal');
        } else if (data?.versions?.healthy) {
          setActiveVersion('healthy');
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        if (err?.status === 404) {
          setNotFound(true);
        } else {
          setErrorMessage(
            err?.message || 'Unable to load this recipe right now.'
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [slug, reloadNonce]);

  useEffect(() => {
    if (recipe?.title) {
      document.title = `${recipe.title} — Recipe Book`;
    } else if (notFound) {
      document.title = 'Recipe Not Found — Recipe Book';
    } else {
      document.title = 'Recipe — Recipe Book';
    }
  }, [recipe?.title, notFound]);

  const versions = recipe?.versions || {};
  const normalVersion = versions.normal || null;
  const healthyVersion = versions.healthy || null;
  const currentVersionData =
    activeVersion === 'healthy'
      ? healthyVersion || normalVersion
      : normalVersion || healthyVersion;

  const accentVar = resolveAccentCssVar(recipe?.accent_color);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <Navbar />

      <main className="flex-1 pb-20 pt-24 sm:pt-28">
        <div className="wrap flex flex-col gap-8">
          {/* Top navigation link */}
          <div>
            <Link
              to="/library"
              className="inline-flex h-11 items-center gap-2 rounded-sm border border-line bg-card px-4 text-[14px] font-medium text-ink transition-colors duration-fast hover:bg-surface"
            >
              <span aria-hidden="true">←</span>
              <span>Back to Library</span>
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              <Card loading className="h-[340px]" />
              <Card loading className="h-[340px]" />
            </div>
          ) : notFound ? (
            <Card className="mx-auto flex max-w-xl flex-col items-center gap-4 px-6 py-10 text-center">
              <ChefMascot mood="confused" className="scale-90" />
              <div className="flex flex-col gap-2">
                <h1 className="m-0 font-display text-[30px] font-medium text-ink">
                  Recipe not found
                </h1>
                <p className="m-0 text-[16px] leading-relaxed text-muted">
                  This dish might still be in draft mode or the link may have changed.
                </p>
              </div>
              <Link to="/library" className="rb-btn rb-btn--primary">
                Browse Recipe Library
              </Link>
            </Card>
          ) : errorMessage ? (
            <Card className="mx-auto flex max-w-xl flex-col items-center gap-4 px-6 py-10 text-center">
              <ChefMascot mood="sad" className="scale-90" />
              <div className="flex flex-col gap-2">
                <h1 className="m-0 font-display text-[30px] font-medium text-ink">
                  Unable to open recipe
                </h1>
                <p className="m-0 text-[15px] leading-relaxed text-muted">
                  {errorMessage}
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                onClick={() => setReloadNonce((prev) => prev + 1)}
              >
                Try again
              </Button>
            </Card>
          ) : recipe && !isSimpleView ? (
            <>
              {/* 3D Recipe Book View */}
              <div className="flex flex-col gap-5">
                {healthyVersion && (
                  <div className="flex justify-center">
                    <VersionToggle
                      activeVersion={activeVersion}
                      hasNormalVersion={Boolean(normalVersion)}
                      hasHealthyVersion={Boolean(healthyVersion)}
                      notes=""
                      onChange={setActiveVersion}
                    />
                  </div>
                )}

                <BookScene
                  recipe={recipe}
                  versionData={currentVersionData}
                  normalVersion={normalVersion}
                  healthyVersion={healthyVersion}
                  activeVersion={activeVersion}
                  servings={servings}
                  onServingsChange={setServings}
                  initialPage={initialPage}
                  onPageChange={handleBookPageChange}
                  onSwitchToSimpleView={() => toggleSimpleView(true)}
                  prefersReducedMotion={prefersReducedMotion}
                />
              </div>
            </>
          ) : recipe ? (
            <>
              {/* Flat Simple View */}
              <div className="flex justify-end">
                {supportsCss3D() && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => toggleSimpleView(false)}
                    className="h-10 px-4 text-[14px]"
                  >
                    Open 3D book view
                  </Button>
                )}
              </div>

              {/* Hero summary row */}
              <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
                {/* Visual cover */}
                <div className="overflow-hidden rounded-lg border border-line bg-surface lg:col-span-5">
                  <div className="aspect-[4/3] w-full overflow-hidden">
                    {recipe.image_url ? (
                      <img
                        src={recipe.image_url}
                        alt={recipe.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center"
                        style={getPlaceholderGradientStyle(recipe.accent_color)}
                      >
                        <span
                          className="text-[76px] leading-none select-none"
                          aria-hidden="true"
                        >
                          {recipe.emoji || '🍽️'}
                        </span>
                        <span className="rounded-pill border border-line bg-card/85 px-3 py-1 text-[13px] font-medium text-ink">
                          {recipe.cuisine} · {recipe.category}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Dish summary & Normal/Healthy toggle */}
                <div className="flex flex-col gap-5 lg:col-span-7">
                  <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-card px-3 py-1 text-ink"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: accentVar }}
                        aria-hidden="true"
                      />
                      <span>{recipe.category}</span>
                    </span>
                    <span className="rounded-pill border border-line bg-card px-3 py-1 text-ink">
                      {recipe.cuisine}
                    </span>
                    <span
                      className={`rounded-pill border px-3 py-1 ${
                        recipe.diet_type === 'veg'
                          ? 'border-green/25 bg-green-soft text-green'
                          : 'border-accent/25 bg-surface text-accent'
                      }`}
                    >
                      {formatDietLabel(recipe.diet_type)}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    <h1 className="m-0">{recipe.title}</h1>
                    <p className="m-0 max-w-2xl text-[17px] leading-relaxed text-muted">
                      {recipe.description}
                    </p>
                  </div>

                  {/* Prep / Cook / Total / Difficulty stats */}
                  <div className="grid grid-cols-2 gap-3 rounded-md border border-line bg-card p-4 sm:grid-cols-4">
                    <div>
                      <span className="block text-[12px] font-medium text-muted">
                        Prep time
                      </span>
                      <span className="text-[16px] font-medium text-ink">
                        {formatDuration(recipe.prep_minutes)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[12px] font-medium text-muted">
                        Cook time
                      </span>
                      <span className="text-[16px] font-medium text-ink">
                        {formatDuration(recipe.cook_minutes)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[12px] font-medium text-muted">
                        Total time
                      </span>
                      <span className="text-[16px] font-medium text-ink">
                        {formatDuration(recipe.total_minutes)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[12px] font-medium text-muted">
                        Difficulty
                      </span>
                      <span className="text-[16px] font-medium text-ink">
                        {formatDifficulty(recipe.difficulty)}
                      </span>
                    </div>
                  </div>

                  {healthyVersion && (
                    <VersionToggle
                      activeVersion={activeVersion}
                      hasNormalVersion={Boolean(normalVersion)}
                      hasHealthyVersion={Boolean(healthyVersion)}
                      notes={currentVersionData?.notes || ''}
                      onChange={setActiveVersion}
                    />
                  )}

                  {Array.isArray(recipe.tags) && recipe.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {recipe.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-pill border border-line bg-surface px-3 py-1 text-[13px] text-muted"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Step 4 3D book placeholder banner */}
              <Card
                accentColor={accentVar}
                className="flex flex-col items-start justify-between gap-4 bg-surface/65 p-5 sm:flex-row sm:items-center sm:px-6"
              >
                <div className="flex flex-col gap-1">
                  <span className="text-[13px] font-medium text-accent">
                    Coming in the next release
                  </span>
                  <h2 className="m-0 font-display text-[20px] font-medium text-ink">
                    3D recipe book view coming soon
                  </h2>
                  <p className="m-0 text-[14px] text-muted">
                    Soon you will flip open this dish as an animated 3D book with YouTube tutorials and an interactive AI cooking tutor beside it.
                  </p>
                </div>
                <span className="shrink-0 rounded-pill border border-line-strong bg-card px-3.5 py-1.5 text-[13px] font-medium text-muted">
                  Flat preview active
                </span>
              </Card>

              {/* Main Recipe Content Grid: Ingredients + Steps + Nutrition */}
              {currentVersionData && (
                <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
                  {/* Left Column: Ingredients (with servings scaler) & Nutrition */}
                  <div className="flex flex-col gap-6 lg:col-span-5">
                    <IngredientsPanel
                      ingredients={currentVersionData.ingredients}
                      baseServings={recipe.servings}
                      servings={servings}
                      onServingsChange={setServings}
                    />

                    <NutritionSummary
                      activeVersion={activeVersion}
                      normalVersion={normalVersion}
                      healthyVersion={healthyVersion}
                    />
                  </div>

                  {/* Right Column: Step-by-step instructions */}
                  <Card className="flex flex-col gap-5 p-6 lg:col-span-7">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-4">
                      <div>
                        <h2 className="m-0 font-display text-[24px] font-medium text-ink">
                          Method
                        </h2>
                        <p className="m-0 mt-0.5 text-[14px] text-muted">
                          {currentVersionData.steps.length} guided cooking steps
                        </p>
                      </div>
                    </div>

                    <ol className="m-0 flex list-none flex-col divide-y divide-line p-0">
                      {currentVersionData.steps.map((step) => {
                        const timerLabel = formatTimerSeconds(step.timer_seconds);
                        return (
                          <li
                            key={step.id || step.step_number}
                            className="flex gap-4 py-5 first:pt-1 last:pb-1"
                          >
                            <span
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface text-[13px] font-medium tabular-nums text-ink"
                            >
                              {String(step.step_number).padStart(2, '0')}
                            </span>

                            <div className="flex flex-1 flex-col gap-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="m-0 font-display text-[19px] font-medium text-ink">
                                  {step.title}
                                </h3>

                                {timerLabel && (
                                  <span className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-yellow-soft px-2.5 py-0.5 text-[12px] font-medium text-yellow-ink">
                                    <span aria-hidden="true">⏱</span>
                                    <span>{timerLabel}</span>
                                  </span>
                                )}
                              </div>

                              <p className="m-0 text-[16px] leading-relaxed text-ink/85">
                                {step.instruction}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </Card>
                </section>
              )}
            </>
          ) : null}
        </div>
      </main>

      <Footer />
    </div>
  );
}
