/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Job } from '../src/types/job';

export const INITIAL_MOCK_JOBS: Job[] = [
  {
    id: 'AMZ-ONT8-7821',
    title: 'Amazon Fulfillment Center Associate',
    location: 'Ontario, CA (Inland Empire)',
    postalCode: '91761',
    shiftType: 'full-time',
    pay: '$21.75 / hr',
    payPerHour: 21.75,
    url: 'https://hiring.amazon.com/app#/jobDetail?jobId=AMZ-ONT8-7821',
    dateFound: new Date(Date.now() - 1000 * 60 * 35).toISOString(), // 35 min ago
    lastSeen: new Date().toISOString(),
    isFilled: false,
    isNew: true,
    warehouseCode: 'ONT8',
    scheduleSummary: 'Thursday - Sunday | 6:30 PM - 5:00 AM (Night Owl Shift + $1.50 differential)',
    tags: ['Night Shift', 'Benefits Day 1', 'Overtime Eligible', 'Fulfillment'],
    descriptionSnippet: 'Receive, stow, pick and pack customer grocery and general merchandise orders in high-speed robotics fulfillment center.'
  },
  {
    id: 'AMZ-JFK8-4491',
    title: 'Warehouse Sortation Specialist',
    location: 'Staten Island, NY',
    postalCode: '10314',
    shiftType: 'full-time',
    pay: '$22.50 / hr',
    payPerHour: 22.50,
    url: 'https://hiring.amazon.com/app#/jobDetail?jobId=AMZ-JFK8-4491',
    dateFound: new Date(Date.now() - 1000 * 60 * 120).toISOString(), // 2 hours ago
    lastSeen: new Date().toISOString(),
    isFilled: false,
    isNew: true,
    warehouseCode: 'JFK8',
    scheduleSummary: 'Monday - Thursday | 7:00 AM - 5:30 PM',
    tags: ['Robotics', 'Full Benefits', 'Day Shift'],
    descriptionSnippet: 'Sort packages by postal code onto conveyor belts and stage outgoing routes for regional distribution trucks.'
  },
  {
    id: 'AMZ-BFI4-1102',
    title: 'Seasonal Fulfillment Associate - Peak Holiday',
    location: 'Kent / Seattle, WA',
    postalCode: '98032',
    shiftType: 'seasonal',
    pay: '$20.00 / hr',
    payPerHour: 20.00,
    url: 'https://hiring.amazon.com/app#/jobDetail?jobId=AMZ-BFI4-1102',
    dateFound: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), // 5 hours ago
    lastSeen: new Date().toISOString(),
    isFilled: false,
    isNew: false,
    warehouseCode: 'BFI4',
    scheduleSummary: 'Friday - Monday | Flexible Evening Blocks',
    tags: ['Seasonal Peak', 'Weekly Pay', 'No Experience Needed'],
    descriptionSnippet: 'Assist with high-volume peak parcel packing and gift wrap handling. Ideal for students and seasonal workers.'
  },
  {
    id: 'AMZ-EWR4-9043',
    title: 'Delivery Station Logistics Associate',
    location: 'Robbinsville, NJ',
    postalCode: '08691',
    shiftType: 'part-time',
    pay: '$19.50 / hr',
    payPerHour: 19.50,
    url: 'https://hiring.amazon.com/app#/jobDetail?jobId=AMZ-EWR4-9043',
    dateFound: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(), // 18 hrs ago
    lastSeen: new Date().toISOString(),
    isFilled: false,
    isNew: false,
    warehouseCode: 'EWR4',
    scheduleSummary: 'Saturday - Sunday | 4:00 AM - 12:30 PM',
    tags: ['Part-Time', 'Weekend Warrior', 'Delivery Station'],
    descriptionSnippet: 'Final mile sorting and staging delivery van totes. Fast-paced, physical role loading delivery driver racks.'
  },
  {
    id: 'AMZ-DFW7-3312',
    title: 'Amazon XL Heavy Bulky Warehouse Associate',
    location: 'Fort Worth / Dallas, TX',
    postalCode: '76177',
    shiftType: 'full-time',
    pay: '$20.80 / hr',
    payPerHour: 20.80,
    url: 'https://hiring.amazon.com/app#/jobDetail?jobId=AMZ-DFW7-3312',
    dateFound: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
    lastSeen: new Date().toISOString(),
    isFilled: false,
    isNew: false,
    warehouseCode: 'DFW7',
    scheduleSummary: 'Tuesday - Saturday | 8:00 AM - 4:30 PM',
    tags: ['AMXL', 'Equipment Training', 'Forklift Certified'],
    descriptionSnippet: 'Operate powered industrial trucks (PIT / forklift) to maneuver televisions, furniture, and oversized packages safely.'
  },
  {
    id: 'AMZ-LCY2-5521',
    title: 'Amazon Flex Warehouse Associate - AnyTime Shifts',
    location: 'Tilbury / East London, UK',
    postalCode: 'RM18 7AN',
    shiftType: 'flexible',
    pay: '£14.25 / hr ($18.60)',
    payPerHour: 18.60,
    url: 'https://hiring.amazon.com/app#/jobDetail?jobId=AMZ-LCY2-5521',
    dateFound: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    lastSeen: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
    isFilled: true, // Marked filled/closed to demonstrate history tracking!
    isNew: false,
    warehouseCode: 'LCY2',
    scheduleSummary: 'Self-selected weekly shift blocks via Amazon A to Z app',
    tags: ['Filled / Expired', 'Flexible Hours', 'International'],
    descriptionSnippet: 'Pick your own schedule 24-48 hours in advance. Great flexibility for varying weekly commitments.'
  }
];

const WAREHOUSE_SITES = [
  { code: 'MDW7', city: 'Monee, IL (Chicago South)', zip: '60449', basePay: 20.50 },
  { code: 'PHX6', city: 'Phoenix, AZ', zip: '85043', basePay: 19.80 },
  { code: 'ATL8', city: 'Fairburn, GA (Atlanta Metro)', zip: '30213', basePay: 19.25 },
  { code: 'BOS27', city: 'North Andover, MA (Boston)', zip: '01845', basePay: 22.00 },
  { code: 'DEN3', city: 'Thornton, CO (Denver)', zip: '80241', basePay: 21.00 },
  { code: 'OAK4', city: 'Tracy, CA (Bay Area East)', zip: '95304', basePay: 22.75 },
];

const JOB_ROLES = [
  { title: 'Amazon Robotics Fulfillment Associate', type: 'full-time' as const, tag: 'Robotics' },
  { title: 'Air Hub Freight Loader & Ramp Handler', type: 'part-time' as const, tag: 'Amazon Air' },
  { title: 'Seasonal Inbound Receiving & De-cant Associate', type: 'seasonal' as const, tag: 'Seasonal' },
  { title: 'Sub-Same Day (SSD) Quick Pick & Dispatcher', type: 'flexible' as const, tag: 'Same-Day' },
  { title: 'Outbound Packaging & Shipping Associate', type: 'full-time' as const, tag: 'Packer' },
];

let simCounter = 100;

export function generateRandomMockJob(): Job {
  simCounter++;
  const site = WAREHOUSE_SITES[Math.floor(Math.random() * WAREHOUSE_SITES.length)];
  const role = JOB_ROLES[Math.floor(Math.random() * JOB_ROLES.length)];
  const payOffset = (Math.floor(Math.random() * 8) * 0.25);
  const payPerHour = site.basePay + payOffset;
  const id = `AMZ-${site.code}-${simCounter}`;

  return {
    id,
    title: `${role.title} - ${site.code}`,
    location: site.city,
    postalCode: site.zip,
    shiftType: role.type,
    pay: `$${payPerHour.toFixed(2)} / hr`,
    payPerHour,
    url: `https://hiring.amazon.com/app#/jobDetail?jobId=${id}`,
    dateFound: new Date().toISOString(),
    lastSeen: new Date().toISOString(),
    isFilled: false,
    isNew: true,
    warehouseCode: site.code,
    scheduleSummary: 'Newly Posted Shift - Select during online application',
    tags: [role.tag, 'New Opening', 'Instant Hire'],
    descriptionSnippet: `Immediate openings at Amazon fulfillment center ${site.code}. No resume or previous warehouse experience required.`
  };
}
