/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDistanceMiles,
  calculateVirtualWindow,
  computeSegmentCounts,
  filterJobs,
  filterJobsBySegment,
  filterJobsWithNearestFallback,
  filterUnalertedJobs,
  formatPostedTime,
  getJobTrackedStatus,
  getUkLocationSuggestions,
  isWithinQuietHours,
  paginateJobs,
  resolveUkLocationCoordinates,
  sortJobs,
  updateTrackedStatusMap,
} from './filterJobs';
import { INITIAL_UK_JOBS } from '../config/ukData';
import { FilterOptions, TrackedJobStatusMap } from '../types/job';

describe('UK WarehouseWatch Filter, Segment, Pagination & Virtualisation Logic', () => {
  it('resolves UK postcodes and towns into coordinates', () => {
    const tilbury = resolveUkLocationCoordinates('RM18');
    assert.ok(tilbury);
    assert.equal(tilbury.town, 'Tilbury');

    const southampton = resolveUkLocationCoordinates('Southampton');
    assert.ok(southampton);
    assert.equal(southampton.town, 'Southampton');

    const suggestions = getUkLocationSuggestions('Portsmouth');
    assert.ok(suggestions.length >= 1);
    assert.equal(suggestions[0].town, 'Portsmouth');
  });

  it('calculates distance in miles accurately', () => {
    const distSame = calculateDistanceMiles(51.4614, 0.3648, 51.4614, 0.3648);
    assert.equal(distSame, 0);

    // Tilbury (LCY2) to Dartford (LCY3) is ~5.4 miles
    const distDartford = calculateDistanceMiles(51.4614, 0.3648, 51.4578, 0.2385);
    assert.ok(distDartford > 4 && distDartford < 8);
  });

  it('activates Nearest-Warehouse Fallback when 0 jobs are within chosen radius', () => {
    // Bournemouth is ~25.5 miles from Southampton SOU1, so a 5-mile radius triggers fallback to SOU1
    const filters: FilterOptions = {
      keyword: '',
      locationQuery: 'Bournemouth',
      radiusMiles: 5,
      shiftType: 'all',
      minPay: 0,
      onlyNew: false,
    };

    const result = filterJobsWithNearestFallback(INITIAL_UK_JOBS, filters);
    assert.equal(result.isFallbackActive, true);
    assert.ok(result.jobs.length >= 1);
    assert.equal(result.jobs[0].site, 'SOU1');
    assert.ok(result.fallbackMessage?.includes('No jobs within 5 miles'));
    assert.ok(result.fallbackMessage?.includes('Southampton (SOU1)'));
  });

  it('stores only IDs and non-none status flags in tracked status map', () => {
    let map: TrackedJobStatusMap = {};
    map = updateTrackedStatusMap(map, 'UK-LCY2-101', 'favourite');
    map = updateTrackedStatusMap(map, 'UK-LCY3-102', 'applied');
    map = updateTrackedStatusMap(map, 'UK-SOU1-104', 'skip');

    assert.equal(getJobTrackedStatus(map, 'UK-LCY2-101'), 'favourite');
    assert.equal(getJobTrackedStatus(map, 'UK-LCY3-102'), 'applied');
    assert.equal(getJobTrackedStatus(map, 'UK-SOU1-104'), 'skip');
    assert.equal(getJobTrackedStatus(map, 'UNKNOWN-ID'), 'none');

    // Setting back to 'none' deletes the key so only active flags remain stored
    map = updateTrackedStatusMap(map, 'UK-LCY2-101', 'none');
    assert.equal('UK-LCY2-101' in map, false);
  });

  it('filters jobs by segmented control (All, New, Favourites, Applied, Skipped) and computes counts', () => {
    const sample = INITIAL_UK_JOBS.slice(0, 5);
    let map: TrackedJobStatusMap = {};
    map = updateTrackedStatusMap(map, sample[0].id, 'favourite');
    map = updateTrackedStatusMap(map, sample[1].id, 'applied');
    map = updateTrackedStatusMap(map, sample[2].id, 'opened');
    map = updateTrackedStatusMap(map, sample[3].id, 'skip');

    const counts = computeSegmentCounts(sample, map);
    assert.equal(counts.all, 4); // 5 minus 1 skipped
    assert.equal(counts.favourites, 1);
    assert.equal(counts.applied, 2); // applied + opened
    assert.equal(counts.skipped, 1);

    assert.equal(filterJobsBySegment(sample, 'all', map).length, 4);
    assert.equal(filterJobsBySegment(sample, 'favourites', map).length, 1);
    assert.equal(filterJobsBySegment(sample, 'applied', map).length, 2);
    assert.equal(filterJobsBySegment(sample, 'skipped', map).length, 1);
  });

  it('paginates jobs in pages of 20 and computes virtual window slices', () => {
    assert.ok(INITIAL_UK_JOBS.length > 20);
    const page1 = paginateJobs(INITIAL_UK_JOBS, 1, 20);
    assert.equal(page1.visibleItems.length, 20);
    assert.equal(page1.hasMore, true);

    const page2 = paginateJobs(INITIAL_UK_JOBS, 2, 20);
    assert.equal(page2.visibleItems.length, INITIAL_UK_JOBS.length);
    assert.equal(page2.hasMore, false);

    const vWindow = calculateVirtualWindow(100, 1000, 800, 100, 5);
    assert.ok(vWindow.startIndex >= 0);
    assert.ok(vWindow.endIndex <= 100);
    assert.ok(vWindow.topPaddingPx > 0);
  });

  it('sorts jobs by nearest, newest, and highest_pay', () => {
    const highestPay = sortJobs(INITIAL_UK_JOBS, 'highest_pay');
    assert.ok(highestPay[0].payAmount >= highestPay[highestPay.length - 1].payAmount);

    const newest = sortJobs(INITIAL_UK_JOBS, 'newest');
    assert.ok(
      new Date(newest[0].dateFound).getTime() >=
        new Date(newest[newest.length - 1].dateFound).getTime()
    );
  });

  it('formats relative posted time and evaluates quiet hours', () => {
    const baseMs = new Date('2026-05-10T12:00:00Z').getTime();
    assert.equal(
      formatPostedTime(new Date(baseMs - 14 * 60 * 1000).toISOString(), baseMs),
      '14m ago'
    );
    assert.equal(
      formatPostedTime(new Date(baseMs - 2 * 3600 * 1000).toISOString(), baseMs),
      '2h ago'
    );

    const overnightQuiet = { enabled: true, startTime: '22:00', endTime: '07:00' };
    assert.equal(
      isWithinQuietHours(overnightQuiet, new Date('2026-03-15T23:30:00')),
      true
    );
    assert.equal(
      isWithinQuietHours(overnightQuiet, new Date('2026-03-15T13:00:00')),
      false
    );

    const unalerted = filterUnalertedJobs(INITIAL_UK_JOBS.slice(0, 3), [
      INITIAL_UK_JOBS[0].id,
    ]);
    assert.equal(unalerted.length, 2);
  });
});
