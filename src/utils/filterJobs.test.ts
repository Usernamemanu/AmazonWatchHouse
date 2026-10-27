import test from 'node:test';
import assert from 'node:assert/strict';
import {
  matchesFilter,
  filterJobs,
  sortJobs,
  isWithinQuietHours,
  resolveAlertPriority,
  findMatchingAlertJobs,
  filterUnalertedJobs,
  calculateDashboardStats,
  generateJobsCsv,
} from './filterJobs';
import { Job, FilterOptions } from '../types/job';

const mockJobs: Job[] = [
  {
    id: 'job-1',
    countryCode: 'GB',
    title: 'Warehouse Fulfilment Operative - LCY2',
    location: 'Tilbury, Essex',
    postalCode: 'RM18 7AN',
    distanceMiles: 4.2,
    shiftType: 'full-time',
    pay: '£14.80 / hr',
    payAmount: 14.8,
    payPerHour: 14.8,
    payUnit: 'hour',
    currencySymbol: '£',
    url: 'https://www.jobsatamazon.co.uk/job-1',
    dateFound: '2026-10-27T12:00:00Z',
    lastSeen: '2026-10-27T12:00:00Z',
    isFilled: false,
    isNew: true,
    warehouseCode: 'LCY2',
    scheduleSummary: 'Night Shift Thu-Sun',
  },
  {
    id: 'job-2',
    countryCode: 'GB',
    title: 'Seasonal Sortation Operative - DSA6',
    location: 'Doncaster, South Yorkshire',
    postalCode: 'DN4 5JS',
    distanceMiles: 12.5,
    shiftType: 'seasonal',
    pay: '£13.65 / hr',
    payAmount: 13.65,
    payPerHour: 13.65,
    payUnit: 'hour',
    currencySymbol: '£',
    url: 'https://www.jobsatamazon.co.uk/job-2',
    dateFound: '2026-10-26T10:00:00Z',
    lastSeen: '2026-10-27T10:00:00Z',
    isFilled: false,
    isNew: false,
    warehouseCode: 'DSA6',
    scheduleSummary: 'Day Shift Mon-Fri',
  },
  {
    id: 'job-3',
    countryCode: 'GB',
    title: 'Delivery Station Operative - LCY3',
    location: 'Dartford, Kent',
    postalCode: 'DA1 5PR',
    distanceMiles: 2.1,
    shiftType: 'part-time',
    pay: '£15.10 / hr',
    payAmount: 15.1,
    payPerHour: 15.1,
    payUnit: 'hour',
    currencySymbol: '£',
    url: 'https://www.jobsatamazon.co.uk/job-3',
    dateFound: '2026-10-25T10:00:00Z',
    lastSeen: '2026-10-27T10:00:00Z',
    isFilled: false,
    isNew: false,
    warehouseCode: 'LCY3',
    scheduleSummary: 'Weekend Mornings',
  },
];

test('matchesFilter accurately filters by keyword, facility code, and radius', () => {
  const baseFilter: FilterOptions = {
    keyword: 'LCY2',
    location: '',
    shiftType: 'all',
    minPay: 0,
    onlyNew: false,
  };

  assert.equal(matchesFilter(mockJobs[0], baseFilter), true);
  assert.equal(matchesFilter(mockJobs[1], baseFilter), false);

  const radiusFilter: FilterOptions = {
    keyword: '',
    location: '',
    radiusMiles: 5,
    shiftType: 'all',
    minPay: 0,
    onlyNew: false,
  };
  assert.equal(matchesFilter(mockJobs[0], radiusFilter), true);
  assert.equal(matchesFilter(mockJobs[1], radiusFilter), false);
});

test('sortJobs sorts by newest, highest_pay, and nearest', () => {
  const byPay = sortJobs(mockJobs, 'highest_pay');
  assert.equal(byPay[0].id, 'job-3'); // £15.10
  assert.equal(byPay[1].id, 'job-1'); // £14.80

  const byNearest = sortJobs(mockJobs, 'nearest');
  assert.equal(byNearest[0].id, 'job-3'); // 2.1 miles
  assert.equal(byNearest[2].id, 'job-2'); // 12.5 miles

  const byNewest = sortJobs(mockJobs, 'newest');
  assert.equal(byNewest[0].id, 'job-1');
});

test('isWithinQuietHours detects overnight quiet hours accurately', () => {
  const qh = { enabled: true, startTime: '22:00', endTime: '07:00' };
  const lateNight = new Date('2026-10-27T23:15:00');
  const earlyMorning = new Date('2026-10-27T05:30:00');
  const midDay = new Date('2026-10-27T14:00:00');

  assert.equal(isWithinQuietHours(qh, lateNight), true);
  assert.equal(isWithinQuietHours(qh, earlyMorning), true);
  assert.equal(isWithinQuietHours(qh, midDay), false);
});

test('resolveAlertPriority promotes high-pay jobs to instant alert', () => {
  // UK threshold is £14.50
  assert.equal(resolveAlertPriority(mockJobs[0], 'daily_digest', 14.5), 'instant');
  assert.equal(resolveAlertPriority(mockJobs[1], 'daily_digest', 14.5), 'daily_digest');
});

test('filterUnalertedJobs prevents duplicate job alerts', () => {
  const seen = new Set(['job-1']);
  const unalerted = filterUnalertedJobs(mockJobs, seen);
  assert.equal(unalerted.length, 2);
  assert.equal(unalerted.some(j => j.id === 'job-1'), false);
});

test('calculateDashboardStats and generateJobsCsv output valid stats and CSV rows', () => {
  const stats = calculateDashboardStats(mockJobs, 'GB');
  assert.equal(stats.totalJobs, 3);
  assert.ok(stats.topPayingLocation.includes('LCY3'));

  const csv = generateJobsCsv(mockJobs);
  assert.ok(csv.includes('Job ID,Country,Title'));
  assert.ok(csv.includes('job-1,GB,Warehouse Fulfilment Operative - LCY2'));
});
