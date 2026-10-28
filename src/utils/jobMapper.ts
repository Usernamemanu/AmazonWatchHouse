/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ============================================================================
 * WAREHOUSE WATCH UK - URL AUTO-FILL, QUICK ADD & BULK IMPORT PARSER
 * ============================================================================
 */

import {
  BulkManualImportInput,
  Job,
  ManualImportInput,
  SearchPlaceholderContext,
  ShiftType,
  UrlAutoFillAnalysis,
} from '../types/job';
import {
  UK_APPLY_BASE_URL,
  OFFICIAL_UK_ALERTS_URL,
  UK_WAREHOUSE_SITES,
  UK_LOCATIONS_GAZETTEER,
  formatUkPay,
  findWarehouseSiteByCode,
} from '../config/ukData';

export { OFFICIAL_UK_ALERTS_URL };

export const DEFAULT_SEARCH_CONTEXT: SearchPlaceholderContext = {
  lat: 51.4614, // Tilbury LCY2 default coordinates
  lng: 0.3648,
  radiusMiles: 15,
  keyword: '',
  locationQuery: 'Tilbury',
};

/**
 * Normalizes UK shift type strings ("Full-time", "Part-Time", "Seasonal Peak", "FlexTime")
 */
export function normalizeShiftType(rawShift?: string): ShiftType {
  if (!rawShift) return 'full-time';
  const lower = String(rawShift).toLowerCase();

  if (
    lower.includes('season') ||
    lower.includes('temp') ||
    lower.includes('peak') ||
    lower.includes('fixed term')
  ) {
    return 'seasonal';
  }
  if (
    lower.includes('flex') ||
    lower.includes('on-demand') ||
    lower.includes('casual')
  ) {
    return 'flexible';
  }
  if (
    lower.includes('part') ||
    lower.includes('pt') ||
    lower.includes('reduced') ||
    lower.includes('weekend')
  ) {
    return 'part-time';
  }
  return 'full-time';
}

/**
 * Extracts a numeric hourly pay rate in GBP from strings like "£14.80/hr", "15.10"
 */
export function extractPayNumber(rawPay?: string | number): number {
  if (typeof rawPay === 'number') {
    return rawPay;
  }
  if (!rawPay) return 0;

  const match = String(rawPay)
    .replace(/,/g, '')
    .match(/(\d+(?:\.\d{1,2})?)/);
  if (match) {
    return parseFloat(match[1]);
  }
  return 0;
}

/**
 * Extracts UK Amazon warehouse site code (e.g., "LCY2", "DSA6", "EUKA", "SOU1", "BHX4", "MAN4", "EDI4")
 */
export function extractWarehouseCode(
  title?: string,
  location?: string,
  rawCode?: string
): string {
  if (rawCode && typeof rawCode === 'string') return rawCode.toUpperCase().trim();
  const text = `${title || ''} ${location || ''}`.toUpperCase();
  const match = text.match(/\b(EUK[A-Z]|[A-Z]{3,4}\d{1,2})\b/);
  return match ? match[1] : '';
}

/**
 * Resolves UK coordinates (lat, lng) from site code or town/postcode name
 */
export function resolveUkCoordinates(
  siteCode: string,
  locationStr: string,
  customLat?: number,
  customLng?: number
): { lat: number; lng: number } {
  if (
    typeof customLat === 'number' &&
    typeof customLng === 'number' &&
    Number.isFinite(customLat) &&
    Number.isFinite(customLng) &&
    customLat !== 0
  ) {
    return { lat: customLat, lng: customLng };
  }

  const matchedSite = findWarehouseSiteByCode(siteCode);
  if (matchedSite) {
    return { lat: matchedSite.lat, lng: matchedSite.lng };
  }

  const lowerLoc = locationStr.toLowerCase();
  for (const s of UK_WAREHOUSE_SITES) {
    if (
      lowerLoc.includes(s.town.toLowerCase()) ||
      lowerLoc.includes(s.site.toLowerCase()) ||
      lowerLoc.includes(s.postalCode.toLowerCase())
    ) {
      return { lat: s.lat, lng: s.lng };
    }
  }
  for (const g of UK_LOCATIONS_GAZETTEER) {
    if (
      lowerLoc.includes(g.town.toLowerCase()) ||
      lowerLoc.includes(g.postcodeOrArea.toLowerCase())
    ) {
      return { lat: g.lat, lng: g.lng };
    }
  }

  return { lat: 51.4614, lng: 0.3648 };
}

/**
 * Analyzes a pasted Amazon UK jobs URL and auto-fills jobId, site, location, title, shift type, and pay.
 */
export function analyzePastedJobUrl(rawInput: string): UrlAutoFillAnalysis {
  const trimmed = (rawInput || '').trim();
  const urlMatch = trimmed.match(/https?:\/\/[^\s"']+/i);
  const cleanUrl = urlMatch
    ? urlMatch[0]
    : trimmed.startsWith('www.')
    ? `https://${trimmed}`
    : '';

  const autoFilledFields: string[] = [];
  let jobId: string | undefined;
  let site: string | undefined;
  let location: string | undefined;
  let postalCode: string | undefined;
  let lat: number | undefined;
  let lng: number | undefined;
  let title: string | undefined;
  let type: ShiftType | undefined;
  let pay: string | undefined;

  const decodedText = (() => {
    try {
      return decodeURIComponent(trimmed);
    } catch {
      return trimmed;
    }
  })();

  // 1. Extract Job ID
  const jobIdParamMatch =
    decodedText.match(/[?&]jobId=([A-Za-z0-9_-]+)/i) ||
    decodedText.match(/[?&]reqId=([A-Za-z0-9_-]+)/i) ||
    decodedText.match(/\/jobs\/([A-Za-z0-9_-]+)/i) ||
    decodedText.match(/\b(JOB-UK-[A-Za-z0-9_-]+|A[0-9]{7,12})\b/i);

  if (jobIdParamMatch) {
    jobId = jobIdParamMatch[1];
    autoFilledFields.push(`Job ID (${jobId})`);
  }

  // 2. Extract UK Warehouse Site Code
  const siteCandidate = extractWarehouseCode(decodedText, '');
  const matchedSite = findWarehouseSiteByCode(siteCandidate);
  if (matchedSite) {
    site = matchedSite.site;
    location = `${matchedSite.town}, ${matchedSite.county}`;
    postalCode = matchedSite.postalCode;
    lat = matchedSite.lat;
    lng = matchedSite.lng;
    pay = `£${matchedSite.basePay.toFixed(2)}`;
    autoFilledFields.push(`Site (${matchedSite.site})`);
    autoFilledFields.push(`Location (${location})`);
  } else if (siteCandidate) {
    site = siteCandidate;
    autoFilledFields.push(`Site (${siteCandidate})`);
  }

  // 3. Extract UK town or postcode if not matched by site code
  if (!location) {
    const locParamMatch = decodedText.match(
      /[?&](?:location|city|town)=([^&#\s]+)/i
    );
    if (locParamMatch) {
      const candidateTown = locParamMatch[1].replace(/\+/g, ' ');
      const gMatch = UK_LOCATIONS_GAZETTEER.find(
        (g) =>
          g.town.toLowerCase() === candidateTown.toLowerCase() ||
          g.postcodeOrArea.toLowerCase() === candidateTown.toLowerCase()
      );
      if (gMatch) {
        location = `${gMatch.town}${gMatch.county ? `, ${gMatch.county}` : ''}`;
        postalCode = gMatch.postcodeOrArea;
        lat = gMatch.lat;
        lng = gMatch.lng;
        autoFilledFields.push(`Location (${location})`);
      } else {
        location = candidateTown;
        autoFilledFields.push(`Location (${location})`);
      }
    } else {
      const lower = decodedText.toLowerCase();
      for (const s of UK_WAREHOUSE_SITES) {
        if (lower.includes(s.town.toLowerCase())) {
          site = site || s.site;
          location = `${s.town}, ${s.county}`;
          postalCode = s.postalCode;
          lat = s.lat;
          lng = s.lng;
          pay = pay || `£${s.basePay.toFixed(2)}`;
          autoFilledFields.push(`Location (${location})`);
          break;
        }
      }
      if (!location) {
        for (const g of UK_LOCATIONS_GAZETTEER) {
          if (lower.includes(g.town.toLowerCase())) {
            location = `${g.town}${g.county ? `, ${g.county}` : ''}`;
            postalCode = g.postcodeOrArea;
            lat = g.lat;
            lng = g.lng;
            autoFilledFields.push(`Location (${location})`);
            break;
          }
        }
      }
    }
  }

  // 4. Extract explicit pay rate
  const payParamMatch =
    decodedText.match(/£\s*(\d+(?:\.\d{1,2})?)/) ||
    decodedText.match(/[?&]pay=(\d+(?:\.\d{1,2})?)/i);
  if (payParamMatch) {
    const payVal = parseFloat(payParamMatch[1]);
    if (payVal >= 9 && payVal <= 40) {
      pay = `£${payVal.toFixed(2)}`;
      if (!autoFilledFields.some((f) => f.startsWith('Pay'))) {
        autoFilledFields.push(`Pay (${pay}/hr)`);
      }
    }
  }

  // 5. Extract Shift Type
  const lowerText = decodedText.toLowerCase();
  if (
    lowerText.includes('part-time') ||
    lowerText.includes('part_time') ||
    lowerText.includes('weekend')
  ) {
    type = 'part-time';
    autoFilledFields.push('Shift (Part-Time)');
  } else if (
    lowerText.includes('seasonal') ||
    lowerText.includes('peak') ||
    lowerText.includes('fixed-term')
  ) {
    type = 'seasonal';
    autoFilledFields.push('Shift (Seasonal)');
  } else if (lowerText.includes('flex')) {
    type = 'flexible';
    autoFilledFields.push('Shift (Flexible)');
  } else if (
    lowerText.includes('full-time') ||
    lowerText.includes('full_time') ||
    lowerText.includes('night')
  ) {
    type = 'full-time';
    autoFilledFields.push('Shift (Full-Time)');
  }

  // 6. Extract Title
  const titleParamMatch = decodedText.match(/[?&]title=([^&#]+)/i);
  if (titleParamMatch) {
    title = titleParamMatch[1].replace(/\+/g, ' ').trim();
    autoFilledFields.push('Job Title');
  } else {
    const slugMatch = cleanUrl.match(/\/jobs\/\d+\/([a-z0-9-]+)/i);
    if (slugMatch) {
      title = slugMatch[1]
        .split('-')
        .filter(Boolean)
        .map((w) =>
          w.length <= 4 && /\d/.test(w)
            ? w.toUpperCase()
            : w.charAt(0).toUpperCase() + w.slice(1)
        )
        .join(' ');
      autoFilledFields.push('Job Title');
    } else if (matchedSite) {
      title = `Fulfilment Warehouse Operative - ${matchedSite.site}`;
      autoFilledFields.push('Job Title');
    }
  }

  const missingRequiredFields: ('url' | 'location')[] = [];
  if (!cleanUrl) missingRequiredFields.push('url');
  if (!location) missingRequiredFields.push('location');

  return {
    cleanUrl,
    jobId,
    title,
    site,
    location,
    postalCode,
    lat,
    lng,
    type,
    pay,
    autoFilledFields,
    missingRequiredFields,
  };
}

/**
 * Parses a Manual Import input (from Quick Add or Paste-to-Add) into a standard UK Job object
 */
export function parseManualJobInput(input: ManualImportInput): Job {
  const nowIso = new Date().toISOString();
  const rawText = (input.rawTextOrUrl || input.url || '').trim();
  const urlAnalysis = analyzePastedJobUrl(rawText);

  const id =
    urlAnalysis.jobId ||
    `MANUAL-UK-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 5)
      .toUpperCase()}`;

  const detectedSite = extractWarehouseCode(
    input.title || urlAnalysis.title || rawText,
    input.location || urlAnalysis.location || rawText,
    input.site || urlAnalysis.site
  );
  const matchedSite = findWarehouseSiteByCode(detectedSite);

  const location =
    input.location?.trim() ||
    urlAnalysis.location ||
    (matchedSite
      ? `${matchedSite.town}, ${matchedSite.county}`
      : 'Tilbury, Essex');

  const postalCode =
    input.postalCode?.trim() ||
    urlAnalysis.postalCode ||
    matchedSite?.postalCode ||
    undefined;

  const payNum =
    extractPayNumber(input.pay) ||
    extractPayNumber(urlAnalysis.pay) ||
    matchedSite?.basePay ||
    14.2;

  const pay = formatUkPay(payNum);

  const title =
    input.title?.trim() ||
    urlAnalysis.title ||
    (matchedSite
      ? `Fulfilment Warehouse Operative - ${matchedSite.site}`
      : `Amazon UK Warehouse Operative (${location.split(',')[0]})`);

  const type: ShiftType =
    input.type || urlAnalysis.type || normalizeShiftType(rawText);

  const finalUrl =
    (input.url && input.url.trim().startsWith('http')
      ? input.url.trim()
      : urlAnalysis.cleanUrl) || `${UK_APPLY_BASE_URL}${id}`;

  const { lat, lng } = resolveUkCoordinates(
    detectedSite || matchedSite?.site || '',
    location,
    input.lat ?? urlAnalysis.lat,
    input.lng ?? urlAnalysis.lng
  );

  return {
    id,
    title,
    site: detectedSite || matchedSite?.site || 'UKFC',
    location,
    postalCode,
    lat,
    lng,
    type,
    shiftType: type,
    pay,
    payAmount: payNum,
    payPerHour: payNum,
    url: finalUrl,
    dateFound: nowIso,
    isNew: true,
    isManualImport: true,
  };
}

/**
 * Parses multiple pasted job links (one per line) into standard UK Job objects
 */
export function parseBulkManualJobs(input: BulkManualImportInput): Job[] {
  const lines = (input.linksText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  return lines.map((line, index) => {
    const lineAnalysis = analyzePastedJobUrl(line);
    const parsed = parseManualJobInput({
      rawTextOrUrl: line,
      url: lineAnalysis.cleanUrl || line,
      location: lineAnalysis.location || input.defaultLocation || 'Tilbury, Essex',
      site: lineAnalysis.site || input.defaultSite,
      postalCode: lineAnalysis.postalCode || input.defaultPostalCode,
      lat: lineAnalysis.lat ?? input.defaultLat,
      lng: lineAnalysis.lng ?? input.defaultLng,
      type: lineAnalysis.type || input.defaultType || 'full-time',
      pay: lineAnalysis.pay || input.defaultPay,
    });

    if (!lineAnalysis.jobId) {
      return {
        ...parsed,
        id: `${parsed.id}-${index + 1}`,
      };
    }
    return parsed;
  });
}
