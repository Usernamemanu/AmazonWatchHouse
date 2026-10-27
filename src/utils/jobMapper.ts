/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ============================================================================
 * WAREHOUSE WATCH - JOB MAPPING LAYER
 * ============================================================================
 *
 * Converts raw JSON returned from your external jobs endpoint into the
 * standardized Job model used throughout WarehouseWatch, localized for the
 * selected country (United Kingdom, United States, India, etc.).
 */

import { CountryCode, Job, ShiftType } from '../types/job';
import { getCountryConfig, formatPayForCountry } from '../config/countries';

/**
 * Normalizes shift type strings (e.g. "Full-time", "FT", "Seasonal", "Part-Time")
 * to standard WarehouseWatch shift categories.
 */
export function normalizeShiftType(rawShift?: string): ShiftType {
  if (!rawShift) return 'full-time';
  const lower = rawShift.toLowerCase();

  if (lower.includes('season') || lower.includes('temp') || lower.includes('festive') || lower.includes('peak')) {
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
 * Extracts a numeric pay rate from strings like "$21.50/hr", "£14.80", "₹24,500", "20.00"
 */
export function extractPayNumber(rawPay?: string | number): number {
  if (typeof rawPay === 'number') {
    return rawPay;
  }
  if (!rawPay) return 0;

  const match = String(rawPay).replace(/,/g, '').match(/(\d+(?:\.\d{1,2})?)/);
  if (match) {
    return parseFloat(match[1]);
  }
  return 0;
}

/**
 * Extracts warehouse code (e.g., "ONT8", "LCY2", "DSA6", "EUKA", "BLR5") from title or location
 */
export function extractWarehouseCode(
  title?: string,
  location?: string,
  rawCode?: string,
  countryCode?: CountryCode
): string {
  if (rawCode) return rawCode.toUpperCase().trim();
  const text = `${title || ''} ${location || ''}`;

  if (countryCode) {
    const cfg = getCountryConfig(countryCode);
    const countryRegex = new RegExp(cfg.facilityCodePattern);
    const m = text.match(countryRegex);
    if (m) return m[1];
  }

  // Fallback universal Amazon warehouse code pattern (3-4 uppercase letters + 1-2 digits or EUK+)
  const match = text.match(/\b(EUK[A-Z]|[A-Z]{3,4}\d{1,2})\b/);
  return match ? match[1] : '';
}

/**
 * CORE MAPPING FUNCTION:
 * Converts any raw job object into the standard WarehouseWatch Job format.
 *
 * >>> EDIT THE FIELDS BELOW TO MATCH YOUR SOURCE JSON <<<
 */
export function mapRawJobToStandard(raw: any, countryCode: CountryCode = 'US'): Job {
  const cfg = getCountryConfig(countryCode);

  // 1. EXTRACT UNIQUE ID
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
  const title = String(
    raw.title ||
    raw.job_title ||
    raw.normalizedTitle ||
    raw.posting_title ||
    'Amazon Warehouse Associate'
  );

  // 3. EXTRACT LOCATION
  let locationStr = 'Location Unspecified';
  if (typeof raw.location === 'string' && raw.location.trim()) {
    locationStr = raw.location;
  } else if (raw.location && typeof raw.location === 'object') {
    const parts = [raw.location.city, raw.location.state || raw.location.country].filter(Boolean);
    locationStr = parts.join(', ') || 'Warehouse Fulfillment Center';
  } else if (raw.city || raw.city_state) {
    locationStr = [raw.city, raw.state || raw.postal_code].filter(Boolean).join(', ');
  }

  // 4. EXTRACT POSTAL / PIN / ZIP CODE
  const postalCode = raw.postalCode || raw.postal_code || raw.zip || raw.zipCode || raw.pinCode || '';

  // 5. EXTRACT SHIFT TYPE
  const rawShift = raw.shiftType || raw.schedule_type || raw.job_schedule_type || raw.employment_type || raw.shift || '';
  const shiftType = normalizeShiftType(rawShift);

  // 6. EXTRACT PAY RATE
  let payStr = '';
  let payNum = 0;
  if (raw.payRate || raw.pay || raw.wage || raw.hourly_rate || raw.salary) {
    const p = raw.payRate || raw.pay || raw.wage || raw.hourly_rate || raw.salary;
    payNum = extractPayNumber(p);
    if (typeof p === 'string' && (p.includes('$') || p.includes('£') || p.includes('₹'))) {
      payStr = p;
    } else {
      payStr = formatPayForCountry(payNum, countryCode);
    }
  } else if (raw.minPay || raw.base_pay || raw.payAmount) {
    payNum = extractPayNumber(raw.minPay || raw.base_pay || raw.payAmount);
    payStr = formatPayForCountry(payNum, countryCode);
  }

  // 7. EXTRACT URL
  let url = raw.url || raw.job_url || raw.applyUrl || raw.application_url || '';
  if (!url && raw.job_path) {
    url = `https://www.amazon.jobs${raw.job_path.startsWith('/') ? '' : '/'}${raw.job_path}`;
  }
  if (!url) {
    url = `${cfg.applyBaseUrl}${id}`;
  }

  // 8. EXTRACT DATES & DISTANCE
  const dateFound = raw.dateFound || raw.posted_date || raw.postedDate || raw.created_at || new Date().toISOString();
  const lastSeen = raw.lastSeen || new Date().toISOString();
  const isFilled = Boolean(raw.isFilled || raw.status === 'filled' || raw.status === 'closed');
  const distanceMiles = typeof raw.distanceMiles === 'number'
    ? raw.distanceMiles
    : typeof raw.distance === 'number'
    ? raw.distance
    : Number((Math.abs(hashCode(id) % 180) / 10 + 1.5).toFixed(1));

  // 9. EXTRA DETAILS
  const warehouseCode = raw.warehouseCode || extractWarehouseCode(title, locationStr, raw.facility, countryCode);
  const scheduleSummary = raw.scheduleSummary || raw.shift_description || raw.schedule || '';
  const descriptionSnippet = raw.descriptionSnippet || raw.description || raw.short_description || '';

  return {
    id,
    countryCode: raw.countryCode || countryCode,
    title,
    location: locationStr,
    postalCode: postalCode ? String(postalCode) : undefined,
    distanceMiles,
    shiftType,
    LocalShiftName: raw.LocalShiftName || (typeof rawShift === 'string' && rawShift ? rawShift : undefined),
    pay: payStr || 'Competitive / See listing',
    payAmount: payNum,
    payPerHour: payNum,
    payUnit: raw.payUnit || cfg.payUnit,
    currencySymbol: raw.currencySymbol || cfg.currencySymbol,
    url,
    dateFound,
    lastSeen,
    isFilled,
    isNew: raw.isNew,
    userStatus: raw.userStatus || 'none',
    warehouseCode: warehouseCode || undefined,
    scheduleSummary: scheduleSummary || undefined,
    descriptionSnippet: descriptionSnippet ? String(descriptionSnippet).slice(0, 160) : undefined,
    tags: Array.isArray(raw.tags) ? raw.tags : [],
  };
}

function hashCode(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return h;
}

/**
 * Maps an array of items from arbitrary API responses (e.g. res.jobs, res.data, res.hits)
 */
export function mapJobsResponse(responseData: any, countryCode: CountryCode = 'US'): Job[] {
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
  } else if (Array.isArray(responseData.search_hits)) {
    list = responseData.search_hits;
  }

  return list.map(item => mapRawJobToStandard(item, countryCode));
}
