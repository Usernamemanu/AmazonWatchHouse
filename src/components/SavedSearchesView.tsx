/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  BookmarkCheck,
  Bell,
  BellOff,
  Trash2,
  Play,
  Plus,
  MapPin,
  Tag,
  DollarSign,
  Sparkles,
  Calendar,
} from 'lucide-react';
import { SavedSearch, FilterOptions } from '../types/job';

interface SavedSearchesViewProps {
  searches: SavedSearch[];
  onApplySearch: (search: SavedSearch) => void;
  onDeleteSearch: (id: string) => Promise<void>;
  onOpenCreateModal: () => void;
}

export const SavedSearchesView: React.FC<SavedSearchesViewProps> = ({
  searches,
  onApplySearch,
  onDeleteSearch,
  onOpenCreateModal,
}) => {
  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BookmarkCheck className="w-6 h-6 text-amber-500" />
            Saved Search Profiles
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Save custom warehouse job filters. When background checking runs, any new jobs matching your
            active alert searches will trigger instant audio, push, and Telegram notifications.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 shadow-md shadow-orange-500/20 transition-all hover:scale-[1.02]"
        >
          <Plus className="w-4 h-4" />
          <span>New Saved Search</span>
        </button>
      </div>

      {/* Empty State */}
      {searches.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/40 rounded-2xl border border-slate-800/80 p-8 space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto border border-amber-500/20">
            <BookmarkCheck className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-white">No saved searches yet</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Configure your preferred location, warehouse facility code (e.g. ONT8, JFK8), and minimum wage on
            the dashboard, then click "Save Search".
          </p>
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400"
          >
            Create Your First Search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {searches.map(search => (
            <div
              key={search.id}
              className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-lg space-y-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                      {search.name}
                    </h3>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-1">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      <span>Saved {new Date(search.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                      search.alertEnabled
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        : 'bg-slate-800 text-slate-500 border-slate-700'
                    }`}
                  >
                    {search.alertEnabled ? (
                      <>
                        <Bell className="w-3 h-3" /> Alerts ON
                      </>
                    ) : (
                      <>
                        <BellOff className="w-3 h-3" /> Muted
                      </>
                    )}
                  </span>
                </div>

                {/* Filter tags breakdown */}
                <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap gap-2 text-xs">
                  {search.filters.keyword ? (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 flex items-center gap-1">
                      <Tag className="w-3 h-3 text-amber-400" />
                      Keyword: <strong className="text-white">{search.filters.keyword}</strong>
                    </span>
                  ) : null}

                  {search.filters.location ? (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-sky-400" />
                      Location: <strong className="text-white">{search.filters.location}</strong>
                    </span>
                  ) : null}

                  {search.filters.shiftType !== 'all' ? (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
                      Shift: <strong className="text-emerald-400 uppercase">{search.filters.shiftType}</strong>
                    </span>
                  ) : null}

                  {search.filters.minPay > 0 ? (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 flex items-center gap-0.5">
                      <DollarSign className="w-3 h-3 text-amber-400" />
                      Min Pay: <strong className="text-amber-400">${search.filters.minPay}/hr</strong>
                    </span>
                  ) : null}

                  {search.filters.onlyNew && (
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-400" /> Only NEW
                    </span>
                  )}
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onDeleteSearch(search.id)}
                  className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors"
                  title="Delete saved search"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onApplySearch(search)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 shadow-md shadow-orange-500/10 transition-all hover:scale-[1.02]"
                >
                  <Play className="w-3.5 h-3.5 fill-slate-950" />
                  <span>Apply to Dashboard</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
