/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ShiftType = 'full-time' | 'part-time' | 'seasonal' | 'flexible';

export type CountryCode = 'GB' | 'US' | 'IN';

export type JobUserStatus = 'none' | 'favourite' | 'applied' | 'not_interested';

export type AlertChannel = 'in_app' | 'browser_push' | 'telegram' | 'email_summary';

export type AlertPriority = 'instant' | 'daily_digest';

export type SortOption = 'newest' | 'highest_pay' | 'nearest';

export interface Job {
  id: string;
  countryCode: CountryCode;
  title: string;
  location: string;
  postalCode?: string;
  distanceMiles?: number; // e.g., 4.2 miles / km from user center
  shiftType: ShiftType;
  LocalShiftName?: string; // e.g. "Night Owl / Four-Day Week", "Early Morning Sort", "General Shift"
  pay: string; // e.g. "£14.50 / hr", "$21.75 / hr", "₹24,500 / month"
  payAmount: number; // numeric value in local currency for sorting/filtering
  payPerHour: number; // backward-compatible numeric value
  payUnit: 'hour' | 'month' | 'day';
  currencySymbol: string;
  url: string;
  dateFound: string; // ISO date string
  lastSeen: string; // ISO date string
  isFilled: boolean;
  isNew?: boolean;
  userStatus?: JobUserStatus;
  warehouseCode?: string; // e.g. "LCY2", "DSA6", "ONT8", "BLR5"
  scheduleSummary?: string;
  tags?: string[];
  descriptionSnippet?: string;
}

export interface FilterOptions {
  keyword: string;
  location: string;
  radiusMiles?: number;
  shiftType: string; // 'all' | ShiftType
  minPay: number;
  onlyNew: boolean;
}

export interface QuietHoursConfig {
  enabled: boolean;
  startTime: string; // e.g. "22:00"
  endTime: string;   // e.g. "07:00"
}

export interface SavedSearch {
  id: string;
  countryCode: CountryCode;
  name: string;
  filters: FilterOptions;
  alertEnabled: boolean;
  channels: AlertChannel[];
  priority: AlertPriority;
  quietHours: QuietHoursConfig;
  createdAt: string;
}

export interface CountryEndpointConfig {
  sourceUrl: string;
  customHeaders: Record<string, string>;
}

export interface AppSettings {
  selectedCountry: CountryCode;
  mockMode: boolean;
  sourceUrl: string; // active country's sourceUrl for compatibility
  customHeaders: Record<string, string>;
  countryEndpoints: Record<CountryCode, CountryEndpointConfig>;
  checkIntervalMinutes: number; // minimum 5 minutes
  telegramBotToken?: string; // only used when sending new token to backend; backend masks it on GET
  telegramBotTokenMasked?: string; // e.g. "••••••••9821"
  hasTelegramToken?: boolean;
  telegramChatId: string;
  telegramAlertsEnabled: boolean;
  browserPushEnabled: boolean;
  soundEnabled: boolean;
  quietHours: QuietHoursConfig;
  lastCheckedAt: string | null;
  lastCheckStatus: 'success' | 'error' | 'idle' | 'checking';
  lastCheckError?: string;
  autoCheckEnabled: boolean;
  theme?: 'dark' | 'light';
}

export interface CheckResult {
  timestamp: string;
  countryCode: CountryCode;
  totalJobs: number;
  activeJobsCount: number;
  filledJobsCount: number;
  newJobsCount: number;
  newJobs: Job[];
  source: 'mock' | 'live';
  error?: string;
}

export interface EndpointTestResult {
  success: boolean;
  statusCode?: number;
  durationMs: number;
  rawPreview: string;
  mappedCount: number;
  sampleMappedJob?: Job;
  mappingValid: boolean;
  error?: string;
}
