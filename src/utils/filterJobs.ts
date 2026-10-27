/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Job, FilterOptions } from '../types/job';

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

  // Location / Postcode filter
  if (filters.location && filters.location.trim()) {
    const locQ = filters.location.toLowerCase().trim();
    const matchesLoc = job.location.toLowerCase().includes(locQ);
    const matchesPostal = job.postalCode ? job.postalCode.toLowerCase().includes(locQ) : false;
    const matchesWarehouse = job.warehouseCode ? job.warehouseCode.toLowerCase().includes(locQ) : false;

    if (!matchesLoc && !matchesPostal && !matchesWarehouse) {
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
  if (filters.minPay > 0) {
    if (job.payPerHour > 0 && job.payPerHour < filters.minPay) {
      return false;
    }
    // If minPay requested but job pay is 0/unknown, exclude if strict, or include if not specified
    if (job.payPerHour === 0 && filters.minPay > 15) {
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
 * Checks which of the new jobs match any active alert saved search
 */
export function findMatchingAlertJobs(
  newJobs: Job[],
  savedSearches: Array<{ id: string; name: string; alertEnabled: boolean; filters: FilterOptions }>
): Array<{ job: Job; matchedSearchName: string }> {
  const matches: Array<{ job: Job; matchedSearchName: string }> = [];

  for (const job of newJobs) {
    for (const search of savedSearches) {
      if (search.alertEnabled && matchesFilter(job, search.filters)) {
        matches.push({ job, matchedSearchName: search.name });
        break; // Match once per job
      }
    }
  }

  return matches;
}
