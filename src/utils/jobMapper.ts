/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * ============================================================================
 * WAREHOUSE WATCH - JOB MAPPING LAYER
 * ============================================================================
 * 
 * This file transforms raw JSON returned from your external jobs endpoint into
 * the standardized Job model used throughout WarehouseWatch.
 * 
 * --- HOW TO CUSTOMIZE THIS FOR YOUR ENDPOINT ---
 * 1. Open browser DevTools on hiring.amazon.com or amazon.jobs
 * 2. Look at the Network tab (Fetch/XHR) to see the JSON payload returned.
 * 3. Inspect the field names (e.g. item.job_title vs item.title vs item.requisitionId).
 * 4. Update the `mapRawJobToStandard` function below.
 */

import { Job, ShiftType } from '../types/job';

/**
 * Normalizes shift type strings (e.g. "Full-time", "FT", "Seasonal", "Part-Time")
 * to standard WarehouseWatch shift categories.
 */
export function normalizeShiftType(rawShift?: string): ShiftType {
  if (!rawShift) return 'full-time';
  const lower = rawShift.toLowerCase();

  if (lower.includes('season') || lower.includes('temp')) {
    return 'seasonal';
  }
  if (lower.includes('part') || lower.includes('pt') || lower.includes('reduced')) {
    return 'part-time';
  }
  if (lower.includes('flex') || lower.includes('on-demand') || lower.includes('casual')) {
    return 'flexible';
  }
  return 'full-time';
}

/**
 * Extracts a numeric pay rate from strings like "$21.50/hr", "20.00", "Up to $22.50"
 */
export function extractPayNumber(rawPay?: string | number): number {
  if (typeof rawPay === 'number') {
    return rawPay;
  }
  if (!rawPay) return 0;

  // Extract first floating-point number found in text
  const match = rawPay.replace(/,/g, '').match(/(\d+(?:\.\d{1,2})?)/);
  if (match) {
    return parseFloat(match[1]);
  }
  return 0;
}

/**
 * Extracts warehouse code (e.g., "ONT8", "JFK8", "LCY2", "EWR4") from title or location
 */
export function extractWarehouseCode(title?: string, location?: string, rawCode?: string): string {
  if (rawCode) return rawCode.toUpperCase().trim();
  const text = `${title || ''} ${location || ''}`;
  // Amazon warehouse codes are typically 3-4 letters followed by 1-2 numbers (e.g. ONT8, BFI4, EWR9, BHX4)
  const match = text.match(/\b([A-Z]{3,4}\d{1,2})\b/);
  return match ? match[1] : '';
}

/**
 * CORE MAPPING FUNCTION:
 * Converts any raw job object into the standard WarehouseWatch Job format.
 * 
 * >>> EDIT THE FIELDS BELOW TO MATCH YOUR SOURCE JSON <<<
 */
export function mapRawJobToStandard(raw: any): Job {
  // 1. EXTRACT UNIQUE ID
  // Real Amazon APIs may use requisitionId, job_id, id, requisition_number, or jobId
  const id = String(
    raw.id ||
    raw.job_id ||
    raw.requisitionId ||
    raw.requisition_number ||
    raw.jobId ||
    raw.job_path ||
    `job-${Math.random().toString(36).substring(2, 9)}`
  );

  // 2. EXTRACT TITLE
  // Real Amazon APIs use title, job_title, normalizedTitle, or posting_title
  const title = String(
    raw.title ||
    raw.job_title ||
    raw.normalizedTitle ||
    raw.posting_title ||
    'Amazon Warehouse Associate'
  );

  // 3. EXTRACT LOCATION
  // Can be a string or nested object like { city: "Ontario", state: "CA" } or raw.location.city
  let locationStr = 'Location Unspecified';
  if (typeof raw.location === 'string' && raw.location.trim()) {
    locationStr = raw.location;
  } else if (raw.location && typeof raw.location === 'object') {
    const parts = [raw.location.city, raw.location.state || raw.location.country]
      .filter(Boolean);
    locationStr = parts.join(', ') || 'Warehouse Fulfillment Center';
  } else if (raw.city || raw.city_state) {
    locationStr = [raw.city, raw.state || raw.postal_code].filter(Boolean).join(', ');
  }

  // 4. EXTRACT POSTAL / ZIP CODE
  const postalCode = raw.postalCode || raw.postal_code || raw.zip || raw.zipCode || '';

  // 5. EXTRACT SHIFT TYPE
  const rawShift = raw.shiftType || raw.schedule_type || raw.job_schedule_type || raw.employment_type || raw.shift || '';
  const shiftType = normalizeShiftType(rawShift);

  // 6. EXTRACT PAY RATE
  let payStr = '';
  let payNum = 0;
  if (raw.payRate || raw.pay || raw.wage || raw.hourly_rate || raw.salary) {
    const p = raw.payRate || raw.pay || raw.wage || raw.hourly_rate || raw.salary;
    payNum = extractPayNumber(p);
    payStr = typeof p === 'string' && p.includes('$') ? p : `$${payNum.toFixed(2)}/hr`;
  } else if (raw.minPay || raw.base_pay) {
    payNum = extractPayNumber(raw.minPay || raw.base_pay);
    payStr = `$${payNum.toFixed(2)}/hr`;
  }

  // 7. EXTRACT URL
  let url = raw.url || raw.job_url || raw.applyUrl || raw.application_url || '';
  if (!url && raw.job_path) {
    url = `https://www.amazon.jobs${raw.job_path.startsWith('/') ? '' : '/'}${raw.job_path}`;
  }
  if (!url) {
    url = `https://hiring.amazon.com/app#/jobDetail?jobId=${id}`;
  }

  // 8. EXTRACT DATES
  const dateFound = raw.dateFound || raw.posted_date || raw.postedDate || raw.created_at || new Date().toISOString();
  const lastSeen = raw.lastSeen || new Date().toISOString();
  const isFilled = Boolean(raw.isFilled || raw.status === 'filled' || raw.status === 'closed');

  // 9. EXTRA DETAILS
  const warehouseCode = raw.warehouseCode || extractWarehouseCode(title, locationStr, raw.facility);
  const scheduleSummary = raw.scheduleSummary || raw.shift_description || raw.schedule || '';
  const descriptionSnippet = raw.descriptionSnippet || raw.description || raw.short_description || '';

  // Return standard job
  return {
    id,
    title,
    location: locationStr,
    postalCode: postalCode ? String(postalCode) : undefined,
    shiftType,
    pay: payStr || 'Competitive / See listing',
    payPerHour: payNum,
    url,
    dateFound,
    lastSeen,
    isFilled,
    warehouseCode: warehouseCode || undefined,
    scheduleSummary: scheduleSummary || undefined,
    descriptionSnippet: descriptionSnippet ? String(descriptionSnippet).slice(0, 160) : undefined,
    tags: Array.isArray(raw.tags) ? raw.tags : []
  };
}

/**
 * Maps an array of items from arbitrary API responses (e.g. res.jobs, res.data, res.hits)
 */
export function mapJobsResponse(responseData: any): Job[] {
  if (!responseData) return [];
  
  let list: any[] = [];
  if (Array.isArray(responseData)) {
    list = responseData;
  } else if (Array.isArray(responseData.jobs)) {
    list = responseData.jobs;
  } else if (Array.isArray(responseData.data)) {
    list = responseData.data;
  } else if (Array.isArray(responseData.results)) {
    list = responseData.results;
  } else if (Array.isArray(responseData.hits)) {
    list = responseData.hits;
  }

  return list.map(item => mapRawJobToStandard(item));
}
