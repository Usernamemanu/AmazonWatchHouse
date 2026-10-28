/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Job,
  FilterOptions,
  SortOption,
  QuietHoursConfig,
  UkLocationSuggestion,
  RadiusOption,
  JobSegment,
  JobUserStatus,
  TrackedJobStatusMap,
} from '../types/job';
import {
  UK_LOCATIONS_GAZETTEER,
  UK_WAREHOUSE_SITES,
} from '../config/ukData';

export const PAGE_SIZE = 20;

/**
 * Formats an ISO timestamp into a compact relative posted time string ("Just now", "14m ago", "2h ago", "3d ago")
 */
export function formatPostedTime(isoDate: string, nowMs: number = Date.now()): string {
  const parsed = new Date(isoDate).getTime();
  if (!Number.isFinite(parsed)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

/**
 * Updates the lightweight tracked job status map (storing ONLY IDs and non-'none' status flags)
 */
export function updateTrackedStatusMap(
  currentMap: TrackedJobStatusMap,
  jobId: string,
  nextStatus: JobUserStatus
): TrackedJobStatusMap {
  const next = { ...currentMap };
  if (!nextStatus || nextStatus === 'none') {
    delete next[jobId];
  } else {
    next[jobId] = nextStatus;
  }
  return next;
}

/**
 * Returns the tracked status for a job ID from the lightweight status map
 */
export function getJobTrackedStatus(
  trackedMap: TrackedJobStatusMap,
  jobId: string
): JobUserStatus {
  return trackedMap[jobId] || 'none';
}

/**
 * Filters jobs according to the active segmented control tab:
 * All, New, Favourites, Applied, Skipped
 */
export function filterJobsBySegment(
  jobs: Job[],
  segment: JobSegment,
  trackedMap: TrackedJobStatusMap
): Job[] {
  switch (segment) {
    case 'new':
      return jobs.filter(
        (j) => Boolean(j.isNew) && getJobTrackedStatus(trackedMap, j.id) !== 'skip'
      );
    case 'favourites':
      return jobs.filter((j) => getJobTrackedStatus(trackedMap, j.id) === 'favourite');
    case 'applied':
      return jobs.filter((j) => {
        const st = getJobTrackedStatus(trackedMap, j.id);
        return st === 'applied' || st === 'opened';
      });
    case 'skipped':
      return jobs.filter((j) => getJobTrackedStatus(trackedMap, j.id) === 'skip');
    case 'all':
    default:
      return jobs.filter((j) => getJobTrackedStatus(trackedMap, j.id) !== 'skip');
  }
}

/**
 * Computes badge counts for each segment in the segmented control
 */
export function computeSegmentCounts(
  jobs: Job[],
  trackedMap: TrackedJobStatusMap
): Record<JobSegment, number> {
  let all = 0;
  let newCount = 0;
  let favourites = 0;
  let applied = 0;
  let skipped = 0;

  for (const job of jobs) {
    const status = getJobTrackedStatus(trackedMap, job.id);
    if (status === 'skip') {
      skipped++;
      continue;
    }
    all++;
    if (job.isNew) newCount++;
    if (status === 'favourite') favourites++;
    if (status === 'applied' || status === 'opened') applied++;
  }

  return {
    all,
    new: newCount,
    favourites,
    applied,
    skipped,
  };
}

/**
 * Paginates a list of jobs in pages of 20 for infinite scroll
 */
export function paginateJobs<T>(
  items: T[],
  pagesLoaded: number,
  pageSize: number = PAGE_SIZE
): {
  visibleItems: T[];
  hasMore: boolean;
  totalCount: number;
} {
  const safePages = Math.max(1, pagesLoaded);
  const limit = safePages * pageSize;
  return {
    visibleItems: items.slice(0, limit),
    hasMore: items.length > limit,
    totalCount: items.length,
  };
}

/**
 * Computes virtualised window indices and top/bottom spacer heights for long lists
 */
export function calculateVirtualWindow(
  totalItems: number,
  scrollTop: number,
  viewportHeight: number,
  rowHeight: number = 108,
  overscan: number = 8
): {
  startIndex: number;
  endIndex: number;
  topPaddingPx: number;
  bottomPaddingPx: number;
} {
  if (totalItems <= 30 || rowHeight <= 0) {
    return {
      startIndex: 0,
      endIndex: totalItems,
      topPaddingPx: 0,
      bottomPaddingPx: 0,
    };
  }

  const rawStart = Math.floor(Math.max(0, scrollTop) / rowHeight);
  const visibleCount = Math.ceil(Math.max(300, viewportHeight) / rowHeight);
  const startIndex = Math.max(0, rawStart - overscan);
  const endIndex = Math.min(totalItems, rawStart + visibleCount + overscan);

  const topPaddingPx = startIndex * rowHeight;
  const bottomPaddingPx = Math.max(0, (totalItems - endIndex) * rowHeight);

  return {
    startIndex,
    endIndex,
    topPaddingPx,
    bottomPaddingPx,
  };
}

/**
 * Calculates great-circle distance in miles between two coordinates using Haversine formula
 */
export function calculateDistanceMiles(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 3958.8; // Earth radius in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

/**
 * Returns autocomplete suggestions for UK postcodes, partial postcodes (e.g. RM18, SO14), or UK towns
 */
export function getUkLocationSuggestions(query: string): UkLocationSuggestion[] {
  const q = query.trim().toLowerCase();
  if (!q) return UK_LOCATIONS_GAZETTEER.slice(0, 6);

  return UK_LOCATIONS_GAZETTEER.filter(
    (item) =>
      item.town.toLowerCase().includes(q) ||
      item.postcodeOrArea.toLowerCase().includes(q) ||
      item.label.toLowerCase().includes(q) ||
      (item.county && item.county.toLowerCase().includes(q))
  ).slice(0, 7);
}

/**
 * Resolves a typed UK postcode or town string into coordinates using built-in gazetteer & warehouse sites
 */
export function resolveUkLocationCoordinates(
  query: string
): UkLocationSuggestion | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  const exactGazetteer = UK_LOCATIONS_GAZETTEER.find(
    (g) =>
      g.town.toLowerCase() === q ||
      g.postcodeOrArea.toLowerCase() === q ||
      q.startsWith(g.postcodeOrArea.toLowerCase()) ||
      g.label.toLowerCase() === q
  );
  if (exactGazetteer) return exactGazetteer;

  const partialGazetteer = UK_LOCATIONS_GAZETTEER.find(
    (g) =>
      g.town.toLowerCase().includes(q) ||
      g.postcodeOrArea.toLowerCase().includes(q) ||
      g.label.toLowerCase().includes(q)
  );
  if (partialGazetteer) return partialGazetteer;

  const siteMatch = UK_WAREHOUSE_SITES.find(
    (s) =>
      s.site.toLowerCase() === q ||
      s.town.toLowerCase().includes(q) ||
      s.postalCode.toLowerCase().includes(q)
  );
  if (siteMatch) {
    return {
      label: `${siteMatch.town}, ${siteMatch.county} (${siteMatch.postalCode})`,
      postcodeOrArea: siteMatch.postalCode.split(' ')[0],
      town: siteMatch.town,
      county: siteMatch.county,
      lat: siteMatch.lat,
      lng: siteMatch.lng,
    };
  }

  return null;
}

/**
 * Attaches distanceMiles to each job from user coordinates
 */
export function attachJobDistances(
  jobs: Job[],
  userLat?: number,
  userLng?: number
): Job[] {
  if (typeof userLat !== 'number' || typeof userLng !== 'number') {
    return jobs;
  }
  return jobs.map((job) => ({
    ...job,
    distanceMiles: calculateDistanceMiles(userLat, userLng, job.lat, job.lng),
  }));
}

/**
 * Checks if a single job matches non-radius base filter criteria (keyword, shiftType, minPay, onlyNew)
 */
export function matchesBaseCriteria(job: Job, filters: FilterOptions): boolean {
  if (filters.keyword && filters.keyword.trim()) {
    const q = filters.keyword.toLowerCase().trim();
    const titleMatch = job.title.toLowerCase().includes(q);
    const locationMatch = job.location.toLowerCase().includes(q);
    const siteMatch = (job.site || '').toLowerCase().includes(q);

    if (!titleMatch && !locationMatch && !siteMatch) {
      return false;
    }
  }

  if (filters.shiftType && filters.shiftType !== 'all') {
    if (job.shiftType !== filters.shiftType && job.type !== filters.shiftType) {
      return false;
    }
  }

  const jobPay = job.payAmount ?? job.payPerHour ?? 0;
  if (filters.minPay > 0) {
    if (jobPay > 0 && jobPay < filters.minPay) {
      return false;
    }
    if (jobPay === 0 && filters.minPay > 10) {
      return false;
    }
  }

  if (filters.onlyNew && !job.isNew) {
    return false;
  }

  return true;
}

/**
 * Checks if a single job matches all filter options including location & radius
 */
export function matchesFilter(job: Job, filters: FilterOptions): boolean {
  if (!matchesBaseCriteria(job, filters)) return false;

  const hasCoords =
    typeof filters.userLat === 'number' && typeof filters.userLng === 'number';
  if (hasCoords) {
    const dist =
      typeof job.distanceMiles === 'number'
        ? job.distanceMiles
        : calculateDistanceMiles(
            filters.userLat!,
            filters.userLng!,
            job.lat,
            job.lng
          );
    if (filters.radiusMiles && dist > filters.radiusMiles) {
      return false;
    }
  } else if (filters.locationQuery && filters.locationQuery.trim()) {
    const resolved = resolveUkLocationCoordinates(filters.locationQuery);
    if (resolved) {
      const dist = calculateDistanceMiles(
        resolved.lat,
        resolved.lng,
        job.lat,
        job.lng
      );
      if (filters.radiusMiles && dist > filters.radiusMiles) {
        return false;
      }
    } else {
      const locQ = filters.locationQuery.toLowerCase().trim();
      const matchesLoc = job.location.toLowerCase().includes(locQ);
      const matchesPostal = job.postalCode
        ? job.postalCode.toLowerCase().includes(locQ)
        : false;
      const matchesSite = (job.site || '').toLowerCase().includes(locQ);
      if (!matchesLoc && !matchesPostal && !matchesSite) return false;
    }
  }

  return true;
}

export function filterJobs(jobs: Job[], filters: FilterOptions): Job[] {
  return jobs.filter((job) => matchesFilter(job, filters));
}

export interface NearestFallbackResult {
  jobs: Job[];
  isFallbackActive: boolean;
  fallbackMessage?: string;
  nearestSiteName?: string;
  nearestDistanceMiles?: number;
  suggestedRadiusMiles?: RadiusOption;
}

/**
 * Filters jobs with automatic Nearest-Warehouse Fallback:
 * If a location/coordinates search is active and 0 jobs are found within the chosen radius,
 * automatically expands to the nearest warehouse site that has open jobs matching base criteria.
 */
export function filterJobsWithNearestFallback(
  jobs: Job[],
  filters: FilterOptions
): NearestFallbackResult {
  let activeLat = filters.userLat;
  let activeLng = filters.userLng;

  if (
    (typeof activeLat !== 'number' || typeof activeLng !== 'number') &&
    filters.locationQuery?.trim()
  ) {
    const resolved = resolveUkLocationCoordinates(filters.locationQuery);
    if (resolved) {
      activeLat = resolved.lat;
      activeLng = resolved.lng;
    }
  }

  const jobsWithDistances = attachJobDistances(jobs, activeLat, activeLng);
  const baseMatched = jobsWithDistances.filter((j) =>
    matchesBaseCriteria(j, filters)
  );

  if (typeof activeLat !== 'number' || typeof activeLng !== 'number') {
    if (filters.locationQuery?.trim()) {
      const direct = filterJobs(jobsWithDistances, filters);
      return { jobs: direct, isFallbackActive: false };
    }
    return { jobs: baseMatched, isFallbackActive: false };
  }

  const withinRadius = baseMatched.filter(
    (j) =>
      typeof j.distanceMiles === 'number' && j.distanceMiles <= filters.radiusMiles
  );

  if (withinRadius.length > 0) {
    return { jobs: withinRadius, isFallbackActive: false };
  }

  if (baseMatched.length === 0) {
    return { jobs: [], isFallbackActive: false };
  }

  const sortedByDistance = [...baseMatched].sort(
    (a, b) => (a.distanceMiles ?? 9999) - (b.distanceMiles ?? 9999)
  );
  const closestJob = sortedByDistance[0];
  const closestSite = closestJob.site || closestJob.location;
  const closestDist = closestJob.distanceMiles ?? 0;

  const fallbackJobs = sortedByDistance.filter(
    (j) =>
      (j.site && j.site === closestJob.site) ||
      Math.abs((j.distanceMiles ?? 9999) - closestDist) <= 3
  );

  const townName = closestJob.location.split(',')[0].trim();
  const radiusOptions: RadiusOption[] = [5, 10, 15, 25, 50];
  const suggestedRadiusMiles =
    radiusOptions.find(
      (r) => r >= Math.ceil(closestDist) && r > filters.radiusMiles
    ) || 50;

  return {
    jobs: fallbackJobs,
    isFallbackActive: true,
    nearestSiteName: `${townName} (${closestSite})`,
    nearestDistanceMiles: closestDist,
    suggestedRadiusMiles,
    fallbackMessage: `No jobs within ${filters.radiusMiles} miles. Showing the nearest: ${townName} (${closestSite}), ${closestDist.toFixed(1)} miles away.`,
  };
}

/**
 * Sorts jobs by 'nearest', 'newest', or 'highest_pay'
 */
export function sortJobs(jobs: Job[], sortBy: SortOption): Job[] {
  const copy = [...jobs];
  switch (sortBy) {
    case 'nearest':
      return copy.sort(
        (a, b) => (a.distanceMiles ?? 9999) - (b.distanceMiles ?? 9999)
      );
    case 'highest_pay':
      return copy.sort(
        (a, b) =>
          (b.payAmount ?? b.payPerHour ?? 0) - (a.payAmount ?? a.payPerHour ?? 0)
      );
    case 'newest':
    default:
      return copy.sort(
        (a, b) =>
          new Date(b.dateFound).getTime() - new Date(a.dateFound).getTime()
      );
  }
}

/**
 * Evaluates whether a given time falls inside Quiet Hours (e.g. 22:00 to 07:00)
 */
export function isWithinQuietHours(
  quietHours?: QuietHoursConfig,
  nowDate: Date = new Date()
): boolean {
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
    return currentMins >= startMins || currentMins < endMins;
  }
}

/**
 * Deduplicates incoming jobs against already alerted job IDs so the same job is never alerted twice
 */
export function filterUnalertedJobs(
  jobs: Job[],
  alertedIds: Set<string> | string[]
): Job[] {
  const seen = alertedIds instanceof Set ? alertedIds : new Set(alertedIds);
  return jobs.filter((j) => !seen.has(j.id));
}
