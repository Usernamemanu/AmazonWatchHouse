/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ============================================================================
 * WAREHOUSE WATCH - UNIFIED COUNTRY CONFIGURATION
 * ============================================================================
 * Adding a new country requires adding a single object to COUNTRIES_CONFIG.
 */

import { CountryCode, Job, SavedSearch } from '../types/job';

export interface CountryConfig {
  code: CountryCode;
  name: string;
  flag: string;
  currency: string;
  currencySymbol: string;
  payUnit: 'hour' | 'month';
  paySliderMax: number;
  paySliderStep: number;
  highPayThreshold: number;
  distanceUnit: 'miles' | 'km';
  locationLabel: string;
  locationPlaceholder: string;
  locationExample: string;
  jobsSourceUrl: string;
  applyBaseUrl: string;
  facilityCodePattern: string;
  sampleJobs: Job[];
  defaultSavedSearches: SavedSearch[];
}

const now = Date.now();
const minsAgo = (m: number) => new Date(now - 1000 * 60 * m).toISOString();
const hoursAgo = (h: number) => new Date(now - 1000 * 60 * 60 * h).toISOString();

export const COUNTRIES_CONFIG: CountryConfig[] = [
  {
    code: 'GB',
    name: 'United Kingdom',
    flag: '🇬🇧',
    currency: 'GBP',
    currencySymbol: '£',
    payUnit: 'hour',
    paySliderMax: 22,
    paySliderStep: 0.5,
    highPayThreshold: 14.5,
    distanceUnit: 'miles',
    locationLabel: 'Town or Postcode',
    locationPlaceholder: 'e.g. Tilbury, Doncaster, RM18, DN4',
    locationExample: 'Tilbury, RM18 7AN',
    jobsSourceUrl: 'https://www.amazon.jobs/en-gb/search.json?category[]=fulfillment-operations&country=GBR',
    applyBaseUrl: 'https://www.jobsatamazon.co.uk/app#/jobDetail?jobId=',
    facilityCodePattern: '\\b(LCY\\d|DSA\\d|BHX\\d|MAN\\d|EUK[A-Z]|EDI\\d|BRS\\d|LTN\\d)\\b',
    sampleJobs: [
      {
        id: 'UK-LCY2-101',
        countryCode: 'GB',
        title: 'Fulfilment Centre Warehouse Operative - LCY2',
        location: 'Tilbury, Essex',
        postalCode: 'RM18 7AN',
        distanceMiles: 4.2,
        shiftType: 'full-time',
        LocalShiftName: 'Night Shift (4-On / 3-Off)',
        pay: '£14.80 / hr',
        payAmount: 14.80,
        payPerHour: 14.80,
        payUnit: 'hour',
        currencySymbol: '£',
        url: 'https://www.jobsatamazon.co.uk/app#/jobDetail?jobId=UK-LCY2-101',
        dateFound: minsAgo(18),
        lastSeen: minsAgo(2),
        isFilled: false,
        isNew: true,
        userStatus: 'none',
        warehouseCode: 'LCY2',
        scheduleSummary: 'Thu - Sun | 18:30 - 05:00 (Includes £1.30/hr Night Shift Allowance)',
        tags: ['Night Allowance', 'Free Subsidised Transport', 'No CV Required', 'Robotics FC'],
        descriptionSnippet: 'Pick, pack and stow customer orders inside Europe’s largest robotics fulfilment centre in Tilbury. Immediate start dates available.'
      },
      {
        id: 'UK-DSA6-102',
        countryCode: 'GB',
        title: 'Sortation & Inbound Operative - DSA6',
        location: 'Doncaster, South Yorkshire',
        postalCode: 'DN4 5JS',
        distanceMiles: 8.5,
        shiftType: 'full-time',
        LocalShiftName: 'Early Morning Day Shift',
        pay: '£13.65 / hr',
        payAmount: 13.65,
        payPerHour: 13.65,
        payUnit: 'hour',
        currencySymbol: '£',
        url: 'https://www.jobsatamazon.co.uk/app#/jobDetail?jobId=UK-DSA6-102',
        dateFound: minsAgo(45),
        lastSeen: minsAgo(2),
        isFilled: false,
        isNew: true,
        userStatus: 'none',
        warehouseCode: 'DSA6',
        scheduleSummary: 'Mon - Thu | 07:30 - 18:00 (40 hrs/week guaranteed)',
        tags: ['Day Shift', 'Weekly Pay', 'iPort Logistics Park', 'Pension & Benefits'],
        descriptionSnippet: 'Receive incoming freight and scan parcels onto automated chutes at Doncaster iPort DSA6 fulfilment facility.'
      },
      {
        id: 'UK-EUKA-103',
        countryCode: 'GB',
        title: 'Seasonal Peak Fulfilment Associate - EUKA',
        location: 'Peterborough, Cambridgeshire',
        postalCode: 'PE2 9EN',
        distanceMiles: 12.1,
        shiftType: 'seasonal',
        LocalShiftName: 'Peak Weekend Shift',
        pay: '£13.90 / hr',
        payAmount: 13.90,
        payPerHour: 13.90,
        payUnit: 'hour',
        currencySymbol: '£',
        url: 'https://www.jobsatamazon.co.uk/app#/jobDetail?jobId=UK-EUKA-103',
        dateFound: hoursAgo(4),
        lastSeen: minsAgo(2),
        isFilled: false,
        isNew: false,
        userStatus: 'none',
        warehouseCode: 'EUKA',
        scheduleSummary: 'Fri - Mon | 08:00 - 18:30 (Overtime paid at 1.5x–2x)',
        tags: ['Seasonal Peak', 'Overtime £20.85/hr', 'Hot Canteen'],
        descriptionSnippet: 'Support high-volume peak dispatches in Peterborough Kingston Park. Full training provided on Day 1.'
      },
      {
        id: 'UK-LCY3-104',
        countryCode: 'GB',
        title: 'Delivery Station Parcel Operative - LCY3',
        location: 'Dartford, Kent',
        postalCode: 'DA1 5PR',
        distanceMiles: 6.4,
        shiftType: 'part-time',
        LocalShiftName: 'Single Cycle Night Sort',
        pay: '£15.10 / hr',
        payAmount: 15.10,
        payPerHour: 15.10,
        payUnit: 'hour',
        currencySymbol: '£',
        url: 'https://www.jobsatamazon.co.uk/app#/jobDetail?jobId=UK-LCY3-104',
        dateFound: hoursAgo(9),
        lastSeen: minsAgo(2),
        isFilled: false,
        isNew: false,
        userStatus: 'none',
        warehouseCode: 'LCY3',
        scheduleSummary: 'Sat - Sun | 01:20 - 09:50 (20 hrs/week + Flex-up options)',
        tags: ['Part-Time', 'High Hourly Rate', 'Dartford Crossing'],
        descriptionSnippet: 'Sort and stage Prime delivery bags ready for morning DSP courier vans serving Greater London and Kent.'
      },
      {
        id: 'UK-BHX4-105',
        countryCode: 'GB',
        title: 'Flexible Shifts Warehouse Operative - BHX4',
        location: 'Coventry, West Midlands',
        postalCode: 'CV5 9DQ',
        distanceMiles: 19.0,
        shiftType: 'flexible',
        LocalShiftName: 'FlexTime Pick Your Shifts',
        pay: '£13.50 / hr',
        payAmount: 13.50,
        payPerHour: 13.50,
        payUnit: 'hour',
        currencySymbol: '£',
        url: 'https://www.jobsatamazon.co.uk/app#/jobDetail?jobId=UK-BHX4-105',
        dateFound: hoursAgo(38),
        lastSeen: hoursAgo(14),
        isFilled: true,
        isNew: false,
        userStatus: 'none',
        warehouseCode: 'BHX4',
        scheduleSummary: 'Choose 4-hour blocks via Amazon A to Z App',
        tags: ['Filled / Closed', 'Flexible Hours'],
        descriptionSnippet: 'Receive and cross-dock vendor shipments across the UK network.'
      }
    ],
    defaultSavedSearches: [
      {
        id: 'gb-search-1',
        countryCode: 'GB',
        name: 'UK South East High Pay (£14.50+)',
        filters: {
          keyword: '',
          location: 'Tilbury',
          shiftType: 'all',
          minPay: 14.5,
          onlyNew: false,
        },
        alertEnabled: true,
        channels: ['in_app', 'browser_push', 'telegram'],
        priority: 'instant',
        quietHours: { enabled: true, startTime: '22:00', endTime: '07:00' },
        createdAt: hoursAgo(24),
      },
      {
        id: 'gb-search-2',
        countryCode: 'GB',
        name: 'Doncaster & Yorkshire Full-Time',
        filters: {
          keyword: 'DSA6',
          location: 'Doncaster',
          shiftType: 'full-time',
          minPay: 13,
          onlyNew: false,
        },
        alertEnabled: true,
        channels: ['in_app', 'email_summary'],
        priority: 'daily_digest',
        quietHours: { enabled: false, startTime: '22:00', endTime: '07:00' },
        createdAt: hoursAgo(12),
      }
    ]
  },
  {
    code: 'US',
    name: 'United States',
    flag: '🇺🇸',
    currency: 'USD',
    currencySymbol: '$',
    payUnit: 'hour',
    paySliderMax: 28,
    paySliderStep: 0.5,
    highPayThreshold: 21.0,
    distanceUnit: 'miles',
    locationLabel: 'City or ZIP Code',
    locationPlaceholder: 'e.g. Ontario, Staten Island, 91761, 10314',
    locationExample: 'Ontario, CA 91761',
    jobsSourceUrl: 'https://hiring.amazon.com/api/jobs/search?locale=en-US&country=USA',
    applyBaseUrl: 'https://hiring.amazon.com/app#/jobDetail?jobId=',
    facilityCodePattern: '\\b([A-Z]{3,4}\\d{1,2})\\b',
    sampleJobs: [
      {
        id: 'AMZ-ONT8-7821',
        countryCode: 'US',
        title: 'Amazon Fulfillment Center Associate - ONT8',
        location: 'Ontario, CA (Inland Empire)',
        postalCode: '91761',
        distanceMiles: 3.8,
        shiftType: 'full-time',
        LocalShiftName: 'Back Half Nights (RT Shift)',
        pay: '$21.75 / hr',
        payAmount: 21.75,
        payPerHour: 21.75,
        payUnit: 'hour',
        currencySymbol: '$',
        url: 'https://hiring.amazon.com/app#/jobDetail?jobId=AMZ-ONT8-7821',
        dateFound: minsAgo(25),
        lastSeen: minsAgo(2),
        isFilled: false,
        isNew: true,
        userStatus: 'none',
        warehouseCode: 'ONT8',
        scheduleSummary: 'Thu - Sun | 6:30 PM - 5:00 AM (+$1.50/hr Shift Differential)',
        tags: ['Night Shift', 'Benefits Day 1', 'Career Choice Tuition', 'Fulfillment'],
        descriptionSnippet: 'Receive, stow, pick and pack customer orders in a high-speed robotics fulfillment center.'
      },
      {
        id: 'AMZ-JFK8-4491',
        countryCode: 'US',
        title: 'Warehouse Sortation Specialist - JFK8',
        location: 'Staten Island, NY',
        postalCode: '10314',
        distanceMiles: 5.4,
        shiftType: 'full-time',
        LocalShiftName: 'Front Half Days',
        pay: '$22.50 / hr',
        payAmount: 22.50,
        payPerHour: 22.50,
        payUnit: 'hour',
        currencySymbol: '$',
        url: 'https://hiring.amazon.com/app#/jobDetail?jobId=AMZ-JFK8-4491',
        dateFound: minsAgo(90),
        lastSeen: minsAgo(2),
        isFilled: false,
        isNew: true,
        userStatus: 'none',
        warehouseCode: 'JFK8',
        scheduleSummary: 'Mon - Thu | 7:00 AM - 5:30 PM',
        tags: ['Robotics', 'Full Medical/401k', 'Day Shift'],
        descriptionSnippet: 'Sort packages by ZIP code onto conveyor belts and stage outgoing routes for regional distribution trucks.'
      },
      {
        id: 'AMZ-BFI4-1102',
        countryCode: 'US',
        title: 'Seasonal Fulfillment Associate - BFI4',
        location: 'Kent / Seattle, WA',
        postalCode: '98032',
        distanceMiles: 9.2,
        shiftType: 'seasonal',
        LocalShiftName: 'Peak Evening Block',
        pay: '$20.50 / hr',
        payAmount: 20.50,
        payPerHour: 20.50,
        payUnit: 'hour',
        currencySymbol: '$',
        url: 'https://hiring.amazon.com/app#/jobDetail?jobId=AMZ-BFI4-1102',
        dateFound: hoursAgo(5),
        lastSeen: minsAgo(2),
        isFilled: false,
        isNew: false,
        userStatus: 'none',
        warehouseCode: 'BFI4',
        scheduleSummary: 'Fri - Mon | Flexible Evening Blocks',
        tags: ['Seasonal Peak', 'Anytime Pay', 'No Resume Required'],
        descriptionSnippet: 'Assist with high-volume peak parcel packing and outbound shipping. Ideal for seasonal income.'
      },
      {
        id: 'AMZ-EWR4-9043',
        countryCode: 'US',
        title: 'Delivery Station Logistics Associate - EWR4',
        location: 'Robbinsville, NJ',
        postalCode: '08691',
        distanceMiles: 14.6,
        shiftType: 'part-time',
        LocalShiftName: 'Weekend Morning Sort',
        pay: '$19.75 / hr',
        payAmount: 19.75,
        payPerHour: 19.75,
        payUnit: 'hour',
        currencySymbol: '$',
        url: 'https://hiring.amazon.com/app#/jobDetail?jobId=AMZ-EWR4-9043',
        dateFound: hoursAgo(16),
        lastSeen: minsAgo(2),
        isFilled: false,
        isNew: false,
        userStatus: 'none',
        warehouseCode: 'EWR4',
        scheduleSummary: 'Sat - Sun | 4:00 AM - 12:30 PM',
        tags: ['Part-Time', 'Weekend Shift', 'Delivery Station'],
        descriptionSnippet: 'Final mile sorting and staging delivery van totes. Fast-paced physical role loading driver racks.'
      },
      {
        id: 'AMZ-DFW7-3312',
        countryCode: 'US',
        title: 'Amazon XL Heavy Bulky Associate - DFW7',
        location: 'Fort Worth / Dallas, TX',
        postalCode: '76177',
        distanceMiles: 11.3,
        shiftType: 'full-time',
        LocalShiftName: 'PIT Operator Day Shift',
        pay: '$21.00 / hr',
        payAmount: 21.00,
        payPerHour: 21.00,
        payUnit: 'hour',
        currencySymbol: '$',
        url: 'https://hiring.amazon.com/app#/jobDetail?jobId=AMZ-DFW7-3312',
        dateFound: hoursAgo(48),
        lastSeen: hoursAgo(18),
        isFilled: true,
        isNew: false,
        userStatus: 'none',
        warehouseCode: 'DFW7',
        scheduleSummary: 'Tue - Sat | 8:00 AM - 4:30 PM',
        tags: ['Filled / Closed', 'AMXL', 'Forklift Certified'],
        descriptionSnippet: 'Operate powered industrial trucks (PIT / clamp forklift) to handle oversized shipments safely.'
      }
    ],
    defaultSavedSearches: [
      {
        id: 'us-search-1',
        countryCode: 'US',
        name: 'High Pay CA Fulfilment ($21+)',
        filters: {
          keyword: 'ONT8',
          location: 'Ontario',
          shiftType: 'all',
          minPay: 21,
          onlyNew: false,
        },
        alertEnabled: true,
        channels: ['in_app', 'browser_push', 'telegram'],
        priority: 'instant',
        quietHours: { enabled: true, startTime: '22:00', endTime: '07:00' },
        createdAt: hoursAgo(24),
      }
    ]
  },
  {
    code: 'IN',
    name: 'India',
    flag: '🇮🇳',
    currency: 'INR',
    currencySymbol: '₹',
    payUnit: 'month',
    paySliderMax: 35000,
    paySliderStep: 1000,
    highPayThreshold: 23000,
    distanceUnit: 'km',
    locationLabel: 'City or PIN Code',
    locationPlaceholder: 'e.g. Bengaluru, Hyderabad, 562114, 501218',
    locationExample: 'Bengaluru, 562114',
    jobsSourceUrl: 'https://www.amazon.jobs/en/search.json?category[]=fulfillment-operations&country=IND',
    applyBaseUrl: 'https://www.amazon.jobs/en/jobs/',
    facilityCodePattern: '\\b(BLR\\d|HYD\\d|MAA\\d|BOM\\d|DEL\\d|PNQ\\d|CCU\\d)\\b',
    sampleJobs: [
      {
        id: 'IN-BLR5-201',
        countryCode: 'IN',
        title: 'Fulfillment Center Warehouse Associate - BLR5',
        location: 'Hoskote, Bengaluru, Karnataka',
        postalCode: '562114',
        distanceMiles: 5.1,
        shiftType: 'full-time',
        LocalShiftName: 'Rotational General Shift (5 Days)',
        pay: '₹24,500 / month',
        payAmount: 24500,
        payPerHour: 24500,
        payUnit: 'month',
        currencySymbol: '₹',
        url: 'https://www.amazon.jobs/en/jobs/IN-BLR5-201',
        dateFound: minsAgo(22),
        lastSeen: minsAgo(2),
        isFilled: false,
        isNew: true,
        userStatus: 'none',
        warehouseCode: 'BLR5',
        scheduleSummary: '5 Days/Week | 08:00 - 17:00 (Includes Free Nodal Bus & Meal Card)',
        tags: ['PF & ESIC', 'Free Bus Shuttle', 'Night Shift Bonus ₹150/night', 'Bengaluru'],
        descriptionSnippet: 'Inbound receiving, barcode scanning, and pick-pack operations at Amazon BLR5 Hoskote Fulfillment Center.'
      },
      {
        id: 'IN-HYD8-202',
        countryCode: 'IN',
        title: 'Sortation Center Process Associate - HYD8',
        location: 'Shamshabad, Hyderabad, Telangana',
        postalCode: '501218',
        distanceMiles: 7.8,
        shiftType: 'full-time',
        LocalShiftName: 'Night Sortation Shift',
        pay: '₹26,200 / month',
        payAmount: 26200,
        payPerHour: 26200,
        payUnit: 'month',
        currencySymbol: '₹',
        url: 'https://www.amazon.jobs/en/jobs/IN-HYD8-202',
        dateFound: minsAgo(65),
        lastSeen: minsAgo(2),
        isFilled: false,
        isNew: true,
        userStatus: 'none',
        warehouseCode: 'HYD8',
        scheduleSummary: 'Mon - Fri | 19:30 - 04:30 (Includes Night Allowance + Attendance Bonus)',
        tags: ['Shamshabad Airport Zone', 'Medical Insurance', 'Overtime ₹175/hr'],
        descriptionSnippet: 'Manage high-speed automated sortation lanes and line-haul truck dispatch at India’s largest campus in Hyderabad.'
      },
      {
        id: 'IN-MAA4-203',
        countryCode: 'IN',
        title: 'Festive Sale Seasonal Associate - MAA4',
        location: 'Oragadam / Sriperumbudur, Chennai',
        postalCode: '602105',
        distanceMiles: 11.4,
        shiftType: 'seasonal',
        LocalShiftName: 'Great Indian Festival Peak Shift',
        pay: '₹21,800 / month',
        payAmount: 21800,
        payPerHour: 21800,
        payUnit: 'month',
        currencySymbol: '₹',
        url: 'https://www.amazon.jobs/en/jobs/IN-MAA4-203',
        dateFound: hoursAgo(6),
        lastSeen: minsAgo(2),
        isFilled: false,
        isNew: false,
        userStatus: 'none',
        warehouseCode: 'MAA4',
        scheduleSummary: '6 Days Rotational | Subsidized Canteen Meals + Peak Incentive ₹3,000',
        tags: ['Festive Peak Bonus', 'Chennai AC Bus', 'Immediate Joining'],
        descriptionSnippet: 'Support Great Indian Festival order fulfillment, packing, and labeling in Chennai Oragadam hub.'
      },
      {
        id: 'IN-BOM7-204',
        countryCode: 'IN',
        title: 'Amazon Fresh & Delivery Station Associate - BOM7',
        location: 'Bhiwandi, Mumbai Metropolitan Region',
        postalCode: '421302',
        distanceMiles: 9.0,
        shiftType: 'part-time',
        LocalShiftName: 'Early Morning Dispatch',
        pay: '₹18,500 / month',
        payAmount: 18500,
        payPerHour: 18500,
        payUnit: 'month',
        currencySymbol: '₹',
        url: 'https://www.amazon.jobs/en/jobs/IN-BOM7-204',
        dateFound: hoursAgo(14),
        lastSeen: minsAgo(2),
        isFilled: false,
        isNew: false,
        userStatus: 'none',
        warehouseCode: 'BOM7',
        scheduleSummary: '05:30 - 11:30 | 6-Hour Morning Shift (Ideal for Students)',
        tags: ['Bhiwandi Logistics Park', 'Part-Time', 'Weekly Payout Option'],
        descriptionSnippet: 'Bagging and staging ultra-fast 2-hour deliveries for Mumbai and Thane customers.'
      },
      {
        id: 'IN-DEL4-205',
        countryCode: 'IN',
        title: 'Inbound Dock Inventory Associate - DEL4',
        location: 'Bilaspur / Manesar, Gurugram NCR',
        postalCode: '122413',
        distanceMiles: 16.5,
        shiftType: 'full-time',
        LocalShiftName: 'Day Shift',
        pay: '₹23,000 / month',
        payAmount: 23000,
        payPerHour: 23000,
        payUnit: 'month',
        currencySymbol: '₹',
        url: 'https://www.amazon.jobs/en/jobs/IN-DEL4-205',
        dateFound: hoursAgo(50),
        lastSeen: hoursAgo(20),
        isFilled: true,
        isNew: false,
        userStatus: 'none',
        warehouseCode: 'DEL4',
        scheduleSummary: 'Mon - Sat | 08:30 - 17:30',
        tags: ['Filled / Closed', 'NCR Shuttle'],
        descriptionSnippet: 'Unload vendor pallets and verify ASIN inventory accuracy using handheld RF scanners.'
      }
    ],
    defaultSavedSearches: [
      {
        id: 'in-search-1',
        countryCode: 'IN',
        name: 'Bengaluru & Hyderabad (₹23,000+)',
        filters: {
          keyword: '',
          location: 'Bengaluru',
          shiftType: 'all',
          minPay: 23000,
          onlyNew: false,
        },
        alertEnabled: true,
        channels: ['in_app', 'browser_push', 'telegram'],
        priority: 'instant',
        quietHours: { enabled: true, startTime: '22:00', endTime: '07:00' },
        createdAt: hoursAgo(24),
      }
    ]
  }
];

export function getCountryConfig(code?: string): CountryConfig {
  const found = COUNTRIES_CONFIG.find(c => c.code === code);
  return found || COUNTRIES_CONFIG[0]; // Default: United Kingdom ('GB')
}

export function formatPayForCountry(amount: number, countryCode: CountryCode): string {
  const cfg = getCountryConfig(countryCode);
  if (amount <= 0) return 'Competitive / See listing';
  if (cfg.code === 'IN') {
    return `${cfg.currencySymbol}${Math.round(amount).toLocaleString('en-IN')} / ${cfg.payUnit}`;
  }
  return `${cfg.currencySymbol}${amount.toFixed(2)} / ${cfg.payUnit === 'hour' ? 'hr' : cfg.payUnit}`;
}

const SIMULATED_SITES: Record<CountryCode, Array<{ code: string; city: string; zip: string; basePay: number; dist: number }>> = {
  GB: [
    { code: 'LCY2', city: 'Tilbury, Essex', zip: 'RM18 7AN', basePay: 14.50, dist: 4.2 },
    { code: 'DSA6', city: 'Doncaster, South Yorkshire', zip: 'DN4 5JS', basePay: 13.80, dist: 8.5 },
    { code: 'EUKA', city: 'Peterborough, Cambridgeshire', zip: 'PE2 9EN', basePay: 14.10, dist: 12.1 },
    { code: 'LCY3', city: 'Dartford, Kent', zip: 'DA1 5PR', basePay: 15.20, dist: 6.4 },
    { code: 'MAN4', city: 'Chesterfield / Barlborough', zip: 'S43 4PZ', basePay: 13.95, dist: 15.3 },
  ],
  US: [
    { code: 'ONT8', city: 'Ontario, CA (Inland Empire)', zip: '91761', basePay: 21.50, dist: 3.8 },
    { code: 'JFK8', city: 'Staten Island, NY', zip: '10314', basePay: 22.50, dist: 5.4 },
    { code: 'BFI4', city: 'Kent / Seattle, WA', zip: '98032', basePay: 20.75, dist: 9.2 },
    { code: 'EWR4', city: 'Robbinsville, NJ', zip: '08691', basePay: 20.25, dist: 14.6 },
    { code: 'MDW7', city: 'Monee, IL (Chicago South)', zip: '60449', basePay: 21.00, dist: 7.1 },
  ],
  IN: [
    { code: 'BLR5', city: 'Hoskote, Bengaluru', zip: '562114', basePay: 24000, dist: 5.1 },
    { code: 'HYD8', city: 'Shamshabad, Hyderabad', zip: '501218', basePay: 25500, dist: 7.8 },
    { code: 'MAA4', city: 'Oragadam, Chennai', zip: '602105', basePay: 22500, dist: 11.4 },
    { code: 'BOM7', city: 'Bhiwandi, Mumbai', zip: '421302', basePay: 23500, dist: 9.0 },
  ],
};

let simCounter = 300;

export function generateSimulatedJobForCountry(countryCode: CountryCode): Job {
  simCounter++;
  const cfg = getCountryConfig(countryCode);
  const sites = SIMULATED_SITES[countryCode] || SIMULATED_SITES.GB;
  const site = sites[simCounter % sites.length];

  const roles = [
    { title: 'Robotics Fulfilment Associate', type: 'full-time' as const, shift: 'Night Owl 4-Day Shift', tag: 'Robotics' },
    { title: 'Inbound Receiving & Sort Specialist', type: 'full-time' as const, shift: 'Early Morning Day Shift', tag: 'Inbound' },
    { title: 'Peak Season Parcel Packer', type: 'seasonal' as const, shift: 'Weekend Peak Block', tag: 'Seasonal Peak' },
    { title: 'Prime Same-Day Dispatch Operative', type: 'part-time' as const, shift: 'Evening 5-Hour Sort', tag: 'Same-Day' },
  ];
  const role = roles[simCounter % roles.length];

  const payIncrement = countryCode === 'IN' ? (simCounter % 4) * 500 : (simCounter % 5) * 0.25;
  const payAmount = site.basePay + payIncrement;
  const id = `${countryCode}-${site.code}-${simCounter}`;

  return {
    id,
    countryCode,
    title: `${role.title} - ${site.code}`,
    location: site.city,
    postalCode: site.zip,
    distanceMiles: site.dist,
    shiftType: role.type,
    LocalShiftName: role.shift,
    pay: formatPayForCountry(payAmount, countryCode),
    payAmount,
    payPerHour: payAmount,
    payUnit: cfg.payUnit,
    currencySymbol: cfg.currencySymbol,
    url: `${cfg.applyBaseUrl}${id}`,
    dateFound: new Date().toISOString(),
    lastSeen: new Date().toISOString(),
    isFilled: false,
    isNew: true,
    userStatus: 'none',
    warehouseCode: site.code,
    scheduleSummary: `${role.shift} • Immediate Onboarding Available`,
    tags: [role.tag, 'New Opening', 'Instant Hire'],
    descriptionSnippet: `New opening detected at Amazon ${site.code} (${site.city}). Apply directly on Amazon's official portal.`
  };
}
