/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import { Job, AppSettings, SavedSearch } from '../src/types/job';
import { INITIAL_MOCK_JOBS } from './mockJobs';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const JOBS_FILE = path.join(DATA_DIR, 'jobs.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const SEARCHES_FILE = path.join(DATA_DIR, 'saved_searches.json');

const DEFAULT_SETTINGS: AppSettings = {
  mockMode: true,
  sourceUrl: 'https://hiring.amazon.com/api/jobs/search?locale=en-US',
  customHeaders: {
    'User-Agent': 'WarehouseWatch-Bot/1.0 (Polite Job Monitor; +https://warehousewatch.local)',
    'Accept': 'application/json, text/plain, */*'
  },
  checkIntervalMinutes: 10, // Default 10 min, minimum 5 min
  telegramBotToken: '',
  telegramChatId: '',
  telegramAlertsEnabled: false,
  browserPushEnabled: true,
  soundEnabled: true,
  lastCheckedAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(), // 3 mins ago
  lastCheckStatus: 'success',
  autoCheckEnabled: true,
};

const DEFAULT_SAVED_SEARCHES: SavedSearch[] = [
  {
    id: 'search-inland-ca',
    name: 'High Pay CA Fulfilment ($21+)',
    filters: {
      keyword: 'ONT8',
      location: 'California',
      shiftType: 'all',
      minPay: 21,
      onlyNew: false,
    },
    alertEnabled: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    id: 'search-night-shifts',
    name: 'Night Shifts / Robotics',
    filters: {
      keyword: 'Night',
      location: '',
      shiftType: 'full-time',
      minPay: 20,
      onlyNew: false,
    },
    alertEnabled: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
  }
];

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    } catch (e) {
      console.warn('Could not create data dir, using memory', e);
    }
  }
}

// In-memory fallbacks
let inMemoryJobs: Job[] = [...INITIAL_MOCK_JOBS];
let inMemorySettings: AppSettings = { ...DEFAULT_SETTINGS };
let inMemorySearches: SavedSearch[] = [...DEFAULT_SAVED_SEARCHES];

export function loadJobs(): Job[] {
  ensureDataDir();
  try {
    if (fs.existsSync(JOBS_FILE)) {
      const content = fs.readFileSync(JOBS_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed) && parsed.length > 0) {
        inMemoryJobs = parsed;
        return inMemoryJobs;
      }
    }
    // Seed initial mock jobs
    saveJobs(INITIAL_MOCK_JOBS);
    return inMemoryJobs;
  } catch (err) {
    console.error('Error loading jobs from disk, using fallback', err);
    return inMemoryJobs;
  }
}

export function saveJobs(jobs: Job[]): void {
  inMemoryJobs = jobs;
  ensureDataDir();
  try {
    fs.writeFileSync(JOBS_FILE, JSON.stringify(jobs, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write jobs to disk', err);
  }
}

export function loadSettings(): AppSettings {
  ensureDataDir();
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const content = fs.readFileSync(SETTINGS_FILE, 'utf-8');
      inMemorySettings = { ...DEFAULT_SETTINGS, ...JSON.parse(content) };
      return inMemorySettings;
    }
    saveSettings(DEFAULT_SETTINGS);
    return inMemorySettings;
  } catch (err) {
    console.error('Error loading settings from disk, using fallback', err);
    return inMemorySettings;
  }
}

export function saveSettings(settings: AppSettings): void {
  // Enforce minimum 5 minutes interval as mandated by requirements
  const safeInterval = Math.max(5, Number(settings.checkIntervalMinutes) || 10);
  inMemorySettings = { ...settings, checkIntervalMinutes: safeInterval };
  ensureDataDir();
  try {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(inMemorySettings, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write settings to disk', err);
  }
}

export function loadSavedSearches(): SavedSearch[] {
  ensureDataDir();
  try {
    if (fs.existsSync(SEARCHES_FILE)) {
      const content = fs.readFileSync(SEARCHES_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        inMemorySearches = parsed;
        return inMemorySearches;
      }
    }
    saveSavedSearches(DEFAULT_SAVED_SEARCHES);
    return inMemorySearches;
  } catch (err) {
    console.error('Error loading saved searches from disk', err);
    return inMemorySearches;
  }
}

export function saveSavedSearches(searches: SavedSearch[]): void {
  inMemorySearches = searches;
  ensureDataDir();
  try {
    fs.writeFileSync(SEARCHES_FILE, JSON.stringify(searches, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write saved searches to disk', err);
  }
}
