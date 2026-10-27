/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ExternalLink,
  MapPin,
  Clock,
  Calendar,
  Building2,
  Sparkles,
  XCircle,
  Heart,
  CheckCircle2,
  EyeOff,
  Navigation,
  RotateCcw,
} from 'lucide-react';
import { Job, ShiftType, JobUserStatus } from '../types/job';
import { getCountryConfig } from '../config/countries';

interface JobCardProps {
  job: Job;
  viewMode?: 'grid' | 'list';
  onUpdateStatus?: (jobId: string, status: JobUserStatus) => void;
  onApplyClick?: (job: Job) => void;
}

export const JobCard: React.FC<JobCardProps> = ({
  job,
  viewMode = 'grid',
  onUpdateStatus,
  onApplyClick,
}) => {
  const countryCfg = getCountryConfig(job.countryCode);

  const getShiftStyling = (type: ShiftType) => {
    switch (type) {
      case 'full-time':
        return {
          label: 'Full-Time',
          badgeClasses: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
          leftBorder: 'border-l-4 border-l-emerald-500',
        };
      case 'part-time':
        return {
          label: 'Part-Time',
          badgeClasses: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
          leftBorder: 'border-l-4 border-l-sky-500',
        };
      case 'seasonal':
        return {
          label: 'Seasonal Peak',
          badgeClasses: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
          leftBorder: 'border-l-4 border-l-amber-500',
        };
      case 'flexible':
        return {
          label: 'Flexible / AnyTime',
          badgeClasses: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
          leftBorder: 'border-l-4 border-l-purple-500',
        };
      default:
        return {
          label: type,
          badgeClasses: 'bg-slate-800 text-slate-300 border-slate-700',
          leftBorder: 'border-l-4 border-l-slate-600',
        };
    }
  };

  const formatFoundTime = (dateStr: string) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const shiftInfo = getShiftStyling(job.shiftType);
  const isFav = job.userStatus === 'favourite';
  const isApplied = job.userStatus === 'applied';
  const isNotInterested = job.userStatus === 'not_interested';

  return (
    <article
      className={`relative group rounded-2xl border transition-all duration-200 overflow-hidden animate-in fade-in slide-in-from-bottom-2 ${
        shiftInfo.leftBorder
      } ${
        job.isFilled
          ? 'bg-slate-900/40 border-slate-800/60 opacity-60 grayscale-[40%]'
          : job.isNew
          ? 'bg-slate-900/95 border-amber-500/50 shadow-md shadow-amber-500/10 hover:border-amber-400'
          : 'bg-slate-900/85 border-slate-800 hover:border-slate-700 hover:bg-slate-900 shadow-sm'
      }`}
    >
      {job.isNew && !job.isFilled && (
        <div className="h-1 w-full bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500" />
      )}

      <div className={viewMode === 'list' ? 'p-4 sm:p-5' : 'p-5 sm:p-6'}>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          {/* Left Side: Badges, Title, Location, Distance, Posted Time */}
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {job.isNew && !job.isFilled && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-sm">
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

              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${shiftInfo.badgeClasses}`}
              >
                {shiftInfo.label}
              </span>

              {job.LocalShiftName && (
                <span className="text-[11px] font-medium text-slate-300 bg-slate-800/80 px-2 py-0.5 rounded">
                  {job.LocalShiftName}
                </span>
              )}

              {isApplied && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  <CheckCircle2 className="w-3 h-3" />
                  Applied
                </span>
              )}

              {job.isFilled && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                  <XCircle className="w-3 h-3" />
                  Job Closed / Filled
                </span>
              )}
            </div>

            <h3 className="text-lg font-bold text-white group-hover:text-amber-300 transition-colors tracking-tight">
              {job.title}
            </h3>

            <div className="flex flex-wrap items-center gap-y-1.5 gap-x-4 text-xs text-slate-300">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="font-medium text-slate-200">{job.location}</span>
                {job.postalCode && <span className="text-slate-400">({job.postalCode})</span>}
              </span>

              {typeof job.distanceMiles === 'number' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/90 text-sky-300 border border-slate-700/70 font-medium">
                  <Navigation className="w-3 h-3 text-sky-400 shrink-0" />
                  <span>
                    {job.distanceMiles.toFixed(1)} {countryCfg.distanceUnit} from you
                  </span>
                </span>
              )}

              <span className="flex items-center gap-1 text-slate-300 font-medium">
                <Calendar className="w-3.5 h-3.5 text-amber-500/80 shrink-0" />
                <span>Found {formatFoundTime(job.dateFound)}</span>
              </span>
            </div>
          </div>

          {/* Right Side: Prominent Pay Display */}
          <div className="sm:text-right shrink-0 bg-slate-950/60 sm:bg-slate-950/40 px-3.5 py-2.5 rounded-xl border border-slate-800/80">
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
              Pay Rate ({countryCfg.currency})
            </div>
            <div className="text-xl font-black text-amber-400 tracking-tight mt-0.5">
              {job.pay}
            </div>
          </div>
        </div>

        {/* Schedule & Description */}
        {(job.scheduleSummary || (viewMode === 'grid' && job.descriptionSnippet)) && (
          <div className="mt-3.5 pt-3 border-t border-slate-800/80 space-y-1.5 text-xs">
            {job.scheduleSummary && (
              <div className="flex items-start gap-1.5 text-slate-200">
                <Clock className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                <span className="font-medium">{job.scheduleSummary}</span>
              </div>
            )}
            {viewMode === 'grid' && job.descriptionSnippet && (
              <p className="text-slate-400 line-clamp-2 leading-relaxed">
                {job.descriptionSnippet}
              </p>
            )}
          </div>
        )}

        {/* Footer: Quick Status Actions (Favourite, Applied, Not Interested) + Apply Link */}
        <div className="mt-4 pt-3 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-3">
          {onUpdateStatus ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateStatus(job.id, isFav ? 'none' : 'favourite')}
                aria-label={isFav ? `Remove ${job.title} from favourites` : `Favourite ${job.title}`}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  isFav
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-400 text-rose-400' : ''}`} />
                <span>{isFav ? 'Favourited' : 'Favourite'}</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateStatus(job.id, isApplied ? 'none' : 'applied')}
                aria-label={isApplied ? `Unmark ${job.title} as applied` : `Mark ${job.title} as applied`}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  isApplied
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:text-white hover:bg-slate-800'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isApplied ? 'Applied' : 'Mark Applied'}</span>
              </button>

              {isNotInterested ? (
                <button
                  type="button"
                  onClick={() => onUpdateStatus(job.id, 'none')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-amber-400 border border-slate-700 hover:bg-slate-700"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore Job</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onUpdateStatus(job.id, 'not_interested')}
                  aria-label={`Hide ${job.title} as not interested`}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800/80 text-slate-400 border border-slate-700 hover:text-rose-300 hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Not Interested</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {job.tags &&
                job.tags.slice(0, 3).map((tag, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 text-[11px] rounded bg-slate-800/90 text-slate-300 border border-slate-700/60"
                  >
                    #{tag}
                  </span>
                ))}
            </div>
          )}

          {/* Country-aware Apply Button */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <a
              href={job.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onApplyClick && onApplyClick(job)}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                job.isFilled
                  ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-orange-500/20 hover:scale-[1.02] active:scale-[0.98]'
              }`}
            >
              <span>
                {job.isFilled
                  ? `Archived (${countryCfg.code})`
                  : `Apply on Amazon ${countryCfg.code} ${countryCfg.flag}`}
              </span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
};
