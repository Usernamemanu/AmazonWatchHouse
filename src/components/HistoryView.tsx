/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  History,
  Search,
  CheckCircle2,
  XCircle,
  Archive,
  Building2,
  Calendar,
  ExternalLink,
  MapPin,
  TrendingUp,
  Download,
} from 'lucide-react';
import { Job, CountryCode } from '../types/job';
import { getCountryConfig, formatPayForCountry } from '../config/countries';
import { generateJobsCsv } from '../utils/filterJobs';

interface HistoryViewProps {
  selectedCountry: CountryCode;
  jobs: Job[];
  onApplyClick?: (job: Job) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  selectedCountry,
  jobs,
  onApplyClick,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'filled'>('all');
  const countryCfg = getCountryConfig(selectedCountry);

  const stats = useMemo(() => {
    const total = jobs.length;
    const active = jobs.filter(j => !j.isFilled).length;
    const filled = jobs.filter(j => j.isFilled).length;
    const payJobs = jobs.filter(j => (j.payAmount ?? j.payPerHour ?? 0) > 0);
    const avgPay =
      payJobs.length > 0
        ? payJobs.reduce((acc, curr) => acc + (curr.payAmount ?? curr.payPerHour ?? 0), 0) / payJobs.length
        : 0;

    return { total, active, filled, avgPay };
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      if (statusFilter === 'active' && job.isFilled) return false;
      if (statusFilter === 'filled' && !job.isFilled) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = job.title.toLowerCase().includes(q);
        const matchLoc = job.location.toLowerCase().includes(q);
        const matchCode = job.warehouseCode ? job.warehouseCode.toLowerCase().includes(q) : false;
        const matchId = job.id.toLowerCase().includes(q);
        if (!matchTitle && !matchLoc && !matchCode && !matchId) return false;
      }

      return true;
    });
  }, [jobs, statusFilter, searchQuery]);

  const handleExportCsv = () => {
    const csvContent = generateJobsCsv(filteredJobs);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `warehousewatch-history-${selectedCountry}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner & Stats */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <History className="w-6 h-6 text-amber-500" />
              <span>
                Job History Archive ({countryCfg.flag} {countryCfg.name})
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Audit trail of all {countryCfg.name} warehouse openings. Jobs no longer returned by the source are
              automatically flagged by the Closed/Filled Detector and greyed out.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 shadow-md shadow-orange-500/20 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <Download className="w-4 h-4" />
            <span>Export Archive to CSV</span>
          </button>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <div className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
              <Archive className="w-3.5 h-3.5 text-amber-400" />
              Total Logged ({countryCfg.code})
            </div>
            <div className="text-2xl font-black text-white mt-1">{stats.total}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Discovered over time</div>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <div className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Currently Active
            </div>
            <div className="text-2xl font-black text-emerald-400 mt-1">{stats.active}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Open on Amazon right now</div>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <div className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
              <XCircle className="w-3.5 h-3.5 text-rose-400" />
              Closed / Filled
            </div>
            <div className="text-2xl font-black text-slate-300 mt-1">{stats.filled}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Auto-detected &amp; greyed out</div>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <div className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
              Average Pay ({countryCfg.currencySymbol})
            </div>
            <div className="text-xl font-black text-amber-400 mt-1">
              {stats.avgPay > 0 ? formatPayForCountry(stats.avgPay, selectedCountry) : 'N/A'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Across logged listings</div>
          </div>
        </div>
      </div>

      {/* History Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/90 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={`Search ${countryCfg.name} history...`}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 w-full sm:w-auto justify-center">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              statusFilter === 'all'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            All ({jobs.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('active')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              statusFilter === 'active'
                ? 'bg-emerald-500 text-slate-950 font-bold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Active ({stats.active})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('filled')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              statusFilter === 'filled'
                ? 'bg-rose-500 text-white font-bold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Closed/Filled ({stats.filled})
          </button>
        </div>
      </div>

      {/* History Items List */}
      <div className="space-y-3">
        {filteredJobs.length === 0 ? (
          <div className="text-center py-16 bg-slate-900/40 rounded-2xl border border-slate-800 p-8 space-y-2">
            <p className="text-slate-300 text-sm">No historical listings match your search criteria.</p>
          </div>
        ) : (
          filteredJobs.map(job => (
            <div
              key={job.id}
              className={`rounded-2xl border p-4 sm:p-5 transition-all ${
                job.isFilled
                  ? 'bg-slate-950/60 border-slate-800/60 opacity-60 grayscale-[35%]'
                  : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {job.isFilled ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                        <XCircle className="w-3 h-3" />
                        Job Closed / Filled
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        <CheckCircle2 className="w-3 h-3" />
                        Active Open Listing
                      </span>
                    )}

                    {job.warehouseCode && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-bold bg-slate-800 text-amber-400">
                        <Building2 className="w-3 h-3 text-slate-400" />
                        {job.warehouseCode}
                      </span>
                    )}

                    <span className="text-xs uppercase px-2 py-0.5 rounded bg-slate-800/80 text-slate-300">
                      {job.shiftType}
                    </span>
                  </div>

                  <h3 className={`text-base font-bold ${job.isFilled ? 'text-slate-400 line-through' : 'text-white'}`}>
                    {job.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-amber-500" />
                      <span>{job.location}</span>
                    </span>

                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      <span>First seen: {new Date(job.dateFound).toLocaleDateString()}</span>
                    </span>

                    <span className="flex items-center gap-1 text-slate-400">
                      <span>
                        Last seen: {new Date(job.lastSeen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0">
                  <div className="text-base font-black text-amber-400">{job.pay}</div>

                  <a
                    href={job.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onApplyClick && onApplyClick(job)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      job.isFilled
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-sm'
                    }`}
                  >
                    <span>
                      {job.isFilled
                        ? `Archived (${countryCfg.code})`
                        : `Apply on Amazon ${countryCfg.code} ${countryCfg.flag}`}
                    </span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
