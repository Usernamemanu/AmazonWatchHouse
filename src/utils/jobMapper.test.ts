import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapRawJobToStandard,
  normalizeShiftType,
  extractPayNumber,
  extractWarehouseCode,
  mapJobsResponse,
} from './jobMapper';
import { COUNTRIES_CONFIG, getCountryConfig, formatPayForCountry } from '../config/countries';

test('COUNTRIES_CONFIG defines United Kingdom, United States, and India with complete fields', () => {
  assert.equal(COUNTRIES_CONFIG.length, 3);
  const gb = getCountryConfig('GB');
  const us = getCountryConfig('US');
  const ind = getCountryConfig('IN');

  assert.equal(gb.currencySymbol, '£');
  assert.equal(gb.payUnit, 'hour');
  assert.ok(gb.sampleJobs.length >= 4);

  assert.equal(us.currencySymbol, '$');
  assert.equal(us.payUnit, 'hour');
  assert.ok(us.sampleJobs.length >= 4);

  assert.equal(ind.currencySymbol, '₹');
  assert.equal(ind.payUnit, 'month');
  assert.ok(ind.sampleJobs.length >= 4);
});

test('formatPayForCountry formats UK, US, and India pay strings accurately', () => {
  assert.equal(formatPayForCountry(14.8, 'GB'), '£14.80 / hr');
  assert.equal(formatPayForCountry(21.75, 'US'), '$21.75 / hr');
  assert.equal(formatPayForCountry(24500, 'IN'), '₹24,500 / month');
});

test('normalizeShiftType handles diverse shift strings correctly', () => {
  assert.equal(normalizeShiftType('Full-Time Regular'), 'full-time');
  assert.equal(normalizeShiftType('Seasonal Associate Peak 2026'), 'seasonal');
  assert.equal(normalizeShiftType('Great Indian Festival Festive Shift'), 'seasonal');
  assert.equal(normalizeShiftType('Part-Time 20hrs'), 'part-time');
  assert.equal(normalizeShiftType('Flexible Shifts / AnyTime'), 'flexible');
  assert.equal(normalizeShiftType(undefined), 'full-time');
});

test('extractPayNumber extracts accurate floating point rates', () => {
  assert.equal(extractPayNumber('$21.50/hr'), 21.50);
  assert.equal(extractPayNumber('£14.80 / hr'), 14.80);
  assert.equal(extractPayNumber('₹24,500 / month'), 24500);
  assert.equal(extractPayNumber(20.5), 20.5);
  assert.equal(extractPayNumber(''), 0);
});

test('extractWarehouseCode detects UK, US, and India Amazon fulfillment center codes', () => {
  assert.equal(extractWarehouseCode('Fulfillment Associate - ONT8', 'Ontario, CA', undefined, 'US'), 'ONT8');
  assert.equal(extractWarehouseCode('Warehouse Operative - EUKA', 'Peterborough', undefined, 'GB'), 'EUKA');
  assert.equal(extractWarehouseCode('Process Associate - BLR5', 'Bengaluru', undefined, 'IN'), 'BLR5');
});

test('mapRawJobToStandard maps custom raw JSON objects with country localization', () => {
  const rawUkSample = {
    requisitionId: 'UK-REQ-500',
    job_title: 'Fulfilment Operative - DSA6',
    location: 'Doncaster, South Yorkshire',
    postal_code: 'DN4 5JS',
    schedule_type: 'Full-time Night Shift',
    hourly_rate: 14.65,
  };

  const ukJob = mapRawJobToStandard(rawUkSample, 'GB');
  assert.equal(ukJob.id, 'UK-REQ-500');
  assert.equal(ukJob.countryCode, 'GB');
  assert.equal(ukJob.currencySymbol, '£');
  assert.equal(ukJob.pay, '£14.65 / hr');
  assert.equal(ukJob.warehouseCode, 'DSA6');
  assert.ok(ukJob.url.includes('jobsatamazon.co.uk'));
});

test('mapJobsResponse extracts arrays from object containers', () => {
  const payload = {
    total: 2,
    jobs: [
      { id: '1', title: 'Warehouse Worker 1', location: 'Tilbury', pay: '£14.50' },
      { id: '2', title: 'Warehouse Worker 2', location: 'Dartford', pay: '£15.10' },
    ],
  };

  const jobs = mapJobsResponse(payload, 'GB');
  assert.equal(jobs.length, 2);
  assert.equal(jobs[0].countryCode, 'GB');
  assert.equal(jobs[1].payAmount, 15.10);
});
