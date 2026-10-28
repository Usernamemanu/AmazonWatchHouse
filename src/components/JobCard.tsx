/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  EyeOff,
  Heart,
  MoreHorizontal,
} from 'lucide-react';
import { Job, JobUserStatus, ShiftType } from '../types/job';
import { formatPostedTime } from '../utils/filterJobs';

interface JobCardProps {
  job: Job;
  trackedStatus: JobUserStatus;
  onStatusChange: (jobId: string, status: JobUserStatus) => void;
}

const SHIFT_LABELS: Record<ShiftType, string> = {
  'full-time': 'Full-Time',
  'part-time': 'Part-Time',
  seasonal: 'Seasonal',
  flexible: 'Flexible',
};

export const JobCard: React.FC<JobCardProps> = React.memo(
  ({ job, trackedStatus, onStatusChange }) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (!menuOpen) return;
      const handleOutside = (e: MouseEvent) => {
        if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
          setMenuOpen(false);
        }
      };
      document.addEventListener('mousedown', handleOutside);
      return () => document.removeEventListener('mousedown', handleOutside);
    }, [menuOpen]);

    const shiftLabel =
      SHIFT_LABELS[job.type || job.shiftType || 'full-time'] || 'Full-Time';
    const townName = job.location.split(',')[0].trim();
    const distanceText =
      typeof job.distanceMiles === 'number'
        ? `${job.distanceMiles.toFixed(1)} mi`
        : null;

    const handleApplyClick = () => {
      if (trackedStatus === 'none') {
        onStatusChange(job.id, 'opened');
      }
    };

    const handleToggleStatus = (target: JobUserStatus) => {
      onStatusChange(job.id, trackedStatus === target ? 'none' : target);
      setMenuOpen(false);
    };

    const handleCopyLink = async () => {
      try {
        await navigator.clipboard.writeText(job.url);
      } catch {
        const input = document.createElement('input');
        input.value = job.url;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
        setMenuOpen(false);
      }, 900);
    };

    return (
      <article
        className={`relative rounded-2xl border p-4 sm:px-5 sm:py-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          job.isNew
            ? 'bg-zinc-900/95 border-orange-500/45 hover:border-orange-500/80'
            : 'bg-zinc-900/75 border-zinc-800/90 hover:border-zinc-700'
        }`}
      >
        {/* Left: Title + Site & Distance, Shift Type, Posted Time */}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2">
            {job.isNew && (
              <span
                className="w-2 h-2 rounded-full bg-orange-500 shrink-0"
                title="New job"
                aria-label="New job"
              />
            )}
            <h3 className="text-sm sm:text-base font-bold text-zinc-100 truncate">
              {job.title}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400 tabular-nums">
            <span className="font-semibold text-zinc-200">
              {townName} ({job.site})
              {distanceText ? ` · ${distanceText}` : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-zinc-300">{shiftLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{formatPostedTime(job.dateFound)}</span>
            {trackedStatus !== 'none' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-bold text-orange-400 capitalize">
                  {trackedStatus === 'skip' ? 'Skipped' : trackedStatus}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right: Pay + Two Buttons (Apply + Small Menu) */}
        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-800/70">
          <div className="text-base sm:text-lg font-extrabold text-orange-400 tabular-nums whitespace-nowrap">
            {job.pay}
          </div>

          <div className="flex items-center gap-1.5">
            {/* Button 1: Apply (opens official page & marks Opened) */}
            <a
              href={job.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleApplyClick}
              aria-label={`Apply for ${job.title}`}
              className="min-h-[44px] px-4 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 whitespace-nowrap shrink-0"
            >
              <span>Apply</span>
              <ExternalLink className="w-3.5 h-3.5 stroke-[2.5]" />
            </a>

            {/* Button 2: Small menu with Favourite, Applied, Skip, and Copy link */}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label={`More actions for ${job.title}`}
                aria-expanded={menuOpen}
                className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer ${
                  menuOpen
                    ? 'bg-zinc-800 border-orange-500/60 text-white'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700'
                }`}
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Job actions"
                  className="absolute right-0 mt-1.5 w-44 z-30 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl p-1 space-y-0.5"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleToggleStatus('favourite')}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold text-left flex items-center justify-between hover:bg-zinc-800 text-zinc-200 focus-visible:outline-none focus-visible:bg-zinc-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          trackedStatus === 'favourite'
                            ? 'fill-rose-400 text-rose-400'
                            : 'text-zinc-400'
                        }`}
                      />
                      <span>Favourite</span>
                    </span>
                    {trackedStatus === 'favourite' && (
                      <Check className="w-3.5 h-3.5 text-orange-400" />
                    )}
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleToggleStatus('applied')}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold text-left flex items-center justify-between hover:bg-zinc-800 text-zinc-200 focus-visible:outline-none focus-visible:bg-zinc-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <CheckCircle2
                        className={`w-3.5 h-3.5 ${
                          trackedStatus === 'applied'
                            ? 'text-emerald-400'
                            : 'text-zinc-400'
                        }`}
                      />
                      <span>Applied</span>
                    </span>
                    {trackedStatus === 'applied' && (
                      <Check className="w-3.5 h-3.5 text-orange-400" />
                    )}
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleToggleStatus('skip')}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold text-left flex items-center justify-between hover:bg-zinc-800 text-zinc-200 focus-visible:outline-none focus-visible:bg-zinc-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <EyeOff
                        className={`w-3.5 h-3.5 ${
                          trackedStatus === 'skip'
                            ? 'text-orange-400'
                            : 'text-zinc-400'
                        }`}
                      />
                      <span>Skip</span>
                    </span>
                    {trackedStatus === 'skip' && (
                      <Check className="w-3.5 h-3.5 text-orange-400" />
                    )}
                  </button>

                  <div className="border-t border-zinc-800/80 my-0.5" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleCopyLink}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold text-left flex items-center gap-2 hover:bg-zinc-800 text-zinc-200 focus-visible:outline-none focus-visible:bg-zinc-800 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Copy link</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  }
);
