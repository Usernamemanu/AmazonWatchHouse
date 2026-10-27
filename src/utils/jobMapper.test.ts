import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapRawJobToStandard,
  normalizeShiftType,
  extractPayNumber,
  extractWarehouseCode,
  mapJobsResponse,
} from './jobMapper';

test('normalizeShiftType handles diverse shift strings correctly', () => {
  assert.equal(normalizeShiftType('Full-Time Regular'), 'full-time');
  assert.equal(normalizeShiftType('Seasonal Associate Peak 2026'), 'seasonal');
  assert.equal(normalizeShiftType('Part-Time 20hrs'), 'part-time');
  assert.equal(normalizeShiftType('Flexible Shifts / AnyTime'), 'flexible');
  assert.equal(normalizeShiftType(undefined), 'full-time');
});

test('extractPayNumber extracts accurate floating point rates', () => {
  assert.equal(extractPayNumber('$21.50/hr'), 21.50);
  assert.equal(extractPayNumber('Earn up to $23.75 per hour'), 23.75);
  assert.equal(extractPayNumber(20.5), 20.5);
  assert.equal(extractPayNumber(''), 0);
  assert.equal(extractPayNumber(undefined), 0);
});

test('extractWarehouseCode detects Amazon fulfillment center codes', () => {
  assert.equal(extractWarehouseCode('Fulfillment Associate - ONT8', 'Ontario, CA'), 'ONT8');
  assert.equal(extractWarehouseCode('Sortation Center Specialist', 'Seattle, WA BFI4'), 'BFI4');
  assert.equal(extractWarehouseCode('Packer', 'Robbinsville, NJ', 'EWR4'), 'EWR4');
  assert.equal(extractWarehouseCode('Warehouse Worker', 'London'), '');
});

test('mapRawJobToStandard handles custom raw JSON objects properly', () => {
  const rawSample = {
    requisitionId: 'REQ-99238',
    job_title: 'Amazon Fulfillment Center Packer - ONT8',
    location: { city: 'Ontario', state: 'CA' },
    zipCode: '91761',
    schedule_type: 'Full-time Night Shift',
    hourly_rate: '$20.25 / hr',
    job_path: '/jobs/REQ-99238',
  };

  const job = mapRawJobToStandard(rawSample);
  assert.equal(job.id, 'REQ-99238');
  assert.equal(job.title, 'Amazon Fulfillment Center Packer - ONT8');
  assert.equal(job.location, 'Ontario, CA');
  assert.equal(job.postalCode, '91761');
  assert.equal(job.shiftType, 'full-time');
  assert.equal(job.payPerHour, 20.25);
  assert.equal(job.warehouseCode, 'ONT8');
  assert.equal(job.url, 'https://www.amazon.jobs/jobs/REQ-99238');
});

test('mapJobsResponse extracts arrays from object containers', () => {
  const payload = {
    total: 2,
    jobs: [
      { id: '1', title: 'Warehouse Worker 1', location: 'Riverside, CA', pay: '$19.00' },
      { id: '2', title: 'Warehouse Worker 2', location: 'San Bernardino, CA', pay: '$21.00' },
    ],
  };

  const jobs = mapJobsResponse(payload);
  assert.equal(jobs.length, 2);
  assert.equal(jobs[0].id, '1');
  assert.equal(jobs[1].payPerHour, 21.00);
});
