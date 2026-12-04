import React, { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { suggestRecipes } from '../lib/recipesApi';
import {
  getPlaceholderGradientStyle,
  resolveAccentCssVar,
} from '../lib/recipePresentation';
import { Spinner } from './ui/Button';

/**
 * Debounced live recipe search combobox used in the shared Navbar.
 * - Debounces 300ms for queries >= 2 characters
 * - Keyboard accessible: ArrowUp, ArrowDown, Enter, Escape
 * - Selecting a suggestion opens /recipes/:slug; pressing Enter without selection goes to /library?q=...
 */
export function NavbarSearch({
  useDarkText = true,
  initialQuery = '',
  autoFocus = false,
  onNavigate,
  inputId: providedId,
  className = '',
}) {
  const navigate = useNavigate();
  const generatedId = useId();
  const inputId = providedId || `navbar-search-${generatedId}`;
  const listboxId = `${inputId}-listbox`;

  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  // Close suggestions dropdown on outside click
  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  // Debounced live suggestions query (300ms)
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsLoading(false);
      setErrorText('');
      setHighlightedIndex(-1);
      return undefined;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setErrorText('');

    const timerId = setTimeout(async () => {
      try {
        const data = await suggestRecipes(trimmed, { signal: controller.signal });
        setSuggestions(Array.isArray(data?.suggestions) ? data.suggestions : []);
        setErrorText('');
        setHighlightedIndex(-1);
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setSuggestions([]);
        setErrorText(
          err?.status === 503
            ? 'Recipe search is unavailable until the database is connected.'
            : 'Could not reach search right now.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timerId);
      controller.abort();
    };
  }, [query]);

  const trimmedQuery = query.trim();
  const hasMinChars = trimmedQuery.length >= 2;
  const totalSelectable = suggestions.length;

  const navigateToRecipe = (slug) => {
    setIsOpen(false);
    setHighlightedIndex(-1);
    navigate(`/recipes/${slug}`);
    if (onNavigate) onNavigate();
  };

  const navigateToLibrarySearch = (term) => {
    const clean = term.trim();
    setIsOpen(false);
    setHighlightedIndex(-1);
    navigate(clean ? `/library?q=${encodeURIComponent(clean)}` : '/library');
    if (onNavigate) onNavigate();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (
      isOpen &&
      highlightedIndex >= 0 &&
      highlightedIndex < suggestions.length
    ) {
      navigateToRecipe(suggestions[highlightedIndex].slug);
      return;
    }
    navigateToLibrarySearch(query);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setIsOpen(false);
      setHighlightedIndex(-1);
      return;
    }

    if (!hasMinChars || totalSelectable === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsOpen(true);
      setHighlightedIndex((prev) =>
        prev < totalSelectable - 1 ? prev + 1 : 0
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setIsOpen(true);
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : totalSelectable - 1
      );
    }
  };

  const inputClasses = useDarkText
    ? 'rb-input h-10 pl-10 pr-9 text-[14px]'
    : 'rb-input h-10 pl-10 pr-9 text-[14px] border-card/25 bg-ink/40 text-card placeholder:text-card/70 hover:border-card/45 focus:border-card';

  const activeDescendant =
    highlightedIndex >= 0 && suggestions[highlightedIndex]
      ? `${inputId}-option-${suggestions[highlightedIndex].slug}`
      : undefined;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`.trim()}>
      <form onSubmit={handleSubmit} role="search" className="relative">
        <label htmlFor={inputId} className="sr-only">
          Search recipes
        </label>

        <svg
          className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${
            useDarkText ? 'text-muted' : 'text-card/75'
          }`}
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>

        <input
          ref={inputRef}
          id={inputId}
          type="search"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={isOpen && hasMinChars}
          aria-controls={listboxId}
          aria-activedescendant={activeDescendant}
          value={query}
          onFocus={() => {
            if (trimmedQuery.length >= 2) setIsOpen(true);
          }}
          onChange={(e) => {
            const nextVal = e.target.value;
            setQuery(nextVal);
            setIsOpen(nextVal.trim().length >= 2);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search biryani, pizza, ramen..."
          className={inputClasses}
        />

        {isLoading && (
          <span
            className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${
              useDarkText ? 'text-muted' : 'text-card/80'
            }`}
            aria-hidden="true"
          >
            <Spinner size={15} />
          </span>
        )}
      </form>

      {isOpen && hasMinChars && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Recipe suggestions"
          className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-md border border-line bg-card text-ink shadow-hover"
        >
          {isLoading && suggestions.length === 0 ? (
            <div className="flex items-center gap-2.5 px-4 py-3 text-[14px] text-muted">
              <Spinner size={15} />
              <span>Searching recipes...</span>
            </div>
          ) : errorText ? (
            <div className="px-4 py-3 text-[14px] text-error">
              <p className="m-0 font-medium">{errorText}</p>
            </div>
          ) : suggestions.length === 0 ? (
            <div className="px-4 py-3.5 text-[14px] text-muted">
              <p className="m-0">
                No matching dishes for &ldquo;{trimmedQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => navigateToLibrarySearch(trimmedQuery)}
                className="mt-1.5 inline-flex cursor-pointer items-center text-[13px] font-medium text-accent hover:underline"
              >
                Open Library with filters
              </button>
            </div>
          ) : (
            <ul className="m-0 list-none divide-y divide-line p-0">
              {suggestions.map((item, idx) => {
                const isSelected = idx === highlightedIndex;
                return (
                  <li
                    key={item.slug}
                    id={`${inputId}-option-${item.slug}`}
                    role="option"
                    aria-selected={isSelected}
                  >
                    <button
                      type="button"
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => navigateToRecipe(item.slug)}
                      className={`flex w-full cursor-pointer items-center gap-3 px-3.5 py-2.5 text-left transition-colors duration-fast ${
                        isSelected ? 'bg-surface' : 'bg-card hover:bg-surface/70'
                      }`}
                    >
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-sm border border-line object-cover"
                        />
                      ) : (
                        <span
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-line text-[20px]"
                          style={getPlaceholderGradientStyle(item.accent_color)}
                          aria-hidden="true"
                        >
                          {item.emoji || '🍽️'}
                        </span>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="m-0 truncate text-[15px] font-medium text-ink">
                          {item.title}
                        </p>
                        <p className="m-0 flex items-center gap-1.5 truncate text-[13px] text-muted">
                          <span
                            className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor: resolveAccentCssVar(item.accent_color),
                            }}
                            aria-hidden="true"
                          />
                          <span>
                            {item.category} · {item.cuisine}
                          </span>
                        </p>
                      </div>

                      <span className="shrink-0 text-[13px] text-muted">
                        Open
                      </span>
                    </button>
                  </li>
                );
              })}

              <li>
                <button
                  type="button"
                  onClick={() => navigateToLibrarySearch(trimmedQuery)}
                  className="flex h-11 w-full cursor-pointer items-center justify-between bg-surface/60 px-4 text-left text-[13px] font-medium text-ink transition-colors duration-fast hover:bg-surface"
                >
                  <span>Search all recipes for &ldquo;{trimmedQuery}&rdquo;</span>
                  <span className="text-accent">Enter ↵</span>
                </button>
              </li>
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
