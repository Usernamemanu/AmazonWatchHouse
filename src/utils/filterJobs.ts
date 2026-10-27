/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Job,
  FilterOptions,
  SortOption,
  QuietHoursConfig,
  AlertPriority,
  CountryCode,
} from '../types/job';
import { formatPayForCountry, getCountryConfig } from '../config/countries';

/**
 * Checks if a single job matches a given set of filter options
 */
export function matchesFilter(job: Job, filters: FilterOptions): boolean {
  // Keyword filter
  if (filters.keyword && filters.keyword.trim()) {
    const q = filters.keyword.toLowerCase().trim();
    const titleMatch = job.title.toLowerCase().includes(q);
    const locationMatch = job.location.toLowerCase().includes(q);
    const warehouseMatch = job.warehouseCode ? job.warehouseCode.toLowerCase().includes(q) : false;
    const descMatch = job.descriptionSnippet ? job.descriptionSnippet.toLowerCase().includes(q) : false;
    const scheduleMatch = job.scheduleSummary ? job.scheduleSummary.toLowerCase().includes(q) : false;

    if (!titleMatch && !locationMatch && !warehouseMatch && !descMatch && !scheduleMatch) {
      return false;
    }
  }

  // Location / Postcode / PIN filter
  if (filters.location && filters.location.trim()) {
    const locQ = filters.location.toLowerCase().trim();
    const matchesLoc = job.location.toLowerCase().includes(locQ);
    const matchesPostal = job.postalCode ? job.postalCode.toLowerCase().includes(locQ) : false;
    const matchesWarehouse = job.warehouseCode ? job.warehouseCode.toLowerCase().includes(locQ) : false;

    if (!matchesLoc && !matchesPostal && !matchesWarehouse) {
      return false;
    }
  }

  // Radius filter if specified
  if (filters.radiusMiles && filters.radiusMiles > 0 && typeof job.distanceMiles === 'number') {
    if (job.distanceMiles > filters.radiusMiles) {
      return false;
    }
  }

  // Shift type filter
  if (filters.shiftType && filters.shiftType !== 'all') {
    if (job.shiftType !== filters.shiftType) {
      return false;
    }
  }

  // Minimum pay filter
  const jobPay = job.payAmount ?? job.payPerHour ?? 0;
  if (filters.minPay > 0) {
    if (jobPay > 0 && jobPay < filters.minPay) {
      return false;
    }
    if (jobPay === 0 && filters.minPay > 10) {
      return false;
    }
  }

  // Only new filter
  if (filters.onlyNew && !job.isNew) {
    return false;
  }

  return true;
}

/**
 * Filters a list of jobs based on active filter criteria
 */
export function filterJobs(jobs: Job[], filters: FilterOptions): Job[] {
  return jobs.filter(job => matchesFilter(job, filters));
}

/**
 * Sorts jobs by 'newest', 'highest_pay', or 'nearest'
 */
export function sortJobs(jobs: Job[], sortBy: SortOption): Job[] {
  const copy = [...jobs];
  switch (sortBy) {
    case 'highest_pay':
      return copy.sort((a, b) => (b.payAmount ?? b.payPerHour ?? 0) - (a.payAmount ?? a.payPerHour ?? 0));
    case 'nearest':
      return copy.sort((a, b) => (a.distanceMiles ?? 999) - (b.distanceMiles ?? 999));
    case 'newest':
    default:
      return copy.sort((a, b) => new Date(b.dateFound).getTime() - new Date(a.dateFound).getTime());
  }
}

/**
 * Evaluates whether a given time falls inside Quiet Hours (e.g. 22:00 to 07:00)
 */
export function isWithinQuietHours(quietHours?: QuietHoursConfig, nowDate: Date = new Date()): boolean {
  if (!quietHours || !quietHours.enabled) return false;
  const [startH, startM] = quietHours.startTime.split(':').map(Number);
  const [endH, endM] = quietHours.endTime.split(':').map(Number);
  if (isNaN(startH) || isNaN(endH)) return false;

  const currentMins = nowDate.getHours() * 60 + nowDate.getMinutes();
  const startMins = startH * 60 + (startM || 0);
  const endMins = endH * 60 + (endM || 0);

  if (startMins <= endMins) {
    return currentMins >= startMins && currentMins < endMins;
  } else {
    // Overnight window (e.g. 22:00 to 07:00)
    return currentMins >= startMins || currentMins < endMins;
  }
}

/**
 * Determines whether a matching job should trigger an 'instant' alert or 'daily_digest'
 */
export function resolveAlertPriority(
  job: Job,
  searchPriority: AlertPriority = 'instant',
  highPayThreshold?: number
): AlertPriority {
  const pay = job.payAmount ?? job.payPerHour ?? 0;
  const threshold = highPayThreshold ?? getCountryConfig(job.countryCode).highPayThreshold;
  if (pay >= threshold) {
    return 'instant';
  }
  return searchPriority;
}

/**
 * Checks which of the new jobs match any active alert saved search
 */
export function findMatchingAlertJobs(
  newJobs: Job[],
  savedSearches: Array<{
    id: string;
    name: string;
    alertEnabled: boolean;
    filters: FilterOptions;
    priority?: AlertPriority;
    quietHours?: QuietHoursConfig;
  }>
): Array<{ job: Job; matchedSearchName: string; priority: AlertPriority; suppressedByQuietHours: boolean }> {
  const matches: Array<{
    job: Job;
    matchedSearchName: string;
    priority: AlertPriority;
    suppressedByQuietHours: boolean;
  }> = [];

  for (const job of newJobs) {
    for (const search of savedSearches) {
      if (search.alertEnabled && matchesFilter(job, search.filters)) {
        const priority = resolveAlertPriority(job, search.priority || 'instant');
        const suppressedByQuietHours = isWithinQuietHours(search.quietHours);
        matches.push({
          job,
          matchedSearchName: search.name,
          priority,
          suppressedByQuietHours,
        });
        break; // Match once per job
      }
    }
  }

  return matches;
}

/**
 * Deduplicates incoming jobs against already alerted job IDs so the same job is never alerted twice
 */
export function filterUnalertedJobs(jobs: Job[], alertedIds: Set<string> | string[]): Job[] {
  const seen = alertedIds instanceof Set ? alertedIds : new Set(alertedIds);
  return jobs.filter(j => !seen.has(j.id));
}

/**
 * Calculates compact stats strip metrics for a country's active jobs
 */
export function calculateDashboardStats(jobs: Job[], countryCode: CountryCode) {
  const totalJobs = jobs.length;
  const oneDayAgo = Date.now() - 1000 * 60 * 60 * 24;
  const newToday = jobs.filter(j => j.isNew || new Date(j.dateFound).getTime() >= oneDayAgo).length;

  const jobsWithPay = jobs.filter(j => (j.payAmount ?? j.payPerHour ?? 0) > 0);
  const avgPayNum =
    jobsWithPay.length > 0
      ? jobsWithPay.reduce((sum, j) => sum + (j.payAmount ?? j.payPerHour ?? 0), 0) / jobsWithPay.length
      : 0;

  let topLocation = 'N/A';
  let topPay = 0;
  for (const j of jobsWithPay) {
    const p = j.payAmount ?? j.payPerHour ?? 0;
    if (p > topPay) {
      topPay = p;
      topLocation = j.warehouseCode ? `${j.warehouseCode} (${j.location.split(',')[0]})` : j.location.split(',')[0];
    }
  }

  return {
    totalJobs,
    newToday,
    averagePayFormatted: avgPayNum > 0 ? formatPayForCountry(avgPayNum, countryCode) : 'N/A',
    topPayingLocation: topLocation,
  };
}

/**
 * Generates CSV string from a list of jobs for History Archive export
 */
export function generateJobsCsv(jobs: Job[]): string {
  const headers = [
    'Job ID',
    'Country',
    'Title',
    'Facility Code',
    'Location',
    'Postcode/PIN',
    'Shift Type',
    'Pay Rate',
    'Status',
    'Date Found',
    'Last Seen',
    'Apply URL',
  ];

  const escapeCsv = (val: string | number | undefined) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const rows = jobs.map(j => [
    j.id,
    j.countryCode || 'GB',
    j.title,
    j.warehouseCode || '',
    j.location,
    j.postalCode || '',
    j.shiftType,
    j.pay,
    j.isFilled ? 'Filled/Closed' : 'Active',
    j.dateFound,
    j.lastSeen,
    j.url,
  ].map(escapeCsv).join(','));

  return [headers.join(','), ...rows].join('\n');
}
