/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  Loader2,
  LocateFixed,
  MapPin,
  PackageSearch,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import {
  FilterOptions,
  SavedSearch,
  UkLocationSuggestion,
} from '../types/job';
import {
  getUkLocationSuggestions,
  resolveUkLocationCoordinates,
} from '../utils/filterJobs';

interface HeaderProps {
  filters: FilterOptions;
  setFilters: React.Dispatch<React.SetStateAction<FilterOptions>>;
  savedSearches: SavedSearch[];
  onApplySavedSearch: (search: SavedSearch) => void;
  onSaveCurrentSearch: (name: string) => Promise<void>;
  onDeleteSavedSearch: (id: string) => Promise<void>;
  isSettingsOpen: boolean;
  onToggleSettings: () => void;
  isSavedDropdownOpen: boolean;
  setIsSavedDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onUseMyLocationSuccess?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  filters,
  setFilters,
  savedSearches,
  onApplySavedSearch,
  onSaveCurrentSearch,
  onDeleteSavedSearch,
  isSettingsOpen,
  onToggleSettings,
  isSavedDropdownOpen,
  setIsSavedDropdownOpen,
  onUseMyLocationSuccess,
}) => {
  const [searchInput, setSearchInput] = useState(filters.locationQuery || '');
  const [suggestions, setSuggestions] = useState<UkLocationSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  // Inline "Save this search" state inside the Saved Searches dropdown
  const [isCreatingSearch, setIsCreatingSearch] = useState(false);
  const [newSearchName, setNewSearchName] = useState('');

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const savedDropdownRef = useRef<HTMLDivElement>(null);

  // Sync controlled input when a saved search or external reset updates filters.locationQuery
  useEffect(() => {
    setSearchInput(filters.locationQuery || '');
  }, [filters.locationQuery]);

  // Close autocomplete & saved dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
      if (
        savedDropdownRef.current &&
        !savedDropdownRef.current.contains(e.target as Node)
      ) {
        setIsSavedDropdownOpen(false);
        setIsCreatingSearch(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [setIsSavedDropdownOpen]);

  // Debounced search input & geocoding autocomplete
  useEffect(() => {
    const q = searchInput.trim();
    const localSuggestions = getUkLocationSuggestions(q);
    setSuggestions(localSuggestions);

    let cancelled = false;
    const debounceTimer = window.setTimeout(async () => {
      // Update debounced locationQuery in filters
      const localMatch = resolveUkLocationCoordinates(q);
      setFilters((prev) => {
        if (prev.locationQuery === q) return prev;
        return {
          ...prev,
          locationQuery: q,
          userLat: q ? localMatch?.lat : undefined,
          userLng: q ? localMatch?.lng : undefined,
          userLocationLabel: q ? localMatch?.label || q : undefined,
        };
      });

      if (!q) {
        setIsGeocoding(false);
        return;
      }

      setIsGeocoding(true);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data.suggestions)) {
          setSuggestions(data.suggestions);
          if (data.resolved && typeof data.resolved.lat === 'number') {
            setFilters((prev) => ({
              ...prev,
              locationQuery: q,
              userLat: data.resolved.lat,
              userLng: data.resolved.lng,
              userLocationLabel: data.resolved.label,
            }));
          }
        }
      } catch {
        // Offline fallback already handled via resolveUkLocationCoordinates
      } finally {
        if (!cancelled) setIsGeocoding(false);
      }
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(debounceTimer);
    };
  }, [searchInput, setFilters]);

  const handleSelectSuggestion = (item: UkLocationSuggestion) => {
    setSearchInput(item.town);
    setShowSuggestions(false);
    setGeoMessage(null);
    setFilters((prev) => ({
      ...prev,
      locationQuery: item.town,
      userLat: item.lat,
      userLng: item.lng,
      userLocationLabel: item.label,
    }));
  };

  const handleClearLocation = () => {
    setSearchInput('');
    setGeoMessage(null);
    setFilters((prev) => ({
      ...prev,
      locationQuery: '',
      userLat: undefined,
      userLng: undefined,
      userLocationLabel: undefined,
    }));
  };

  const handleUseMyLocation = () => {
    setGeoMessage(null);
    if (!('geolocation' in navigator)) {
      setGeoMessage('Location unavailable in this browser. Type a UK postcode or town.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        setSearchInput('My Location');
        setFilters((prev) => ({
          ...prev,
          locationQuery: 'My Location',
          userLat: lat,
          userLng: lng,
          userLocationLabel: 'Current GPS Location',
        }));
        onUseMyLocationSuccess?.();
      },
      () => {
        setIsLocating(false);
        setGeoMessage('Location permission denied. Enter a UK postcode or town.');
      },
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 60000 }
    );
  };

  const handleConfirmSaveSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const defaultLabel =
      filters.locationQuery.trim() ||
      filters.keyword.trim() ||
      `UK Search (${filters.radiusMiles} mi)`;
    const finalName = newSearchName.trim() || defaultLabel;
    await onSaveCurrentSearch(finalName);
    setNewSearchName('');
    setIsCreatingSearch(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-zinc-950/95 backdrop-blur-md border-b border-zinc-800/90">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* 1. App Name */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            if (isSettingsOpen) onToggleSettings();
          }}
          className="flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-lg py-1"
          aria-label="WarehouseWatch home"
        >
          <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center text-zinc-950 shrink-0">
            <PackageSearch className="w-4 h-4 stroke-[2.5]" />
          </div>
          <span className="font-extrabold text-sm sm:text-base tracking-tight text-white">
            Warehouse<span className="text-orange-500">Watch</span>
          </span>
        </a>

        {/* 2. Single Search Box (Postcode or Town) + Location Button + Saved Searches Dropdown */}
        <div className="flex-1 max-w-2xl flex items-center gap-1.5 sm:gap-2">
          <div ref={searchContainerRef} className="relative flex-1">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 pointer-events-none" />
              <input
                id="uk-location-search"
                type="text"
                value={searchInput}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setShowSuggestions(true);
                  setGeoMessage(null);
                }}
                placeholder="UK postcode or town (e.g. RM18, Southampton)..."
                aria-label="Search by UK postcode, town or city"
                className="w-full min-h-[44px] bg-zinc-900 border border-zinc-800 focus:border-orange-500 rounded-xl pl-9 pr-20 text-xs sm:text-sm text-white placeholder-zinc-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 transition-colors"
              />

              <div className="absolute right-1 flex items-center gap-0.5">
                {isGeocoding && (
                  <Loader2
                    className="w-3.5 h-3.5 text-orange-400 animate-spin mr-1"
                    aria-label="Searching location"
                  />
                )}
                {searchInput && (
                  <button
                    type="button"
                    onClick={handleClearLocation}
                    aria-label="Clear location search"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  disabled={isLocating}
                  title="Use my location"
                  aria-label="Use my location"
                  className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-orange-400 hover:bg-orange-500/15 hover:text-orange-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 transition-colors cursor-pointer"
                >
                  {isLocating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <LocateFixed className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Friendly Geolocation fallback message */}
            {geoMessage && (
              <div
                role="status"
                className="absolute left-0 right-0 mt-1 z-50 px-3 py-1.5 rounded-lg bg-zinc-900 border border-amber-500/40 text-[11px] text-amber-200 shadow-lg"
              >
                {geoMessage}
              </div>
            )}

            {/* UK Postcode & Town Autocomplete Suggestions */}
            {showSuggestions && suggestions.length > 0 && (
              <div
                role="listbox"
                aria-label="UK location suggestions"
                className="absolute left-0 right-0 mt-1.5 z-50 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto"
              >
                {suggestions.map((item) => (
                  <button
                    key={`${item.postcodeOrArea}-${item.town}`}
                    type="button"
                    role="option"
                    onClick={() => handleSelectSuggestion(item)}
                    className="w-full min-h-[44px] px-3.5 py-2 text-left text-xs hover:bg-zinc-800 focus-visible:bg-zinc-800 focus-visible:outline-none flex items-center justify-between border-b border-zinc-800/60 last:border-0 cursor-pointer"
                  >
                    <span className="flex items-center gap-2 font-semibold text-zinc-100 truncate">
                      <MapPin className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                      <span className="truncate">
                        {item.town}
                        {item.county ? `, ${item.county}` : ''}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-orange-400 font-bold ml-2 shrink-0">
                      {item.postcodeOrArea}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Saved Searches Dropdown next to the search box */}
          <div ref={savedDropdownRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsSavedDropdownOpen((prev) => !prev)}
              aria-label="Saved searches"
              aria-expanded={isSavedDropdownOpen}
              className={`min-h-[44px] px-2.5 sm:px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer whitespace-nowrap shrink-0 ${
                isSavedDropdownOpen
                  ? 'bg-orange-500/15 border-orange-500 text-orange-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-700 hover:text-white'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              <span className="hidden md:inline">Saved</span>
              <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                ({savedSearches.length})
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>

            {isSavedDropdownOpen && (
              <div className="absolute right-0 mt-1.5 w-72 sm:w-80 z-50 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-2 space-y-1.5">
                {/* "Save this search" option */}
                {!isCreatingSearch ? (
                  <button
                    type="button"
                    onClick={() => {
                      const suggested =
                        filters.locationQuery.trim() ||
                        filters.keyword.trim() ||
                        `UK (${filters.radiusMiles} mi)`;
                      setNewSearchName(suggested);
                      setIsCreatingSearch(true);
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/30 text-orange-300 text-xs font-bold flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-orange-400 shrink-0" />
                    <span>Save this search</span>
                  </button>
                ) : (
                  <form
                    onSubmit={handleConfirmSaveSearch}
                    className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2"
                  >
                    <label
                      htmlFor="save-search-name-input"
                      className="block text-[11px] font-bold text-zinc-300"
                    >
                      Name this search
                    </label>
                    <input
                      id="save-search-name-input"
                      type="text"
                      value={newSearchName}
                      onChange={(e) => setNewSearchName(e.target.value)}
                      placeholder="e.g. Tilbury Night Shift"
                      autoFocus
                      className="w-full min-h-[38px] bg-zinc-900 border border-zinc-800 focus:border-orange-500 rounded-lg px-2.5 text-xs text-white focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsCreatingSearch(false)}
                        className="px-2.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </form>
                )}

                <div className="border-t border-zinc-800/80 pt-1 max-h-60 overflow-y-auto space-y-1">
                  {savedSearches.length === 0 ? (
                    <p className="text-xs text-zinc-400 px-3 py-3 text-center">
                      No saved searches yet.
                    </p>
                  ) : (
                    savedSearches.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-1 rounded-xl hover:bg-zinc-800/80 pr-1"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onApplySavedSearch(s);
                            setIsSavedDropdownOpen(false);
                          }}
                          className="flex-1 min-h-[44px] px-3 py-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-xl"
                        >
                          <div className="text-xs font-bold text-zinc-100 truncate">
                            {s.name}
                          </div>
                          <div className="text-[11px] text-zinc-400 truncate">
                            {s.filters.locationQuery || 'All UK'} ·{' '}
                            {s.filters.radiusMiles} mi
                            {s.filters.minPay > 0
                              ? ` · £${s.filters.minPay.toFixed(2)}+`
                              : ''}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSavedSearch(s.id)}
                          aria-label={`Delete saved search ${s.name}`}
                          className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-red-400 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 3. One Settings Icon */}
        <button
          type="button"
          onClick={onToggleSettings}
          aria-label="Settings"
          aria-pressed={isSettingsOpen}
          className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 shrink-0 cursor-pointer ${
            isSettingsOpen
              ? 'bg-orange-500 text-zinc-950 border-orange-500'
              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700'
          }`}
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
