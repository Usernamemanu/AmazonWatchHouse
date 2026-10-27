/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, BookmarkPlus, Bell, MapPin, Tag, Moon, Zap } from 'lucide-react';
import {
  FilterOptions,
  AlertChannel,
  AlertPriority,
  QuietHoursConfig,
  CountryCode,
} from '../types/job';
import { getCountryConfig } from '../config/countries';

interface SavedSearchesModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCountry: CountryCode;
  currentFilters: FilterOptions;
  onSave: (
    name: string,
    alertEnabled: boolean,
    channels: AlertChannel[],
    priority: AlertPriority,
    quietHours: QuietHoursConfig
  ) => Promise<void>;
}

export const SavedSearchesModal: React.FC<SavedSearchesModalProps> = ({
  isOpen,
  onClose,
  selectedCountry,
  currentFilters,
  onSave,
}) => {
  const countryCfg = getCountryConfig(selectedCountry);
  const [name, setName] = useState('');
  const [alertEnabled, setAlertEnabled] = useState(true);
  const [channels, setChannels] = useState<AlertChannel[]>(['in_app', 'browser_push', 'telegram']);
  const [priority, setPriority] = useState<AlertPriority>('instant');
  const [quietHours, setQuietHours] = useState<QuietHoursConfig>({
    enabled: true,
    startTime: '22:00',
    endTime: '07:00',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleChannel = (ch: AlertChannel) => {
    setChannels(prev => (prev.includes(ch) ? prev.filter(c => c !== ch) : [...prev, ch]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a name for this search combination.');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);
      await onSave(name.trim(), alertEnabled, channels, priority, quietHours);
      setName('');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save search');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-search-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <BookmarkPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 id="save-search-modal-title" className="text-base font-bold text-white">
                Save Search ({countryCfg.flag} {countryCfg.name})
              </h2>
              <p className="text-xs text-slate-400">
                Configure channels, priority, and quiet hours for this search
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Filter Preview */}
        <div className="my-4 p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-2">
          <div className="text-slate-400 font-semibold">Active Filter Summary:</div>
          <div className="flex flex-wrap gap-1.5">
            {currentFilters.keyword && (
              <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 flex items-center gap-1">
                <Tag className="w-3 h-3" /> "{currentFilters.keyword}"
              </span>
            )}
            {currentFilters.location && (
              <span className="px-2 py-0.5 rounded bg-slate-800 text-sky-300 flex items-center gap-1">
                <MapPin className="w-3 h-3" /> "{currentFilters.location}"
              </span>
            )}
            {currentFilters.shiftType !== 'all' && (
              <span className="px-2 py-0.5 rounded bg-slate-800 text-emerald-300">
                Shift: {currentFilters.shiftType}
              </span>
            )}
            {currentFilters.minPay > 0 && (
              <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-400">
                Min {countryCfg.currencySymbol}
                {currentFilters.minPay}
              </span>
            )}
            {!currentFilters.keyword &&
              !currentFilters.location &&
              currentFilters.shiftType === 'all' &&
              currentFilters.minPay === 0 && (
                <span className="text-slate-500 italic">Matches all {countryCfg.name} warehouse jobs</span>
              )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="search-name" className="block text-xs font-semibold text-slate-300 mb-1">
              Search Name
            </label>
            <input
              id="search-name"
              type="text"
              autoFocus
              placeholder={`e.g. ${countryCfg.locationExample} Night Shift`}
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <label className="flex items-start gap-3 p-3 bg-slate-950/80 rounded-xl border border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={alertEnabled}
              onChange={e => setAlertEnabled(e.target.checked)}
              className="mt-0.5 accent-amber-500 rounded cursor-pointer"
            />
            <div className="text-xs">
              <span className="font-semibold text-white flex items-center gap-1">
                <Bell className="w-3.5 h-3.5 text-amber-400" />
                Enable Alerts for Matching Jobs
              </span>
            </div>
          </label>

          {/* Channels */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-300">Notification Channels</span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {(
                [
                  { id: 'in_app', label: 'In-App Banner & Sound' },
                  { id: 'browser_push', label: 'Browser Push' },
                  { id: 'telegram', label: 'Telegram Message' },
                  { id: 'email_summary', label: 'Email-Style Summary' },
                ] as const
              ).map(ch => (
                <label
                  key={ch.id}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={channels.includes(ch.id)}
                    onChange={() => toggleChannel(ch.id)}
                    className="accent-amber-500 rounded"
                  />
                  <span className="text-slate-200">{ch.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Priority */}
          <div className="space-y-1.5">
            <label htmlFor="search-priority" className="block text-xs font-semibold text-slate-300 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Alert Priority
            </label>
            <select
              id="search-priority"
              value={priority}
              onChange={e => setPriority(e.target.value as AlertPriority)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
            >
              <option value="instant">
                Instant Alert (Always instant for high-pay {countryCfg.currencySymbol}
                {countryCfg.highPayThreshold}+ matches)
              </option>
              <option value="daily_digest">Daily Digest (Batch standard-pay matches)</option>
            </select>
          </div>

          {/* Quiet Hours */}
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-indigo-400" />
                Quiet Hours (Mute overnight chimes)
              </span>
              <input
                type="checkbox"
                checked={quietHours.enabled}
                onChange={e => setQuietHours(p => ({ ...p, enabled: e.target.checked }))}
                className="accent-amber-500 rounded"
              />
            </div>
            {quietHours.enabled && (
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-0.5">Start Time</label>
                  <input
                    type="time"
                    value={quietHours.startTime}
                    onChange={e => setQuietHours(p => ({ ...p, startTime: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-0.5">End Time</label>
                  <input
                    type="time"
                    value={quietHours.endTime}
                    onChange={e => setQuietHours(p => ({ ...p, endTime: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white"
                  />
                </div>
              </div>
            )}
          </div>

          {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 shadow-md shadow-orange-500/20 disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save Search'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
