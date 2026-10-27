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
  Calendar,
  Moon,
  Zap,
} from 'lucide-react';
import { SavedSearch, CountryCode, AlertChannel } from '../types/job';
import { getCountryConfig } from '../config/countries';

interface SavedSearchesViewProps {
  selectedCountry: CountryCode;
  searches: SavedSearch[];
  onApplySearch: (search: SavedSearch) => void;
  onUpdateSearch: (id: string, patch: Partial<SavedSearch>) => Promise<void>;
  onDeleteSearch: (id: string) => Promise<void>;
  onOpenCreateModal: () => void;
}

export const SavedSearchesView: React.FC<SavedSearchesViewProps> = ({
  selectedCountry,
  searches,
  onApplySearch,
  onUpdateSearch,
  onDeleteSearch,
  onOpenCreateModal,
}) => {
  const countryCfg = getCountryConfig(selectedCountry);

  const toggleChannel = (search: SavedSearch, ch: AlertChannel) => {
    const current = search.channels || ['in_app', 'browser_push'];
    const next = current.includes(ch) ? current.filter(c => c !== ch) : [...current, ch];
    onUpdateSearch(search.id, { channels: next });
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BookmarkCheck className="w-6 h-6 text-amber-500" />
            <span>
              Saved Search Profiles ({countryCfg.flag} {countryCfg.name})
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Manage alert rules, notification channels (In-App, Push, Telegram, Email Summary), priority, and
            overnight quiet hours for {countryCfg.name}.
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
          <h3 className="text-base font-bold text-white">
            No saved searches for {countryCfg.name} yet
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Configure your preferred {countryCfg.locationLabel.toLowerCase()}, warehouse facility code, and
            minimum pay on the dashboard, then click "Save Search".
          </p>
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400"
          >
            Create Search for {countryCfg.name}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {searches.map(search => {
            const activeChannels = search.channels || ['in_app', 'browser_push'];
            const priority = search.priority || 'instant';
            const qh = search.quietHours || { enabled: false, startTime: '22:00', endTime: '07:00' };

            return (
              <div
                key={search.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-lg space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                        <span>{countryCfg.flag}</span>
                        <span>{search.name}</span>
                      </h3>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-500" />
                          Saved {new Date(search.createdAt).toLocaleDateString()}
                        </span>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSearch(search.id, {
                              priority: priority === 'instant' ? 'daily_digest' : 'instant',
                            })
                          }
                          className="inline-flex items-center gap-1 text-amber-400 hover:underline font-semibold"
                        >
                          <Zap className="w-3 h-3" />
                          {priority === 'instant' ? 'Instant Alert' : 'Daily Digest'}
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onUpdateSearch(search.id, { alertEnabled: !search.alertEnabled })}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                        search.alertEnabled
                          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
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
                    </button>
                  </div>

                  {/* Filter tags breakdown */}
                  <div className="pt-2 border-t border-slate-800/80 flex flex-wrap gap-2 text-xs">
                    {search.filters.keyword && (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 flex items-center gap-1">
                        <Tag className="w-3 h-3 text-amber-400" />
                        Keyword: <strong className="text-white">{search.filters.keyword}</strong>
                      </span>
                    )}

                    {search.filters.location && (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-sky-400" />
                        Location: <strong className="text-white">{search.filters.location}</strong>
                      </span>
                    )}

                    {search.filters.shiftType !== 'all' && (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
                        Shift: <strong className="text-emerald-400 uppercase">{search.filters.shiftType}</strong>
                      </span>
                    )}

                    {search.filters.minPay > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
                        Min Pay:{' '}
                        <strong className="text-amber-400">
                          {countryCfg.currencySymbol}
                          {search.filters.minPay}
                        </strong>
                      </span>
                    )}
                  </div>

                  {/* Channels & Quiet Hours */}
                  <div className="pt-2 border-t border-slate-800/80 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-slate-400 font-semibold mr-1">Channels:</span>
                      {(
                        [
                          { id: 'in_app', label: 'In-App' },
                          { id: 'browser_push', label: 'Push' },
                          { id: 'telegram', label: 'Telegram' },
                          { id: 'email_summary', label: 'Email Digest' },
                        ] as const
                      ).map(ch => {
                        const isOn = activeChannels.includes(ch.id);
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => toggleChannel(search, ch.id)}
                            className={`px-2 py-0.5 rounded-md border transition-colors ${
                              isOn
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 font-semibold'
                                : 'bg-slate-950 text-slate-500 border-slate-800'
                            }`}
                          >
                            {ch.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Moon className="w-3 h-3 text-indigo-400" />
                        Quiet Hours: {qh.enabled ? `${qh.startTime} – ${qh.endTime}` : 'Off'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSearch(search.id, {
                            quietHours: { ...qh, enabled: !qh.enabled },
                          })
                        }
                        className="text-indigo-400 hover:underline font-medium"
                      >
                        {qh.enabled ? 'Disable Quiet Hours' : 'Enable 22:00–07:00'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onDeleteSearch(search.id)}
                    aria-label={`Delete saved search ${search.name}`}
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
            );
          })}
        </div>
      )}
    </div>
  );
};
