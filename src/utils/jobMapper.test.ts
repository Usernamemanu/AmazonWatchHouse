/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzePastedJobUrl,
  extractPayNumber,
  extractWarehouseCode,
  normalizeShiftType,
  parseBulkManualJobs,
  parseManualJobInput,
} from './jobMapper';

describe('UK WarehouseWatch URL Auto-Fill & Manual Import Parser', () => {
  it('auto-fills site, location, pay, and shift from pasted Amazon UK job URLs', () => {
    const analysis = analyzePastedJobUrl(
      'https://www.jobsatamazon.co.uk/app#/jobDetail?jobId=JOB-UK-LCY2-999&shift=part-time'
    );
    assert.equal(analysis.jobId, 'JOB-UK-LCY2-999');
    assert.equal(analysis.site, 'LCY2');
    assert.equal(analysis.location, 'Tilbury, Essex');
    assert.equal(analysis.type, 'part-time');
    assert.equal(analysis.missingRequiredFields.length, 0);
  });

  it('parses single Quick Add and Bulk Add job links into standard UK jobs', () => {
    const job = parseManualJobInput({
      url: 'https://www.jobsatamazon.co.uk/app#/jobDetail?jobId=JOB-UK-SOU1-505',
      location: 'Southampton, Hampshire',
      pay: '14.60',
      type: 'full-time',
    });
    assert.equal(job.id, 'JOB-UK-SOU1-505');
    assert.equal(job.site, 'SOU1');
    assert.equal(job.pay, '£14.60/hr');
    assert.equal(job.isManualImport, true);

    const bulk = parseBulkManualJobs({
      linksText: [
        'https://www.jobsatamazon.co.uk/app#/jobDetail?jobId=JOB-UK-LCY2-111',
        'https://www.jobsatamazon.co.uk/app#/jobDetail?jobId=JOB-UK-DSA6-222',
      ].join('\n'),
      defaultLocation: 'Tilbury, Essex',
    });
    assert.equal(bulk.length, 2);
    assert.equal(bulk[0].site, 'LCY2');
    assert.equal(bulk[1].site, 'DSA6');
  });

  it('normalizes UK shift types and extracts site codes & pay numbers', () => {
    assert.equal(normalizeShiftType('Weekend Part-Time'), 'part-time');
    assert.equal(normalizeShiftType('Seasonal Peak'), 'seasonal');
    assert.equal(normalizeShiftType('FlexTime'), 'flexible');
    assert.equal(extractWarehouseCode('Operative - EUKA', 'Peterborough'), 'EUKA');
    assert.equal(extractPayNumber('£15.10/hr'), 15.1);
  });
});
