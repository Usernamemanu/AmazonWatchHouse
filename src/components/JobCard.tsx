/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ExternalLink,
  MapPin,
  Clock,
  DollarSign,
  Calendar,
  Building2,
  Sparkles,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { Job, ShiftType } from '../types/job';

interface JobCardProps {
  job: Job;
  onApplyClick?: (job: Job) => void;
}

export const JobCard: React.FC<JobCardProps> = ({ job, onApplyClick }) => {
  // Format shift type badge styling
  const getShiftBadge = (type: ShiftType) => {
    switch (type) {
      case 'full-time':
        return {
          label: 'Full-Time',
          classes: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
        };
      case 'part-time':
        return {
          label: 'Part-Time',
          classes: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
        };
      case 'seasonal':
        return {
          label: 'Seasonal Peak',
          classes: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
        };
      case 'flexible':
        return {
          label: 'Flexible / AnyTime',
          classes: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
        };
      default:
        return {
          label: type,
          classes: 'bg-slate-800 text-slate-300 border-slate-700',
        };
    }
  };

  // Format relative date found
  const formatFoundTime = (dateStr: string) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins === 1) return '1m ago';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const shiftInfo = getShiftBadge(job.shiftType);

  return (
    <article
      className={`relative group rounded-2xl border transition-all duration-200 overflow-hidden ${
        job.isFilled
          ? 'bg-slate-900/40 border-slate-800/60 opacity-60 grayscale-[40%]'
          : job.isNew
          ? 'bg-slate-900/95 border-amber-500/50 shadow-md shadow-amber-500/10 hover:border-amber-400'
          : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 hover:bg-slate-900 shadow-sm'
      }`}
    >
      {/* Top indicator bar for new jobs */}
      {job.isNew && !job.isFilled && (
        <div className="h-1 w-full bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 animate-pulse" />
      )}

      <div className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          
          {/* Main Title & Facility */}
          <div className="space-y-1.5 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {job.isNew && !job.isFilled && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-sm shadow-orange-500/30 animate-pulse">
                  <Sparkles className="w-3 h-3 fill-slate-950" />
                  NEW
                </span>
              )}

              {job.warehouseCode && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-slate-800 text-amber-400 border border-slate-700">
                  <Building2 className="w-3 h-3 text-slate-400" />
                  {job.warehouseCode}
                </span>
              )}

              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${shiftInfo.classes}`}>
                {shiftInfo.label}
              </span>

              {job.isFilled && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                  <XCircle className="w-3 h-3" />
                  Filled / Expired
                </span>
              )}
            </div>

            <h3 className="text-lg font-bold text-white group-hover:text-amber-300 transition-colors tracking-tight">
              {job.title}
            </h3>

            <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-amber-500/80 shrink-0" />
                <span className="text-slate-300">{job.location}</span>
                {job.postalCode && <span className="text-slate-500">({job.postalCode})</span>}
              </span>

              <span className="flex items-center gap-1 text-slate-400">
                <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>Found {formatFoundTime(job.dateFound)}</span>
              </span>
            </div>
          </div>

          {/* Pay Display */}
          <div className="sm:text-right shrink-0 bg-slate-950/40 sm:bg-transparent p-3 sm:p-0 rounded-xl border border-slate-800/60 sm:border-0">
            <div className="text-xs uppercase font-medium text-slate-400">Pay Rate</div>
            <div className="text-xl font-black text-amber-400 tracking-tight flex sm:justify-end items-center gap-0.5">
              <DollarSign className="w-4 h-4 text-amber-500" />
              <span>{job.payPerHour > 0 ? `${job.payPerHour.toFixed(2)}/hr` : job.pay}</span>
            </div>
            {job.payPerHour > 0 && job.pay && !job.pay.includes(job.payPerHour.toFixed(2)) && (
              <div className="text-[11px] text-slate-500">{job.pay}</div>
            )}
          </div>

        </div>

        {/* Schedule & Description */}
        {(job.scheduleSummary || job.descriptionSnippet) && (
          <div className="mt-3.5 pt-3.5 border-t border-slate-800/80 space-y-2 text-xs">
            {job.scheduleSummary && (
              <div className="flex items-start gap-1.5 text-slate-300">
                <Clock className="w-3.5 h-3.5 text-amber-400/80 mt-0.5 shrink-0" />
                <span className="font-medium text-slate-200">{job.scheduleSummary}</span>
              </div>
            )}
            {job.descriptionSnippet && (
              <p className="text-slate-400 line-clamp-2 leading-relaxed">
                {job.descriptionSnippet}
              </p>
            )}
          </div>
        )}

        {/* Tags and Apply Button Footer */}
        <div className="mt-4 pt-3 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {job.tags && job.tags.slice(0, 4).map((tag, i) => (
              <span
                key={i}
                className="px-2 py-0.5 text-[11px] rounded bg-slate-800/90 text-slate-400 border border-slate-700/60"
              >
                #{tag}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <a
              href={job.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onApplyClick && onApplyClick(job)}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md ${
                job.isFilled
                  ? 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-orange-500/20 hover:scale-[1.02] active:scale-[0.98]'
              }`}
            >
              <span>{job.isFilled ? 'View Archived Listing' : 'Apply on Amazon'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

      </div>
    </article>
  );
};
