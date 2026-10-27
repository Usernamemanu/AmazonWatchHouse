/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Search,
  MapPin,
  DollarSign,
  BookmarkPlus,
  RotateCcw,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import { FilterOptions, SavedSearch } from '../types/job';

interface FiltersBarProps {
  filters: FilterOptions;
  setFilters: React.Dispatch<React.SetStateAction<FilterOptions>>;
  savedSearches: SavedSearch[];
  onSelectSavedSearch: (search: SavedSearch) => void;
  onOpenSaveModal: () => void;
  totalMatches: number;
  newMatchesCount: number;
}

export const FiltersBar: React.FC<FiltersBarProps> = ({
  filters,
  setFilters,
  savedSearches,
  onSelectSavedSearch,
  onOpenSaveModal,
  totalMatches,
  newMatchesCount,
}) => {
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

  return (
    <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4 sm:p-5 shadow-xl space-y-4">
      {/* Top Saved Searches Quick Bar */}
      {savedSearches.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
          <span className="text-slate-400 font-semibold flex items-center gap-1 shrink-0">
            Saved:
          </span>
          {savedSearches.map(search => (
            <button
              key={search.id}
              type="button"
              onClick={() => onSelectSavedSearch(search)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800/90 hover:bg-amber-500/10 text-slate-300 hover:text-amber-400 border border-slate-700/80 hover:border-amber-500/40 transition-colors shrink-0"
            >
              <span>{search.name}</span>
              {search.filters.minPay > 0 && (
                <span className="text-[10px] text-amber-500 font-mono">${search.filters.minPay}+</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Main Filter Controls Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        
        {/* 1. Keyword search */}
        <div className="lg:col-span-4 relative">
          <label htmlFor="filter-keyword" className="block text-xs font-semibold text-slate-400 mb-1">
            Keyword or Facility Code
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="filter-keyword"
              type="text"
              placeholder="e.g. ONT8, Packer, Robotics, Forklift"
              value={filters.keyword}
              onChange={e => setFilters(prev => ({ ...prev, keyword: e.target.value }))}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
            />
          </div>
        </div>

        {/* 2. Location / Postcode search */}
        <div className="lg:col-span-3 relative">
          <label htmlFor="filter-location" className="block text-xs font-semibold text-slate-400 mb-1">
            Location or Postcode
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="filter-location"
              type="text"
              placeholder="e.g. Ontario, Seattle, 91761"
              value={filters.location}
              onChange={e => setFilters(prev => ({ ...prev, location: e.target.value }))}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
            />
          </div>
        </div>

        {/* 3. Shift Type Selector */}
        <div className="lg:col-span-3 relative">
          <label htmlFor="filter-shifttype" className="block text-xs font-semibold text-slate-400 mb-1">
            Shift Type
          </label>
          <select
            id="filter-shifttype"
            value={filters.shiftType}
            onChange={e => setFilters(prev => ({ ...prev, shiftType: e.target.value }))}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
          >
            <option value="all">All Shift Types</option>
            <option value="full-time">Full-Time (40h+)</option>
            <option value="part-time">Part-Time</option>
            <option value="seasonal">Seasonal Peak</option>
            <option value="flexible">Flexible / AnyTime</option>
          </select>
        </div>

        {/* 4. Minimum Pay */}
        <div className="lg:col-span-2 relative">
          <div className="flex justify-between items-center mb-1">
            <label htmlFor="filter-minpay" className="block text-xs font-semibold text-slate-400">
              Min Pay
            </label>
            <span className="text-xs font-bold text-amber-400">
              {filters.minPay > 0 ? `$${filters.minPay}/hr` : 'Any'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-slate-500 shrink-0" />
            <input
              id="filter-minpay"
              type="range"
              min="0"
              max="25"
              step="0.5"
              value={filters.minPay}
              onChange={e => setFilters(prev => ({ ...prev, minPay: parseFloat(e.target.value) }))}
              className="w-full accent-amber-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
          </div>
        </div>

      </div>

      {/* Bottom Filter Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
        
        {/* Left: Only New Toggle & Results Counter */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setFilters(prev => ({ ...prev, onlyNew: !prev.onlyNew }))}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              filters.onlyNew
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm shadow-amber-500/20'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${filters.onlyNew ? 'text-amber-400' : 'text-slate-500'}`} />
            <span>Only NEW Jobs</span>
            {newMatchesCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500 text-slate-950 font-bold">
                {newMatchesCount}
              </span>
            )}
          </button>

          <span className="text-xs text-slate-400">
            Showing <strong className="text-white font-bold">{totalMatches}</strong> matching listing{totalMatches === 1 ? '' : 's'}
          </span>
        </div>

        {/* Right: Save Search & Reset */}
        <div className="flex items-center gap-2">
          {isFiltered && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-slate-950 hover:bg-slate-800 border border-slate-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSaveModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 hover:border-amber-500/60 transition-colors shadow-sm"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-amber-400" />
            <span>Save Search</span>
          </button>
        </div>

      </div>
    </div>
  );
};
