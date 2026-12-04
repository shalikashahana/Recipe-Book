import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  fetchCategories,
  fetchRecipes,
  searchRecipes,
} from '../lib/recipesApi';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ChefMascot } from '../components/ChefMascot';
import { FilterBar } from '../components/library/FilterBar';
import { RecipeBookCard } from '../components/library/RecipeBookCard';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

const PAGE_SIZE = 24;

/**
 * Recipe Library page ("/library").
 * Syncs search query and all filters with URL query parameters so filtered results
 * are shareable and browser Back/Forward navigation works naturally.
 */
export function Library() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(
    () => ({
      q: (searchParams.get('q') || '').trim(),
      category: (searchParams.get('category') || '').trim(),
      cuisine: (searchParams.get('cuisine') || '').trim(),
      diet: (searchParams.get('diet') || '').trim(),
      maxTime: (searchParams.get('max_time') || '').trim(),
      difficulty: (searchParams.get('difficulty') || '').trim(),
      healthyOnly: searchParams.get('healthy_only') === 'true',
    }),
    [searchParams]
  );

  const [searchInput, setSearchInput] = useState(filters.q);
  const [page, setPage] = useState(1);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [categoriesData, setCategoriesData] = useState({
    categories: [],
    cuisines: [],
  });

  const [recipes, setRecipes] = useState([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Keep search input synchronized with browser history navigation or external URL updates
  useEffect(() => {
    setSearchInput(filters.q);
  }, [filters.q]);

  // Dynamic page title reflecting active search/filter state
  useEffect(() => {
    if (filters.q) {
      document.title = `Search: ${filters.q} — Recipe Book`;
    } else if (filters.category) {
      document.title = `${filters.category} Recipes — Recipe Book`;
    } else {
      document.title = 'Recipe Library — Recipe Book';
    }
  }, [filters.q, filters.category]);

  // Debounce Library inline search box changes into URL ?q=
  useEffect(() => {
    const trimmedInput = searchInput.trim();
    if (trimmedInput === filters.q) return undefined;

    const timerId = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmedInput.length >= 2) {
        next.set('q', trimmedInput);
      } else if (trimmedInput.length === 0) {
        next.delete('q');
      } else {
        return;
      }
      setSearchParams(next, { replace: true });
    }, 300);

    return () => clearTimeout(timerId);
  }, [searchInput, filters.q, searchParams, setSearchParams]);

  // Reset pagination whenever active filters or query change
  useEffect(() => {
    setPage(1);
  }, [
    filters.q,
    filters.category,
    filters.cuisine,
    filters.diet,
    filters.maxTime,
    filters.difficulty,
    filters.healthyOnly,
  ]);

  // Load published category & cuisine counts once
  useEffect(() => {
    const controller = new AbortController();

    fetchCategories({ signal: controller.signal })
      .then((data) => {
        if (data) {
          setCategoriesData({
            categories: Array.isArray(data.categories) ? data.categories : [],
            cuisines: Array.isArray(data.cuisines) ? data.cuisines : [],
          });
        }
      })
      .catch(() => {
        // Non-fatal: filter selects gracefully stay usable if categories fail to load
      });

    return () => controller.abort();
  }, [reloadNonce]);

  // Load paginated recipes (uses trigram /search when q >= 2 chars, otherwise /recipes)
  useEffect(() => {
    const controller = new AbortController();
    const isInitialPage = page === 1;

    if (isInitialPage) {
      setIsLoading(true);
    } else {
      setIsLoadingMore(true);
    }
    setErrorMessage('');

    const apiParams = {
      page,
      page_size: PAGE_SIZE,
      category: filters.category || undefined,
      cuisine: filters.cuisine || undefined,
      diet: filters.diet || undefined,
      max_time: filters.maxTime || undefined,
      difficulty: filters.difficulty || undefined,
      healthy_only: filters.healthyOnly || undefined,
    };

    const request =
      filters.q.length >= 2
        ? searchRecipes({ ...apiParams, q: filters.q }, { signal: controller.signal })
        : fetchRecipes(apiParams, { signal: controller.signal });

    request
      .then((data) => {
        const nextItems = Array.isArray(data?.items) ? data.items : [];
        setTotal(Number(data?.total || 0));
        setRecipes((prev) =>
          isInitialPage ? nextItems : [...prev, ...nextItems]
        );
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        const msg =
          err?.status === 503
            ? err.message ||
              'The recipe database is not connected yet. Please try again shortly.'
            : err?.message || 'Unable to load recipes right now.';
        setErrorMessage(msg);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      });

    return () => controller.abort();
  }, [
    page,
    filters.q,
    filters.category,
    filters.cuisine,
    filters.diet,
    filters.maxTime,
    filters.difficulty,
    filters.healthyOnly,
    reloadNonce,
  ]);

  const handleFilterChange = (updates) => {
    const next = new URLSearchParams(searchParams);

    const paramKeyMap = {
      category: 'category',
      cuisine: 'cuisine',
      diet: 'diet',
      maxTime: 'max_time',
      difficulty: 'difficulty',
      healthyOnly: 'healthy_only',
    };

    Object.entries(updates).forEach(([key, value]) => {
      const paramKey = paramKeyMap[key] || key;
      if (value === true) {
        next.set(paramKey, 'true');
      } else if (!value) {
        next.delete(paramKey);
      } else {
        next.set(paramKey, String(value));
      }
    });

    setSearchParams(next);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const canLoadMore = recipes.length < total;
  const trimmedShortWarning =
    searchInput.trim().length === 1 && searchInput.trim() !== filters.q;

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <Navbar />

      <main className="flex-1 pb-20 pt-24 sm:pt-28">
        <div className="wrap flex flex-col gap-8">
          {/* Editorial page header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex max-w-2xl flex-col gap-2">
              <span className="text-[13px] font-medium text-muted">
                Browse &amp; filter
              </span>
              <h1>Recipe Library</h1>
              <p className="m-0 text-[17px] leading-relaxed text-muted">
                Open any recipe book to inspect ingredients, scale servings, or switch to a lighter low-oil healthy version.
              </p>
            </div>

            {!isLoading && !errorMessage && (
              <p className="m-0 shrink-0 text-[14px] font-medium tabular-nums text-muted">
                Showing {recipes.length} of {total}{' '}
                {total === 1 ? 'recipe' : 'recipes'}
              </p>
            )}
          </div>

          {/* Filter & search controls */}
          <FilterBar
            filters={filters}
            categories={categoriesData.categories}
            cuisines={categoriesData.cuisines}
            searchInput={searchInput}
            onSearchInputChange={setSearchInput}
            onFilterChange={handleFilterChange}
            onReset={handleResetFilters}
          />

          {trimmedShortWarning && (
            <p className="m-0 text-[14px] text-muted">
              Type at least 2 characters to search across titles, ingredients, tags, and cuisines.
            </p>
          )}

          {/* States: Loading Skeletons -> Error -> Empty -> Book Cover Grid */}
          {isLoading ? (
            <div
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              aria-label="Loading recipes"
            >
              {Array.from({ length: 8 }).map((_, idx) => (
                <Card key={idx} loading className="h-[340px]" />
              ))}
            </div>
          ) : errorMessage ? (
            <Card className="mx-auto flex max-w-xl flex-col items-center gap-4 px-6 py-10 text-center">
              <ChefMascot mood="sad" className="scale-90" />
              <div className="flex flex-col gap-2">
                <h2 className="m-0 font-display text-[24px] font-medium text-ink">
                  Unable to load the kitchen shelf
                </h2>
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
          ) : recipes.length === 0 ? (
            <Card className="mx-auto flex max-w-xl flex-col items-center gap-4 px-6 py-10 text-center">
              <ChefMascot mood="confused" className="scale-90" />
              <div className="flex flex-col gap-2">
                <h2 className="m-0 font-display text-[24px] font-medium text-ink">
                  No recipes matched those filters
                </h2>
                <p className="m-0 text-[15px] leading-relaxed text-muted">
                  Try clearing one of your filters or searching a broader ingredient like chicken, rice, or paneer.
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                onClick={handleResetFilters}
              >
                Clear all filters
              </Button>
            </Card>
          ) : (
            <div className="flex flex-col gap-10">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {recipes.map((recipe) => (
                  <RecipeBookCard key={recipe.id} recipe={recipe} />
                ))}
              </div>

              {canLoadMore && (
                <div className="flex flex-col items-center gap-3 pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    loading={isLoadingMore}
                    onClick={() => setPage((prev) => prev + 1)}
                    className="h-12 px-8"
                  >
                    Load more recipes ({total - recipes.length} remaining)
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
