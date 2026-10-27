import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesFilter, filterJobs, findMatchingAlertJobs } from './filterJobs';
import { Job, FilterOptions } from '../types/job';

const mockJobs: Job[] = [
  {
    id: 'job-1',
    title: 'Warehouse Fulfillment Associate - ONT8',
    location: 'Ontario, CA',
    postalCode: '91761',
    shiftType: 'full-time',
    pay: '$21.50/hr',
    payPerHour: 21.5,
    url: 'https://hiring.amazon.com/job-1',
    dateFound: '2026-10-27T10:00:00Z',
    lastSeen: '2026-10-27T10:00:00Z',
    isFilled: false,
    isNew: true,
    warehouseCode: 'ONT8',
    scheduleSummary: 'Night Shift Thu-Sun',
  },
  {
    id: 'job-2',
    title: 'Seasonal Sortation Specialist',
    location: 'Seattle, WA',
    postalCode: '98101',
    shiftType: 'seasonal',
    pay: '$19.00/hr',
    payPerHour: 19.0,
    url: 'https://hiring.amazon.com/job-2',
    dateFound: '2026-10-26T10:00:00Z',
    lastSeen: '2026-10-27T10:00:00Z',
    isFilled: false,
    isNew: false,
    warehouseCode: 'BFI4',
    scheduleSummary: 'Day Shift Mon-Fri',
  },
  {
    id: 'job-3',
    title: 'Delivery Station Packer',
    location: 'Dallas, TX',
    postalCode: '75201',
    shiftType: 'part-time',
    pay: '$18.00/hr',
    payPerHour: 18.0,
    url: 'https://hiring.amazon.com/job-3',
    dateFound: '2026-10-25T10:00:00Z',
    lastSeen: '2026-10-27T10:00:00Z',
    isFilled: true,
    isNew: false,
    warehouseCode: 'DFW7',
    scheduleSummary: 'Weekend Mornings',
  },
];

test('matchesFilter accurately filters by keyword and warehouse code', () => {
  const baseFilter: FilterOptions = {
    keyword: 'ONT8',
    location: '',
    shiftType: 'all',
    minPay: 0,
    onlyNew: false,
  };

  assert.equal(matchesFilter(mockJobs[0], baseFilter), true);
  assert.equal(matchesFilter(mockJobs[1], baseFilter), false);
});

test('matchesFilter filters by shift type and minimum pay', () => {
  const payFilter: FilterOptions = {
    keyword: '',
    location: '',
    shiftType: 'full-time',
    minPay: 20,
    onlyNew: false,
  };

  assert.equal(matchesFilter(mockJobs[0], payFilter), true);
  assert.equal(matchesFilter(mockJobs[1], payFilter), false); // seasonal & $19
  assert.equal(matchesFilter(mockJobs[2], payFilter), false); // part-time & $18
});

test('matchesFilter respects onlyNew flag', () => {
  const newFilter: FilterOptions = {
    keyword: '',
    location: '',
    shiftType: 'all',
    minPay: 0,
    onlyNew: true,
  };

  assert.equal(matchesFilter(mockJobs[0], newFilter), true);
  assert.equal(matchesFilter(mockJobs[1], newFilter), false);
});

test('filterJobs returns correct subset', () => {
  const res = filterJobs(mockJobs, {
    keyword: '',
    location: 'California',
    shiftType: 'all',
    minPay: 0,
    onlyNew: false,
  });
  // Since 'Ontario, CA' has 'ca'
  const calRes = filterJobs(mockJobs, {
    keyword: '',
    location: 'Ontario',
    shiftType: 'all',
    minPay: 0,
    onlyNew: false,
  });
  assert.equal(calRes.length, 1);
  assert.equal(calRes[0].id, 'job-1');
});

test('findMatchingAlertJobs identifies jobs matching saved alert searches', () => {
  const savedSearches = [
    {
      id: 's1',
      name: 'High Pay CA Fulfilment',
      alertEnabled: true,
      filters: {
        keyword: 'ONT8',
        location: '',
        shiftType: 'all',
        minPay: 20,
        onlyNew: false,
      },
    },
  ];

  const matches = findMatchingAlertJobs([mockJobs[0], mockJobs[1]], savedSearches);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].job.id, 'job-1');
  assert.equal(matches[0].matchedSearchName, 'High Pay CA Fulfilment');
});
