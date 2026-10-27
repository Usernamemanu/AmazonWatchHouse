/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Search,
  MapPin,
  BookmarkPlus,
  RotateCcw,
  Sparkles,
  LayoutGrid,
  List,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
} from 'lucide-react';
import { FilterOptions, SavedSearch, CountryCode, SortOption } from '../types/job';
import { getCountryConfig } from '../config/countries';

interface FiltersBarProps {
  selectedCountry: CountryCode;
  filters: FilterOptions;
  setFilters: React.Dispatch<React.SetStateAction<FilterOptions>>;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
  viewMode: 'grid' | 'list';
  setViewMode: (mode: 'grid' | 'list') => void;
  savedSearches: SavedSearch[];
  onSelectSavedSearch: (search: SavedSearch) => void;
  onOpenSaveModal: () => void;
  totalMatches: number;
  newMatchesCount: number;
}

export const FiltersBar: React.FC<FiltersBarProps> = ({
  selectedCountry,
  filters,
  setFilters,
  sortBy,
  setSortBy,
  viewMode,
  setViewMode,
  savedSearches,
  onSelectSavedSearch,
  onOpenSaveModal,
  totalMatches,
  newMatchesCount,
}) => {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const countryCfg = getCountryConfig(selectedCountry);

  const handleReset = () => {
    setFilters({
      keyword: '',
      location: '',
      radiusMiles: undefined,
      shiftType: 'all',
      minPay: 0,
      onlyNew: false,
    });
  };

  const isFiltered =
    filters.keyword !== '' ||
    filters.location !== '' ||
    filters.shiftType !== 'all' ||
    filters.minPay > 0 ||
    filters.onlyNew;

  const formatSliderValue = (val: number) => {
    if (val <= 0) return 'Any';
    if (selectedCountry === 'IN') {
      return `${countryCfg.currencySymbol}${val.toLocaleString('en-IN')}/${countryCfg.payUnit}`;
    }
    return `${countryCfg.currencySymbol}${val}/${countryCfg.payUnit === 'hour' ? 'hr' : countryCfg.payUnit}`;
  };

  return (
    <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4 sm:p-5 shadow-xl space-y-4">
      {/* Top Saved Searches Quick Bar + Mobile Filter Collapse Button */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs flex-1">
          <span className="text-slate-400 font-semibold shrink-0">Saved ({countryCfg.code}):</span>
          {savedSearches.length === 0 ? (
            <span className="text-slate-500 italic text-xs">None saved for {countryCfg.name} yet</span>
          ) : (
            savedSearches.map(search => (
              <button
                key={search.id}
                type="button"
                onClick={() => onSelectSavedSearch(search)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800/90 hover:bg-amber-500/15 text-slate-200 hover:text-amber-400 border border-slate-700/80 hover:border-amber-500/40 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <span>{search.name}</span>
                {search.filters.minPay > 0 && (
                  <span className="text-[10px] text-amber-400 font-mono">
                    {countryCfg.currencySymbol}
                    {search.filters.minPay}+
                  </span>
                )}
              </button>
            ))
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileFiltersOpen(p => !p)}
          className="md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 text-amber-400 border border-slate-700 shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Filters</span>
          {mobileFiltersOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Main Filter Controls Grid (Always visible on md+, collapsible on mobile) */}
      <div className={`${mobileFiltersOpen ? 'grid' : 'hidden md:grid'} grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3`}>
        {/* 1. Keyword search */}
        <div className="lg:col-span-4 relative">
          <label htmlFor="filter-keyword" className="block text-xs font-semibold text-slate-300 mb-1">
            Keyword or Facility Code
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="filter-keyword"
              type="text"
              placeholder={
                selectedCountry === 'GB'
                  ? 'e.g. LCY2, DSA6, EUKA, Operative'
                  : selectedCountry === 'IN'
                  ? 'e.g. BLR5, HYD8, MAA4, Associate'
                  : 'e.g. ONT8, JFK8, Packer, Robotics'
              }
              value={filters.keyword}
              onChange={e => setFilters(prev => ({ ...prev, keyword: e.target.value }))}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
            />
          </div>
        </div>

        {/* 2. Country-Specific Location / Postcode / PIN search */}
        <div className="lg:col-span-3 relative">
          <label htmlFor="filter-location" className="block text-xs font-semibold text-slate-300 mb-1">
            {countryCfg.locationLabel}
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="filter-location"
              type="text"
              placeholder={countryCfg.locationPlaceholder}
              value={filters.location}
              onChange={e => setFilters(prev => ({ ...prev, location: e.target.value }))}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
            />
          </div>
        </div>

        {/* 3. Shift Type Selector */}
        <div className="lg:col-span-3 relative">
          <label htmlFor="filter-shifttype" className="block text-xs font-semibold text-slate-300 mb-1">
            Shift Type
          </label>
          <select
            id="filter-shifttype"
            value={filters.shiftType}
            onChange={e => setFilters(prev => ({ ...prev, shiftType: e.target.value }))}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
          >
            <option value="all">All Shift Types</option>
            <option value="full-time">Full-Time</option>
            <option value="part-time">Part-Time</option>
            <option value="seasonal">Seasonal Peak</option>
            <option value="flexible">Flexible / AnyTime</option>
          </select>
        </div>

        {/* 4. Rescaled Minimum Pay Slider */}
        <div className="lg:col-span-2 relative">
          <div className="flex justify-between items-center mb-1">
            <label htmlFor="filter-minpay" className="block text-xs font-semibold text-slate-300">
              Min Pay ({countryCfg.currencySymbol})
            </label>
            <span className="text-xs font-bold text-amber-400">
              {formatSliderValue(filters.minPay)}
            </span>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <span className="text-xs font-bold text-slate-400">{countryCfg.currencySymbol}</span>
            <input
              id="filter-minpay"
              type="range"
              min="0"
              max={countryCfg.paySliderMax}
              step={countryCfg.paySliderStep}
              value={filters.minPay}
              onChange={e => setFilters(prev => ({ ...prev, minPay: parseFloat(e.target.value) }))}
              className="w-full accent-amber-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Bottom Bar: Only New toggle, Sort dropdown, Grid/List toggle, Save Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
        {/* Left: Only New & Count */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setFilters(prev => ({ ...prev, onlyNew: !prev.onlyNew }))}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
              filters.onlyNew
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm'
                : 'bg-slate-950 text-slate-300 border-slate-800 hover:text-white'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${filters.onlyNew ? 'text-amber-400' : 'text-slate-400'}`} />
            <span>Only NEW Jobs</span>
            {newMatchesCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500 text-slate-950 font-bold">
                {newMatchesCount}
              </span>
            )}
          </button>

          <span className="text-xs text-slate-300">
            Showing <strong className="text-white font-bold">{totalMatches}</strong> matching {countryCfg.name} listing
            {totalMatches === 1 ? '' : 's'}
          </span>
        </div>

        {/* Right: Sort Dropdown, View Toggle, Reset, Save Search */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Sort Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <label htmlFor="sort-jobs-select" className="text-[11px] text-slate-400 font-semibold">
              Sort:
            </label>
            <select
              id="sort-jobs-select"
              aria-label="Sort jobs"
              value={sortBy}
              onChange={e => setSortBy(e.target.value as SortOption)}
              className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
            >
              <option value="newest" className="bg-slate-900">Newest First</option>
              <option value="highest_pay" className="bg-slate-900">Highest Pay</option>
              <option value="nearest" className="bg-slate-900">Nearest to Me</option>
            </select>
          </div>

          {/* Grid / List View Toggle */}
          <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid View"
              title="Grid View"
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                viewMode === 'grid' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List View"
              title="List View"
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                viewMode === 'list' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

          {isFiltered && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-slate-950 hover:bg-slate-800 border border-slate-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear Filters
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSaveModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/40 transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-amber-400" />
            <span>Save Search</span>
          </button>
        </div>
      </div>
    </div>
  );
};
