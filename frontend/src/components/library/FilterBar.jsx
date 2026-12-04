import React from 'react';
import { Button } from '../ui/Button';
import { Chip } from '../ui/Chip';

const DIET_OPTIONS = [
  { value: '', label: 'All diets' },
  { value: 'veg', label: 'Veg' },
  { value: 'non-veg', label: 'Non-Veg' },
];

const TIME_OPTIONS = [
  { value: '', label: 'Any time' },
  { value: '20', label: 'Under 20 min' },
  { value: '35', label: 'Under 35 min' },
  { value: '60', label: 'Under 60 min' },
  { value: '90', label: 'Under 90 min' },
];

const DIFFICULTY_OPTIONS = [
  { value: '', label: 'Any difficulty' },
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

/**
 * URL-synced Library filter bar: search input, category chips, cuisine, diet toggle,
 * cooking time limit, difficulty, and Healthy version switch.
 */
export function FilterBar({
  filters,
  categories = [],
  cuisines = [],
  searchInput,
  onSearchInputChange,
  onFilterChange,
  onReset,
}) {
  const hasActiveFilters = Boolean(
    filters.q ||
      filters.category ||
      filters.cuisine ||
      filters.diet ||
      filters.maxTime ||
      filters.difficulty ||
      filters.healthyOnly
  );

  return (
    <div className="flex flex-col gap-5 rounded-lg border border-line bg-card p-5 sm:p-6">
      {/* Row 1: Search input + Reset */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <label htmlFor="library-search-input" className="sr-only">
            Filter recipes by dish name, ingredient, or cuisine
          </label>
          <svg
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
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
            id="library-search-input"
            type="search"
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            placeholder="Search dish, ingredient, cuisine, or typo like 'biriyani'..."
            className="rb-input h-11 pl-10 pr-4"
          />
        </div>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            onClick={onReset}
            className="h-11 shrink-0 border border-line"
          >
            Clear all filters
          </Button>
        )}
      </div>

      {/* Row 2: Category chips */}
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-medium text-muted">Category</span>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <Chip
            selected={!filters.category}
            onClick={() => onFilterChange({ category: '' })}
          >
            All recipes
          </Chip>

          {categories.map((cat) => (
            <Chip
              key={cat.name}
              selected={filters.category === cat.name}
              onClick={() =>
                onFilterChange({
                  category: filters.category === cat.name ? '' : cat.name,
                })
              }
            >
              {cat.name} ({cat.count})
            </Chip>
          ))}
        </div>
      </div>

      {/* Row 3: Diet, Cuisine, Max time, Difficulty, Healthy toggle */}
      <div className="grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-muted">Diet</span>
          <div
            className="grid h-11 grid-cols-3 rounded-sm border border-line-strong bg-surface p-1"
            role="group"
            aria-label="Filter by diet type"
          >
            {DIET_OPTIONS.map((opt) => {
              const active = filters.diet === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onFilterChange({ diet: opt.value })}
                  className={`cursor-pointer rounded-[6px] text-[13px] font-medium transition-colors duration-fast ${
                    active
                      ? 'bg-card text-ink'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-cuisine" className="text-[13px] font-medium text-muted">
            Cuisine
          </label>
          <select
            id="filter-cuisine"
            value={filters.cuisine}
            onChange={(e) => onFilterChange({ cuisine: e.target.value })}
            className="rb-input h-11 text-[14px]"
          >
            <option value="">All cuisines</option>
            {cuisines.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name} ({item.count})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-max-time" className="text-[13px] font-medium text-muted">
            Cooking time
          </label>
          <select
            id="filter-max-time"
            value={filters.maxTime}
            onChange={(e) => onFilterChange({ maxTime: e.target.value })}
            className="rb-input h-11 text-[14px]"
          >
            {TIME_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-difficulty" className="text-[13px] font-medium text-muted">
            Difficulty
          </label>
          <select
            id="filter-difficulty"
            value={filters.difficulty}
            onChange={(e) => onFilterChange({ difficulty: e.target.value })}
            className="rb-input h-11 text-[14px]"
          >
            {DIFFICULTY_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col justify-end gap-1.5">
          <span className="hidden text-[13px] font-medium text-muted lg:block">
            Version
          </span>
          <button
            type="button"
            aria-pressed={filters.healthyOnly}
            onClick={() => onFilterChange({ healthyOnly: !filters.healthyOnly })}
            className={`flex h-11 cursor-pointer items-center justify-center gap-2 rounded-sm border px-3 text-[14px] font-medium transition-colors duration-fast ${
              filters.healthyOnly
                ? 'border-green bg-green-soft text-green'
                : 'border-line-strong bg-card text-ink hover:bg-surface'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                filters.healthyOnly ? 'bg-green' : 'bg-muted/50'
              }`}
              aria-hidden="true"
            />
            <span>Healthy version</span>
          </button>
        </div>
      </div>
    </div>
  );
}
