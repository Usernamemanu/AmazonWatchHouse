/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, BookmarkPlus, Bell, DollarSign, MapPin, Tag } from 'lucide-react';
import { FilterOptions } from '../types/job';

interface SavedSearchesModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentFilters: FilterOptions;
  onSave: (name: string, alertEnabled: boolean) => Promise<void>;
}

export const SavedSearchesModal: React.FC<SavedSearchesModalProps> = ({
  isOpen,
  onClose,
  currentFilters,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [alertEnabled, setAlertEnabled] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a name for this search combination.');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);
      await onSave(name.trim(), alertEnabled);
      setName('');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save search');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden p-6">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <BookmarkPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Save Current Search</h2>
              <p className="text-xs text-slate-400">Save active filters to run or monitor in background</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Filter Preview Chips */}
        <div className="my-4 p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-2">
          <div className="text-slate-400 font-semibold">Active Filter Summary:</div>
          <div className="flex flex-wrap gap-1.5">
            {currentFilters.keyword ? (
              <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 flex items-center gap-1">
                <Tag className="w-3 h-3" /> Keyword: "{currentFilters.keyword}"
              </span>
            ) : null}
            {currentFilters.location ? (
              <span className="px-2 py-0.5 rounded bg-slate-800 text-sky-300 flex items-center gap-1">
                <MapPin className="w-3 h-3" /> Location: "{currentFilters.location}"
              </span>
            ) : null}
            {currentFilters.shiftType !== 'all' ? (
              <span className="px-2 py-0.5 rounded bg-slate-800 text-emerald-300">
                Shift: {currentFilters.shiftType}
              </span>
            ) : null}
            {currentFilters.minPay > 0 ? (
              <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-400 flex items-center gap-0.5">
                <DollarSign className="w-3 h-3" /> Min ${currentFilters.minPay}/hr
              </span>
            ) : null}
            {currentFilters.onlyNew && (
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                Only NEW listings
              </span>
            )}
            {!currentFilters.keyword &&
              !currentFilters.location &&
              currentFilters.shiftType === 'all' &&
              currentFilters.minPay === 0 &&
              !currentFilters.onlyNew && (
                <span className="text-slate-500 italic">No specific filters (matches all jobs)</span>
              )}
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="search-name" className="block text-xs font-semibold text-slate-300 mb-1">
              Search Name
            </label>
            <input
              id="search-name"
              type="text"
              autoFocus
              placeholder="e.g. Ontario Robotics High Pay, East Coast Part-time"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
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
                Alert me when new jobs match this search
              </span>
              <p className="text-slate-400 mt-0.5 text-[11px]">
                Triggers banner chime, desktop push, and Telegram alert (if enabled).
              </p>
            </div>
          </label>

          {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700"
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
