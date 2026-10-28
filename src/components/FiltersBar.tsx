/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  FilterOptions,
  RadiusOption,
  SortOption,
} from '../types/job';
import { UK_WAREHOUSE_SITES } from '../config/ukData';

interface FiltersBarProps {
  filters: FilterOptions;
  setFilters: React.Dispatch<React.SetStateAction<FilterOptions>>;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
  onResetFilters: () => void;
}

const RADIUS_OPTIONS: RadiusOption[] = [5, 10, 15, 25, 50];

export const FiltersBar: React.FC<FiltersBarProps> = ({
  filters,
  setFilters,
  sortBy,
  setSortBy,
  onResetFilters,
}) => {
  const [isMobileCollapsed, setIsMobileCollapsed] = useState(true);
  const [isMoreFiltersOpen, setIsMoreFiltersOpen] = useState(false);

  const hasActiveFilters =
    filters.shiftType !== 'all' ||
    filters.minPay > 0 ||
    filters.keyword.trim() !== '' ||
    filters.onlyNew;

  return (
    <section
      aria-label="Job filters"
      className="bg-zinc-900/70 border-b border-zinc-800/80"
    >
      <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2.5">
        {/* Mobile Collapsible Header Row */}
        <div className="flex sm:hidden items-center justify-between gap-2 mb-1">
          <button
            type="button"
            onClick={() => setIsMobileCollapsed((prev) => !prev)}
            aria-expanded={!isMobileCollapsed}
            aria-label="Toggle filter bar"
            className="min-h-[44px] px-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-200 inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-orange-400" />
            <span>
              Filters ({filters.radiusMiles} mi ·{' '}
              {sortBy === 'nearest'
                ? 'Nearest'
                : sortBy === 'newest'
                ? 'Newest'
                : 'Highest pay'}
              )
            </span>
            {isMobileCollapsed ? (
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
            )}
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-orange-400 hover:text-orange-300 inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Main Single Row of Filters: Radius, Shift Type, Minimum Pay, Sort Dropdown, and "More filters" */}
        <div
          className={`${
            isMobileCollapsed ? 'hidden sm:flex' : 'flex'
          } flex-wrap items-center gap-2`}
        >
          {/* 1. Radius Dropdown */}
          <div className="flex items-center">
            <label htmlFor="filter-radius" className="sr-only">
              Radius in miles
            </label>
            <select
              id="filter-radius"
              aria-label="Search radius"
              value={filters.radiusMiles}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  radiusMiles: Number(e.target.value) as RadiusOption,
                }))
              }
              className="min-h-[44px] bg-zinc-950 border border-zinc-800 hover:border-zinc-700 focus:border-orange-500 rounded-xl px-3 text-xs font-semibold text-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer tabular-nums"
            >
              {RADIUS_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  Within {r} miles
                </option>
              ))}
            </select>
          </div>

          {/* 2. Shift Type Dropdown */}
          <div className="flex items-center">
            <label htmlFor="filter-shift" className="sr-only">
              Shift type
            </label>
            <select
              id="filter-shift"
              aria-label="Shift type"
              value={filters.shiftType}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  shiftType: e.target.value,
                }))
              }
              className="min-h-[44px] bg-zinc-950 border border-zinc-800 hover:border-zinc-700 focus:border-orange-500 rounded-xl px-3 text-xs font-semibold text-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
            >
              <option value="all">All shifts</option>
              <option value="full-time">Full-Time</option>
              <option value="part-time">Part-Time</option>
              <option value="seasonal">Seasonal</option>
              <option value="flexible">Flexible</option>
            </select>
          </div>

          {/* 3. Minimum Pay Dropdown */}
          <div className="flex items-center">
            <label htmlFor="filter-min-pay" className="sr-only">
              Minimum hourly pay
            </label>
            <select
              id="filter-min-pay"
              aria-label="Minimum pay"
              value={filters.minPay}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  minPay: Number(e.target.value),
                }))
              }
              className="min-h-[44px] bg-zinc-950 border border-zinc-800 hover:border-zinc-700 focus:border-orange-500 rounded-xl px-3 text-xs font-semibold text-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer tabular-nums"
            >
              <option value={0}>Any pay (£/hr)</option>
              <option value={13.5}>£13.50+ / hr</option>
              <option value={14.0}>£14.00+ / hr</option>
              <option value={14.5}>£14.50+ / hr</option>
              <option value={15.0}>£15.00+ / hr</option>
            </select>
          </div>

          {/* 4. Sort Dropdown (Nearest, Newest, Highest pay) */}
          <div className="flex items-center">
            <label htmlFor="filter-sort" className="sr-only">
              Sort jobs by
            </label>
            <select
              id="filter-sort"
              aria-label="Sort jobs"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="min-h-[44px] bg-zinc-950 border border-zinc-800 hover:border-zinc-700 focus:border-orange-500 rounded-xl px-3 text-xs font-semibold text-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
            >
              <option value="nearest">Sort: Nearest</option>
              <option value="newest">Sort: Newest</option>
              <option value="highest_pay">Sort: Highest pay</option>
            </select>
          </div>

          {/* 5. "More filters" Button */}
          <button
            type="button"
            onClick={() => setIsMoreFiltersOpen((prev) => !prev)}
            aria-expanded={isMoreFiltersOpen}
            className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer whitespace-nowrap ${
              isMoreFiltersOpen || filters.keyword.trim() !== '' || filters.onlyNew
                ? 'bg-orange-500/15 border-orange-500/50 text-orange-300'
                : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-orange-400" />
            <span>More filters</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              aria-label="Reset all filters"
              className="hidden sm:inline-flex min-h-[44px] px-3 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer ml-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Extra Filters Panel behind "More filters" */}
        {isMoreFiltersOpen && !isMobileCollapsed && (
          <div className="mt-2.5 pt-2.5 border-t border-zinc-800/80 flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px]">
              <label
                htmlFor="filter-keyword"
                className="block text-[11px] font-semibold text-zinc-400 mb-1"
              >
                Keyword or UK Site Code
              </label>
              <input
                id="filter-keyword"
                type="text"
                value={filters.keyword}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    keyword: e.target.value,
                  }))
                }
                placeholder="e.g. LCY2, SOU1, DSA6, Robotics, Night..."
                className="w-full min-h-[40px] bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl px-3 text-xs text-white placeholder-zinc-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
              />
            </div>

            <div>
              <label
                htmlFor="filter-site-select"
                className="block text-[11px] font-semibold text-zinc-400 mb-1"
              >
                Quick Site Filter
              </label>
              <select
                id="filter-site-select"
                value={
                  UK_WAREHOUSE_SITES.some(
                    (s) => s.site === filters.keyword.toUpperCase()
                  )
                    ? filters.keyword.toUpperCase()
                    : ''
                }
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    keyword: e.target.value,
                  }))
                }
                className="min-h-[40px] bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl px-3 text-xs text-zinc-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
              >
                <option value="">All UK Warehouse Sites</option>
                {UK_WAREHOUSE_SITES.map((s) => (
                  <option key={s.site} value={s.site}>
                    {s.site} — {s.town}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-4">
              <label className="min-h-[40px] px-3 rounded-xl bg-zinc-950 border border-zinc-800 inline-flex items-center gap-2 text-xs font-semibold text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.onlyNew}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      onlyNew: e.target.checked,
                    }))
                  }
                  className="accent-orange-500 w-4 h-4 rounded"
                />
                <span>Only new jobs</span>
              </label>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
