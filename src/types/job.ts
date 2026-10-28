/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ShiftType = 'full-time' | 'part-time' | 'seasonal' | 'flexible';

export type JobUserStatus = 'none' | 'opened' | 'applied' | 'skip' | 'favourite';

export type JobSegment = 'all' | 'new' | 'favourites' | 'applied' | 'skipped';

export type AlertChannel = 'in_app' | 'browser_push' | 'telegram';

export type SortOption = 'nearest' | 'newest' | 'highest_pay';

export type RadiusOption = 5 | 10 | 15 | 25 | 50;

/**
 * Lightweight map storing ONLY job IDs to their tracked status flag
 * ('opened' | 'applied' | 'skip' | 'favourite')
 */
export type TrackedJobStatusMap = Record<string, Exclude<JobUserStatus, 'none'>>;

export interface SearchPlaceholderContext {
  lat: number;
  lng: number;
  radiusMiles: number;
  keyword: string;
  locationQuery?: string;
}

export interface UkLocationSuggestion {
  label: string;
  postcodeOrArea: string;
  town: string;
  county?: string;
  lat: number;
  lng: number;
}

/**
 * Streamlined WarehouseWatch UK Job Model
 * Contains only what is needed for the card: title, site & distance, pay, shift type, posted time, and apply URL.
 */
export interface Job {
  id: string;
  title: string;
  site: string; // UK warehouse site code e.g. "LCY2", "DSA6", "EUKA", "SOU1"
  location: string; // e.g. "Tilbury, Essex"
  postalCode?: string; // e.g. "RM18 7AN"
  lat: number;
  lng: number;
  distanceMiles?: number;
  type: ShiftType;
  shiftType: ShiftType;
  pay: string; // e.g. "£14.80/hr"
  payAmount: number;
  payPerHour: number;
  url: string; // Amazon UK jobs apply URL
  dateFound: string; // ISO date string (posted time)
  isNew?: boolean;
  isManualImport?: boolean;
}

export interface FilterOptions {
  keyword: string;
  locationQuery: string; // Town, city, or postcode e.g. "Southampton", "RM18"
  userLat?: number;
  userLng?: number;
  userLocationLabel?: string;
  radiusMiles: RadiusOption;
  shiftType: string; // 'all' | ShiftType
  minPay: number;
  onlyNew: boolean;
}

export interface QuietHoursConfig {
  enabled: boolean;
  startTime: string; // e.g. "22:00"
  endTime: string; // e.g. "07:00"
}

export interface SavedSearch {
  id: string;
  name: string;
  filters: FilterOptions;
  alertEnabled: boolean;
  channels: AlertChannel[];
  quietHours: QuietHoursConfig;
  createdAt: string;
}

export interface AppSettings {
  defaultPostcode: string;
  mockMode: boolean; // Demo Mode toggle
  autoRefreshEnabled: boolean; // Alerts on/off (10s background check)
  refreshIntervalSeconds: number; // default 10s
  soundEnabled: boolean;
  browserPushEnabled: boolean;
  telegramAlertsEnabled: boolean;
  telegramBotToken?: string;
  telegramBotTokenMasked?: string;
  hasTelegramToken?: boolean;
  telegramChatId: string;
  quietHours: QuietHoursConfig;
  lastCheckedAt: string | null;
}

export interface CheckResult {
  timestamp: string;
  totalJobs: number;
  newJobsCount: number;
  newJobs: Job[];
  allActiveJobs: Job[];
  error?: string;
}

export interface ManualImportInput {
  rawTextOrUrl?: string;
  title?: string;
  site?: string;
  location?: string;
  postalCode?: string;
  lat?: number;
  lng?: number;
  type?: ShiftType;
  pay?: string;
  url?: string;
  userStatus?: JobUserStatus;
}

export interface BulkManualImportInput {
  linksText: string;
  defaultLocation: string;
  defaultSite?: string;
  defaultPostalCode?: string;
  defaultLat?: number;
  defaultLng?: number;
  defaultType?: ShiftType;
  defaultPay?: string;
  userStatus?: JobUserStatus;
}

export interface UrlAutoFillAnalysis {
  cleanUrl: string;
  jobId?: string;
  title?: string;
  site?: string;
  location?: string;
  postalCode?: string;
  lat?: number;
  lng?: number;
  type?: ShiftType;
  pay?: string;
  autoFilledFields: string[];
  missingRequiredFields: ('url' | 'location')[];
}
