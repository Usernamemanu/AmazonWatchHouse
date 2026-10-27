/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Heart, CheckCircle2, EyeOff, ChevronDown, ChevronUp } from 'lucide-react';
import { Job, JobUserStatus, CountryCode } from '../types/job';
import { JobCard } from './JobCard';
import { getCountryConfig } from '../config/countries';

interface FavouritesViewProps {
  selectedCountry: CountryCode;
  jobs: Job[];
  onUpdateStatus: (jobId: string, status: JobUserStatus) => void;
}

export const FavouritesView: React.FC<FavouritesViewProps> = ({
  selectedCountry,
  jobs,
  onUpdateStatus,
}) => {
  const [showNotInterested, setShowNotInterested] = useState(false);
  const countryCfg = getCountryConfig(selectedCountry);

  const favouritedJobs = jobs.filter(j => j.userStatus === 'favourite');
  const appliedJobs = jobs.filter(j => j.userStatus === 'applied');
  const hiddenJobs = jobs.filter(j => j.userStatus === 'not_interested');

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Heart className="w-6 h-6 text-rose-400 fill-rose-400" />
          <span>
            Favourites &amp; Applied Jobs ({countryCfg.flag} {countryCfg.name})
          </span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Track Amazon warehouse positions you have shortlisted or already applied to, and manage hidden listings.
        </p>
      </div>

      {/* Favourites Section */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Heart className="w-4 h-4 text-rose-400" />
          <span>Favourited Jobs ({favouritedJobs.length})</span>
        </h3>
        {favouritedJobs.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-slate-900/40 border border-slate-800 text-xs text-slate-400">
            No favourited jobs in {countryCfg.name} yet. Click the <strong>Favourite</strong> button on any job card on the Dashboard.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {favouritedJobs.map(job => (
              <JobCard key={job.id} job={job} onUpdateStatus={onUpdateStatus} />
            ))}
          </div>
        )}
      </div>

      {/* Applied Section */}
      <div className="space-y-3 pt-2">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Applied Jobs ({appliedJobs.length})</span>
        </h3>
        {appliedJobs.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-slate-900/40 border border-slate-800 text-xs text-slate-400">
            No jobs marked as applied in {countryCfg.name} yet. Click <strong>Mark Applied</strong> on a job card to track your applications.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {appliedJobs.map(job => (
              <JobCard key={job.id} job={job} onUpdateStatus={onUpdateStatus} />
            ))}
          </div>
        )}
      </div>

      {/* Collapsible Hidden / Not Interested List */}
      <div className="pt-4 border-t border-slate-800">
        <button
          type="button"
          onClick={() => setShowNotInterested(p => !p)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
        >
          <EyeOff className="w-4 h-4 text-slate-400" />
          <span>Hidden "Not Interested" List ({hiddenJobs.length})</span>
          {showNotInterested ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showNotInterested && (
          <div className="mt-4 space-y-3">
            {hiddenJobs.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No hidden jobs for {countryCfg.name}.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {hiddenJobs.map(job => (
                  <JobCard key={job.id} job={job} onUpdateStatus={onUpdateStatus} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
