/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sparkles, X, ArrowRight, BellRing, Building2 } from 'lucide-react';
import { Job } from '../types/job';

interface AlertBannerProps {
  message: string;
  jobs: Job[];
  onDismiss: () => void;
  onViewJobs: () => void;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({
  message,
  jobs,
  onDismiss,
  onViewJobs,
}) => {
  return (
    <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:max-w-md z-50 p-4 rounded-2xl bg-slate-900 border-2 border-amber-500 shadow-2xl shadow-amber-500/20 text-white animate-in slide-in-from-bottom duration-300">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="relative p-2 rounded-xl bg-amber-500 text-slate-950 font-bold shadow-md shadow-orange-500/30">
            <BellRing className="w-5 h-5 text-slate-950 animate-bounce" />
          </div>
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3 fill-amber-400" />
              New Amazon Job Detected!
            </div>
            <h4 className="text-sm font-bold text-white mt-0.5 line-clamp-1">{message}</h4>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {jobs.length > 0 && (
        <div className="mt-3 p-2.5 bg-slate-950 rounded-xl border border-slate-800/80 text-xs space-y-1">
          <div className="flex items-center justify-between text-slate-300">
            <span className="font-semibold truncate">{jobs[0].title}</span>
            <span className="font-bold text-amber-400 shrink-0">{jobs[0].pay}</span>
          </div>
          <div className="text-[11px] text-slate-400 flex items-center gap-2">
            {jobs[0].warehouseCode && (
              <span className="font-mono text-amber-400/90 font-bold">[{jobs[0].warehouseCode}]</span>
            )}
            <span className="truncate">{jobs[0].location}</span>
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onDismiss}
          className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700"
        >
          Dismiss
        </button>
        <button
          type="button"
          onClick={onViewJobs}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 shadow-md shadow-orange-500/20"
        >
          <span>View New Jobs</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
