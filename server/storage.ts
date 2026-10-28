/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import {
  AppSettings,
  BulkManualImportInput,
  Job,
  JobUserStatus,
  ManualImportInput,
  SavedSearch,
  TrackedJobStatusMap,
} from '../src/types/job';
import {
  DEFAULT_UK_SAVED_SEARCHES,
  INITIAL_UK_JOBS,
} from '../src/config/ukData';
import {
  parseBulkManualJobs,
  parseManualJobInput,
} from '../src/utils/jobMapper';
import { updateTrackedStatusMap } from '../src/utils/filterJobs';

const DATA_DIR = path.join(process.cwd(), 'data');
const JOBS_FILE = path.join(DATA_DIR, 'uk_jobs_v4.json');
const TRACKED_STATUS_FILE = path.join(DATA_DIR, 'uk_tracked_statuses_v4.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'uk_settings_v4.json');
const SAVED_SEARCHES_FILE = path.join(DATA_DIR, 'uk_saved_searches_v4.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export const DEFAULT_SETTINGS: AppSettings = {
  defaultPostcode: 'RM18',
  mockMode: true,
  autoRefreshEnabled: true,
  refreshIntervalSeconds: 10,
  soundEnabled: true,
  browserPushEnabled: true,
  telegramAlertsEnabled: false,
  telegramBotToken: '',
  telegramChatId: '',
  quietHours: {
    enabled: false,
    startTime: '22:00',
    endTime: '07:00',
  },
  lastCheckedAt: new Date().toISOString(),
};

export function maskSecretToken(token?: string): string {
  if (!token || !token.trim()) return '';
  const trimmed = token.trim();
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••••••${trimmed.slice(-4)}`;
}

export function getStoredJobs(): Job[] {
  ensureDataDir();
  if (!fs.existsSync(JOBS_FILE)) {
    saveStoredJobs(INITIAL_UK_JOBS);
    return INITIAL_UK_JOBS;
  }
  try {
    const raw = fs.readFileSync(JOBS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    saveStoredJobs(INITIAL_UK_JOBS);
    return INITIAL_UK_JOBS;
  } catch {
    return INITIAL_UK_JOBS;
  }
}

export function saveStoredJobs(jobs: Job[]): void {
  ensureDataDir();
  fs.writeFileSync(JOBS_FILE, JSON.stringify(jobs, null, 2), 'utf-8');
}

/**
 * Lightweight tracked job status map: stores ONLY { [jobId]: 'opened' | 'applied' | 'skip' | 'favourite' }
 */
export function getTrackedStatuses(): TrackedJobStatusMap {
  ensureDataDir();
  if (!fs.existsSync(TRACKED_STATUS_FILE)) {
    return {};
  }
  try {
    const raw = fs.readFileSync(TRACKED_STATUS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveTrackedStatuses(map: TrackedJobStatusMap): TrackedJobStatusMap {
  ensureDataDir();
  fs.writeFileSync(TRACKED_STATUS_FILE, JSON.stringify(map, null, 2), 'utf-8');
  return map;
}

export function updateJobUserStatus(
  jobId: string,
  userStatus: JobUserStatus
): TrackedJobStatusMap {
  const current = getTrackedStatuses();
  const next = updateTrackedStatusMap(current, jobId, userStatus);
  saveTrackedStatuses(next);
  return next;
}

export function addManualJobToStorage(input: ManualImportInput): {
  job: Job;
  trackedStatuses: TrackedJobStatusMap;
} {
  const newJob = parseManualJobInput(input);
  const existing = getStoredJobs();
  const filtered = existing.filter((j) => j.id !== newJob.id);
  const updated = [newJob, ...filtered];
  saveStoredJobs(updated);

  let trackedStatuses = getTrackedStatuses();
  if (input.userStatus && input.userStatus !== 'none') {
    trackedStatuses = updateJobUserStatus(newJob.id, input.userStatus);
  }
  return { job: newJob, trackedStatuses };
}

export function addBulkManualJobsToStorage(input: BulkManualImportInput): {
  addedJobs: Job[];
  trackedStatuses: TrackedJobStatusMap;
} {
  const newJobs = parseBulkManualJobs(input);
  if (newJobs.length === 0) {
    return { addedJobs: [], trackedStatuses: getTrackedStatuses() };
  }
  const existing = getStoredJobs();
  const newIds = new Set(newJobs.map((j) => j.id));
  const filtered = existing.filter((j) => !newIds.has(j.id));
  const updated = [...newJobs, ...filtered];
  saveStoredJobs(updated);

  let trackedStatuses = getTrackedStatuses();
  if (input.userStatus && input.userStatus !== 'none') {
    for (const j of newJobs) {
      trackedStatuses = updateTrackedStatusMap(
        trackedStatuses,
        j.id,
        input.userStatus
      );
    }
    saveTrackedStatuses(trackedStatuses);
  }
  return { addedJobs: newJobs, trackedStatuses };
}

export function getSettings(): AppSettings {
  ensureDataDir();
  if (!fs.existsSync(SETTINGS_FILE)) {
    fs.writeFileSync(
      SETTINGS_FILE,
      JSON.stringify(DEFAULT_SETTINGS, null, 2),
      'utf-8'
    );
    return DEFAULT_SETTINGS;
  }
  try {
    const raw = fs.readFileSync(SETTINGS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      defaultPostcode: parsed.defaultPostcode ?? DEFAULT_SETTINGS.defaultPostcode,
      refreshIntervalSeconds: 10,
      quietHours: {
        ...DEFAULT_SETTINGS.quietHours,
        ...(parsed.quietHours || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function getSanitizedClientSettings(): AppSettings {
  const full = getSettings();
  const hasToken = Boolean(
    full.telegramBotToken && full.telegramBotToken.trim().length > 0
  );
  return {
    ...full,
    telegramBotToken: '',
    telegramBotTokenMasked: maskSecretToken(full.telegramBotToken),
    hasTelegramToken: hasToken,
  };
}

export function saveSettings(partial: Partial<AppSettings>): AppSettings {
  ensureDataDir();
  const current = getSettings();

  let nextToken = current.telegramBotToken || '';
  if (typeof partial.telegramBotToken === 'string') {
    const candidate = partial.telegramBotToken.trim();
    if (candidate === '__CLEAR__') {
      nextToken = '';
    } else if (candidate.length > 0 && !candidate.includes('••••')) {
      nextToken = candidate;
    }
  }

  const updated: AppSettings = {
    ...current,
    ...partial,
    refreshIntervalSeconds: 10,
    telegramBotToken: nextToken,
    quietHours: partial.quietHours
      ? { ...current.quietHours, ...partial.quietHours }
      : current.quietHours,
  };

  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(updated, null, 2), 'utf-8');
  return updated;
}

export function getSavedSearches(): SavedSearch[] {
  ensureDataDir();
  if (!fs.existsSync(SAVED_SEARCHES_FILE)) {
    saveSavedSearches(DEFAULT_UK_SAVED_SEARCHES);
    return DEFAULT_UK_SAVED_SEARCHES;
  }
  try {
    const raw = fs.readFileSync(SAVED_SEARCHES_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return DEFAULT_UK_SAVED_SEARCHES;
  } catch {
    return DEFAULT_UK_SAVED_SEARCHES;
  }
}

export function saveSavedSearches(searches: SavedSearch[]): SavedSearch[] {
  ensureDataDir();
  fs.writeFileSync(
    SAVED_SEARCHES_FILE,
    JSON.stringify(searches, null, 2),
    'utf-8'
  );
  return searches;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  settings: Partial<AppSettings>;
  savedSearches: SavedSearch[];
  trackedStatuses: TrackedJobStatusMap;
}

export function exportUserDataBackup(): BackupPayload {
  return {
    version: 4,
    exportedAt: new Date().toISOString(),
    settings: getSanitizedClientSettings(),
    savedSearches: getSavedSearches(),
    trackedStatuses: getTrackedStatuses(),
  };
}

export function importUserDataBackup(payload: Partial<BackupPayload> & { jobStatuses?: Record<string, JobUserStatus> }): {
  restoredSearches: number;
  restoredStatuses: number;
} {
  let restoredSearches = 0;
  let restoredStatuses = 0;

  if (payload.settings) {
    const { telegramBotToken, telegramBotTokenMasked, ...safeSettings } =
      payload.settings;
    saveSettings(safeSettings);
  }

  if (Array.isArray(payload.savedSearches)) {
    saveSavedSearches(payload.savedSearches);
    restoredSearches = payload.savedSearches.length;
  }

  const incomingStatuses = payload.trackedStatuses || payload.jobStatuses;
  if (incomingStatuses && typeof incomingStatuses === 'object') {
    let map = getTrackedStatuses();
    for (const [id, st] of Object.entries(incomingStatuses)) {
      if (st && st !== 'none') {
        map = updateTrackedStatusMap(map, id, st);
        restoredStatuses++;
      }
    }
    saveTrackedStatuses(map);
  }

  return { restoredSearches, restoredStatuses };
}

export function clearAllUserData(): {
  jobs: Job[];
  trackedStatuses: TrackedJobStatusMap;
  savedSearches: SavedSearch[];
  settings: AppSettings;
} {
  saveStoredJobs(INITIAL_UK_JOBS);
  saveTrackedStatuses({});
  saveSavedSearches(DEFAULT_UK_SAVED_SEARCHES);
  saveSettings({
    ...DEFAULT_SETTINGS,
    lastCheckedAt: new Date().toISOString(),
  });
  return {
    jobs: INITIAL_UK_JOBS,
    trackedStatuses: {},
    savedSearches: DEFAULT_UK_SAVED_SEARCHES,
    settings: getSanitizedClientSettings(),
  };
}
