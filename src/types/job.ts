/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ShiftType = 'full-time' | 'part-time' | 'seasonal' | 'flexible';

export interface Job {
  id: string;
  title: string;
  location: string;
  postalCode?: string;
  shiftType: ShiftType;
  pay: string; // e.g. "$19.75 / hr"
  payPerHour: number; // numeric value for filtering
  url: string;
  dateFound: string; // ISO date string
  lastSeen: string; // ISO date string
  isFilled: boolean;
  isNew?: boolean; // dynamic or calculated based on last visit
  warehouseCode?: string; // e.g. "ONT8", "JFK8", "LCY2"
  scheduleSummary?: string; // e.g. "Thu-Sun 6:00 PM - 4:30 AM"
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

export interface SavedSearch {
  id: string;
  name: string;
  filters: FilterOptions;
  alertEnabled: boolean;
  createdAt: string;
}

export interface AppSettings {
  mockMode: boolean;
  sourceUrl: string;
  customHeaders: Record<string, string>;
  checkIntervalMinutes: number; // minimum 5 minutes
  telegramBotToken: string;
  telegramChatId: string;
  telegramAlertsEnabled: boolean;
  browserPushEnabled: boolean;
  soundEnabled: boolean;
  lastCheckedAt: string | null;
  lastCheckStatus: 'success' | 'error' | 'idle' | 'checking';
  lastCheckError?: string;
  autoCheckEnabled: boolean;
}

export interface CheckResult {
  timestamp: string;
  totalJobs: number;
  activeJobsCount: number;
  filledJobsCount: number;
  newJobsCount: number;
  newJobs: Job[];
  source: 'mock' | 'live';
}
