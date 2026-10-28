/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ============================================================================
 * WAREHOUSE WATCH UK - BUILT-IN UK SITES, GAZETTEER & SAMPLE JOBS
 * ============================================================================
 */

import { Job, SavedSearch, ShiftType, UkLocationSuggestion } from '../types/job';

export interface UkWarehouseSite {
  site: string;
  name: string;
  town: string;
  county: string;
  postalCode: string;
  lat: number;
  lng: number;
  basePay: number;
}

export const UK_APPLY_BASE_URL = 'https://www.jobsatamazon.co.uk/app#/jobDetail?jobId=';
export const OFFICIAL_UK_ALERTS_URL = 'https://www.jobsatamazon.co.uk/app#/jobSearch';

export const UK_WAREHOUSE_SITES: UkWarehouseSite[] = [
  {
    site: 'LCY2',
    name: 'Amazon Tilbury Fulfilment Centre (LCY2)',
    town: 'Tilbury',
    county: 'Essex',
    postalCode: 'RM18 7AN',
    lat: 51.4614,
    lng: 0.3648,
    basePay: 14.8,
  },
  {
    site: 'LCY3',
    name: 'Amazon Dartford Delivery & Sortation Hub (LCY3)',
    town: 'Dartford',
    county: 'Kent',
    postalCode: 'DA1 5PR',
    lat: 51.4578,
    lng: 0.2385,
    basePay: 15.1,
  },
  {
    site: 'SOU1',
    name: 'Amazon Southampton Logistics Hub (SOU1)',
    town: 'Southampton',
    county: 'Hampshire',
    postalCode: 'SO16 0YS',
    lat: 50.9328,
    lng: -1.4682,
    basePay: 14.4,
  },
  {
    site: 'DSA6',
    name: 'Amazon Doncaster iPort Fulfilment Centre (DSA6)',
    town: 'Doncaster',
    county: 'South Yorkshire',
    postalCode: 'DN4 5JS',
    lat: 53.4851,
    lng: -1.0964,
    basePay: 13.65,
  },
  {
    site: 'EUKA',
    name: 'Amazon Peterborough Kingston Park FC (EUKA)',
    town: 'Peterborough',
    county: 'Cambridgeshire',
    postalCode: 'PE2 9EN',
    lat: 52.5487,
    lng: -0.2641,
    basePay: 13.9,
  },
  {
    site: 'BHX4',
    name: 'Amazon Coventry Inbound Cross-Dock (BHX4)',
    town: 'Coventry',
    county: 'West Midlands',
    postalCode: 'CV5 9DQ',
    lat: 52.4265,
    lng: -1.5642,
    basePay: 13.85,
  },
  {
    site: 'BRS1',
    name: 'Amazon Bristol Severnside Robotics FC (BRS1)',
    town: 'Bristol',
    county: 'South Gloucestershire',
    postalCode: 'BS35 4DJ',
    lat: 51.5471,
    lng: -2.6512,
    basePay: 14.25,
  },
  {
    site: 'MAN4',
    name: 'Amazon Chesterfield / Barlborough FC (MAN4)',
    town: 'Chesterfield',
    county: 'Derbyshire',
    postalCode: 'S43 4PZ',
    lat: 53.2842,
    lng: -1.2814,
    basePay: 13.75,
  },
  {
    site: 'LTN4',
    name: 'Amazon Dunstable Fulfilment Centre (LTN4)',
    town: 'Dunstable',
    county: 'Bedfordshire',
    postalCode: 'LU5 4FE',
    lat: 51.8962,
    lng: -0.5061,
    basePay: 14.5,
  },
  {
    site: 'EDI4',
    name: 'Amazon Dunfermline Fulfilment Centre (EDI4)',
    town: 'Dunfermline',
    county: 'Fife',
    postalCode: 'KY11 8ST',
    lat: 56.0681,
    lng: -3.3792,
    basePay: 13.7,
  },
];

/**
 * Built-in UK Towns, Cities & Postcode Districts for instant autocomplete & offline geocoding fallback
 */
export const UK_LOCATIONS_GAZETTEER: UkLocationSuggestion[] = [
  { label: 'Tilbury, Essex (RM18 7AN)', postcodeOrArea: 'RM18', town: 'Tilbury', county: 'Essex', lat: 51.4614, lng: 0.3648 },
  { label: 'Dartford, Kent (DA1 5PR)', postcodeOrArea: 'DA1', town: 'Dartford', county: 'Kent', lat: 51.4578, lng: 0.2385 },
  { label: 'Southampton, Hampshire (SO14 / SO16)', postcodeOrArea: 'SO14', town: 'Southampton', county: 'Hampshire', lat: 50.9097, lng: -1.4044 },
  { label: 'Portsmouth, Hampshire (PO1)', postcodeOrArea: 'PO1', town: 'Portsmouth', county: 'Hampshire', lat: 50.8198, lng: -1.088 },
  { label: 'Bournemouth, Dorset (BH1)', postcodeOrArea: 'BH1', town: 'Bournemouth', county: 'Dorset', lat: 50.7208, lng: -1.9047 },
  { label: 'Doncaster, South Yorkshire (DN4 5JS)', postcodeOrArea: 'DN4', town: 'Doncaster', county: 'South Yorkshire', lat: 53.4851, lng: -1.0964 },
  { label: 'Peterborough, Cambridgeshire (PE2 9EN)', postcodeOrArea: 'PE2', town: 'Peterborough', county: 'Cambridgeshire', lat: 52.5487, lng: -0.2641 },
  { label: 'Coventry, West Midlands (CV5 9DQ)', postcodeOrArea: 'CV5', town: 'Coventry', county: 'West Midlands', lat: 52.4265, lng: -1.5642 },
  { label: 'Bristol / Severnside (BS35 4DJ)', postcodeOrArea: 'BS35', town: 'Bristol', county: 'South Gloucestershire', lat: 51.5471, lng: -2.6512 },
  { label: 'Chesterfield / Barlborough (S43 4PZ)', postcodeOrArea: 'S43', town: 'Chesterfield', county: 'Derbyshire', lat: 53.2842, lng: -1.2814 },
  { label: 'Dunstable / Luton, Bedfordshire (LU5 4FE)', postcodeOrArea: 'LU5', town: 'Dunstable', county: 'Bedfordshire', lat: 51.8962, lng: -0.5061 },
  { label: 'Dunfermline / Edinburgh, Fife (KY11 8ST)', postcodeOrArea: 'KY11', town: 'Dunfermline', county: 'Fife', lat: 56.0681, lng: -3.3792 },
  { label: 'London (East / Docklands E16)', postcodeOrArea: 'E16', town: 'London', county: 'Greater London', lat: 51.5074, lng: 0.025 },
  { label: 'Birmingham, West Midlands (B1)', postcodeOrArea: 'B1', town: 'Birmingham', county: 'West Midlands', lat: 52.4862, lng: -1.8904 },
  { label: 'Manchester, Greater Manchester (M1)', postcodeOrArea: 'M1', town: 'Manchester', county: 'Greater Manchester', lat: 53.4808, lng: -2.2426 },
  { label: 'Leeds, West Yorkshire (LS1)', postcodeOrArea: 'LS1', town: 'Leeds', county: 'West Yorkshire', lat: 53.8008, lng: -1.5491 },
  { label: 'Sheffield, South Yorkshire (S1)', postcodeOrArea: 'S1', town: 'Sheffield', county: 'South Yorkshire', lat: 53.3811, lng: -1.4701 },
  { label: 'Winchester, Hampshire (SO23)', postcodeOrArea: 'SO23', town: 'Winchester', county: 'Hampshire', lat: 51.0632, lng: -1.308 },
  { label: 'Grays / Thurrock, Essex (RM17)', postcodeOrArea: 'RM17', town: 'Grays', county: 'Essex', lat: 51.4746, lng: 0.3228 },
];

export function formatUkPay(amount: number): string {
  if (!amount || amount <= 0) return '£14.00/hr';
  return `£${amount.toFixed(2)}/hr`;
}

export function findWarehouseSiteByCode(code?: string): UkWarehouseSite | undefined {
  if (!code) return undefined;
  const upper = code.toUpperCase().trim();
  return UK_WAREHOUSE_SITES.find((s) => s.site === upper);
}

const now = Date.now();
const minsAgo = (m: number) => new Date(now - 1000 * 60 * m).toISOString();
const hoursAgo = (h: number) => new Date(now - 1000 * 60 * 60 * h).toISOString();

const SAMPLE_ROLE_TEMPLATES: Array<{
  title: string;
  siteIdx: number;
  type: ShiftType;
  payDelta: number;
  minsOld: number;
  isNew?: boolean;
}> = [
  { title: 'Fulfilment Centre Warehouse Operative', siteIdx: 0, type: 'full-time', payDelta: 0, minsOld: 8, isNew: true },
  { title: 'Delivery Station Parcel Sort Operative', siteIdx: 1, type: 'part-time', payDelta: 0, minsOld: 19, isNew: true },
  { title: 'Night Shift Robotics Associate', siteIdx: 0, type: 'full-time', payDelta: 0.7, minsOld: 34, isNew: true },
  { title: 'South Coast Delivery Hub Operative', siteIdx: 2, type: 'full-time', payDelta: 0, minsOld: 52 },
  { title: 'Sortation & Inbound Associate', siteIdx: 3, type: 'full-time', payDelta: 0, minsOld: 75 },
  { title: 'Seasonal Peak Fulfilment Operative', siteIdx: 4, type: 'seasonal', payDelta: 0, minsOld: 110 },
  { title: 'Flexible Shifts Robotics Operative', siteIdx: 6, type: 'flexible', payDelta: 0, minsOld: 145 },
  { title: 'Inbound Cross-Dock Warehouse Operative', siteIdx: 5, type: 'full-time', payDelta: 0, minsOld: 190 },
  { title: 'Weekend Parcel Sortation Associate', siteIdx: 7, type: 'part-time', payDelta: 0.35, minsOld: 230 },
  { title: 'Night Wave Dispatch Operative', siteIdx: 8, type: 'full-time', payDelta: 0.5, minsOld: 270 },
  { title: 'Scottish Fulfilment Centre Associate', siteIdx: 9, type: 'full-time', payDelta: 0, minsOld: 310 },
  { title: 'Early Morning Dock & Load Operative', siteIdx: 0, type: 'part-time', payDelta: 0.2, minsOld: 360 },
  { title: 'Prime Same-Day Sortation Operative', siteIdx: 1, type: 'flexible', payDelta: 0.25, minsOld: 410 },
  { title: 'Hampshire Night Sort Operative', siteIdx: 2, type: 'seasonal', payDelta: 0.6, minsOld: 470 },
  { title: 'iPort Outbound Pack Associate', siteIdx: 3, type: 'part-time', payDelta: 0.15, minsOld: 530 },
  { title: 'Kingston Park Stow & Pick Operative', siteIdx: 4, type: 'full-time', payDelta: 0.3, minsOld: 590 },
  { title: 'West Midlands Freight Receiver', siteIdx: 5, type: 'seasonal', payDelta: 0.4, minsOld: 650 },
  { title: 'Severnside Night Robotics Associate', siteIdx: 6, type: 'full-time', payDelta: 0.65, minsOld: 720 },
  { title: 'Barlborough Weekend Shift Operative', siteIdx: 7, type: 'flexible', payDelta: 0.2, minsOld: 790 },
  { title: 'Bedfordshire Outbound Sort Operative', siteIdx: 8, type: 'part-time', payDelta: 0.1, minsOld: 860 },
  { title: 'Fife Night Fulfilment Operative', siteIdx: 9, type: 'full-time', payDelta: 0.55, minsOld: 940 },
  { title: 'Thames Gateway Peak Parcel Operative', siteIdx: 0, type: 'seasonal', payDelta: 0.4, minsOld: 1020 },
  { title: 'Kent Morning Van Stage Associate', siteIdx: 1, type: 'part-time', payDelta: 0.1, minsOld: 1110 },
  { title: 'Solent Express Sortation Operative', siteIdx: 2, type: 'flexible', payDelta: 0.2, minsOld: 1200 },
  { title: 'South Yorkshire Bulk Stow Associate', siteIdx: 3, type: 'full-time', payDelta: 0.35, minsOld: 1320 },
  { title: 'Cambridgeshire Late Shift Operative', siteIdx: 4, type: 'part-time', payDelta: 0.25, minsOld: 1440 },
];

export const INITIAL_UK_JOBS: Job[] = SAMPLE_ROLE_TEMPLATES.map((tpl, idx) => {
  const siteInfo = UK_WAREHOUSE_SITES[tpl.siteIdx % UK_WAREHOUSE_SITES.length];
  const payNum = Number((siteInfo.basePay + tpl.payDelta).toFixed(2));
  const id = `UK-${siteInfo.site}-${101 + idx}`;

  return {
    id,
    title: `${tpl.title} - ${siteInfo.site}`,
    site: siteInfo.site,
    location: `${siteInfo.town}, ${siteInfo.county}`,
    postalCode: siteInfo.postalCode,
    lat: siteInfo.lat,
    lng: siteInfo.lng,
    type: tpl.type,
    shiftType: tpl.type,
    pay: formatUkPay(payNum),
    payAmount: payNum,
    payPerHour: payNum,
    url: `${UK_APPLY_BASE_URL}${id}`,
    dateFound: minsAgo(tpl.minsOld),
    isNew: Boolean(tpl.isNew),
  };
});

export const DEFAULT_UK_SAVED_SEARCHES: SavedSearch[] = [
  {
    id: 'uk-search-tilbury',
    name: 'Tilbury & Essex (£14.50+)',
    filters: {
      keyword: '',
      locationQuery: 'Tilbury',
      userLat: 51.4614,
      userLng: 0.3648,
      userLocationLabel: 'Tilbury, Essex (RM18)',
      radiusMiles: 15,
      shiftType: 'all',
      minPay: 14.5,
      onlyNew: false,
    },
    alertEnabled: true,
    channels: ['in_app', 'browser_push', 'telegram'],
    quietHours: { enabled: true, startTime: '22:00', endTime: '07:00' },
    createdAt: hoursAgo(24),
  },
  {
    id: 'uk-search-south-coast',
    name: 'Southampton & South Coast (SOU1)',
    filters: {
      keyword: '',
      locationQuery: 'Southampton',
      userLat: 50.9097,
      userLng: -1.4044,
      userLocationLabel: 'Southampton, Hampshire',
      radiusMiles: 25,
      shiftType: 'full-time',
      minPay: 14.0,
      onlyNew: false,
    },
    alertEnabled: true,
    channels: ['in_app', 'browser_push'],
    quietHours: { enabled: true, startTime: '22:00', endTime: '07:00' },
    createdAt: hoursAgo(18),
  },
  {
    id: 'uk-search-doncaster',
    name: 'Doncaster & Yorkshire (DSA6)',
    filters: {
      keyword: 'DSA6',
      locationQuery: 'Doncaster',
      userLat: 53.4851,
      userLng: -1.0964,
      userLocationLabel: 'Doncaster, South Yorkshire',
      radiusMiles: 15,
      shiftType: 'all',
      minPay: 13.5,
      onlyNew: false,
    },
    alertEnabled: true,
    channels: ['in_app', 'telegram'],
    quietHours: { enabled: false, startTime: '22:00', endTime: '07:00' },
    createdAt: hoursAgo(12),
  },
];

let ukSimCounter = 400;

export function generateSimulatedUkJob(): Job {
  ukSimCounter++;
  const siteInfo = UK_WAREHOUSE_SITES[ukSimCounter % UK_WAREHOUSE_SITES.length];

  const roles: Array<{ title: string; type: ShiftType }> = [
    { title: 'Robotics Fulfilment Operative', type: 'full-time' },
    { title: 'Inbound Receiving & Sort Operative', type: 'full-time' },
    { title: 'Seasonal Peak Parcel Operative', type: 'seasonal' },
    { title: 'Prime Same-Day Dispatch Associate', type: 'part-time' },
  ];
  const role = roles[ukSimCounter % roles.length];
  const payAmount = Number((siteInfo.basePay + (ukSimCounter % 4) * 0.25).toFixed(2));
  const id = `UK-${siteInfo.site}-${ukSimCounter}`;

  return {
    id,
    title: `${role.title} - ${siteInfo.site}`,
    site: siteInfo.site,
    location: `${siteInfo.town}, ${siteInfo.county}`,
    postalCode: siteInfo.postalCode,
    lat: siteInfo.lat,
    lng: siteInfo.lng,
    type: role.type,
    shiftType: role.type,
    pay: formatUkPay(payAmount),
    payAmount,
    payPerHour: payAmount,
    url: `${UK_APPLY_BASE_URL}${id}`,
    dateFound: new Date().toISOString(),
    isNew: true,
  };
}
