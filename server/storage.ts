/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import { Job, AppSettings, SavedSearch, CountryCode } from '../src/types/job';
import { COUNTRIES_CONFIG, getCountryConfig } from '../src/config/countries';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const JOBS_BY_COUNTRY_FILE = path.join(DATA_DIR, 'jobs_by_country.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings_v2.json');
const SEARCHES_FILE = path.join(DATA_DIR, 'saved_searches_v2.json');
const ALERTED_IDS_FILE = path.join(DATA_DIR, 'alerted_ids.json');

function buildInitialJobsMap(): Record<CountryCode, Job[]> {
  const map: Record<CountryCode, Job[]> = { GB: [], US: [], IN: [] };
  for (const c of COUNTRIES_CONFIG) {
    map[c.code] = c.sampleJobs.map(j => ({ ...j }));
  }
  return map;
}

function buildInitialSearches(): SavedSearch[] {
  const all: SavedSearch[] = [];
  for (const c of COUNTRIES_CONFIG) {
    all.push(...c.defaultSavedSearches.map(s => ({ ...s })));
  }
  return all;
}

const DEFAULT_HEADERS = {
  'User-Agent': 'WarehouseWatch-Bot/2.0 (Polite Job Monitor; Respects Rate Limits)',
  'Accept': 'application/json, text/plain, */*',
};

const DEFAULT_SETTINGS: AppSettings = {
  selectedCountry: 'GB',
  mockMode: true,
  sourceUrl: getCountryConfig('GB').jobsSourceUrl,
  customHeaders: { ...DEFAULT_HEADERS },
  countryEndpoints: {
    GB: {
      sourceUrl: getCountryConfig('GB').jobsSourceUrl,
      customHeaders: { ...DEFAULT_HEADERS },
    },
    US: {
      sourceUrl: getCountryConfig('US').jobsSourceUrl,
      customHeaders: { ...DEFAULT_HEADERS },
    },
    IN: {
      sourceUrl: getCountryConfig('IN').jobsSourceUrl,
      customHeaders: { ...DEFAULT_HEADERS },
    },
  },
  checkIntervalMinutes: 10,
  telegramBotToken: '',
  telegramChatId: '',
  telegramAlertsEnabled: false,
  browserPushEnabled: true,
  soundEnabled: true,
  quietHours: {
    enabled: true,
    startTime: '22:00',
    endTime: '07:00',
  },
  lastCheckedAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
  lastCheckStatus: 'success',
  autoCheckEnabled: true,
  theme: 'dark',
};

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    } catch (e) {
      console.warn('Could not create data dir, using memory', e);
    }
  }
}

let inMemoryJobsByCountry: Record<CountryCode, Job[]> = buildInitialJobsMap();
let inMemorySettings: AppSettings = { ...DEFAULT_SETTINGS };
let inMemorySearches: SavedSearch[] = buildInitialSearches();
let inMemoryAlertedIds: Set<string> = new Set();

export function loadAllJobsByCountry(): Record<CountryCode, Job[]> {
  ensureDataDir();
  try {
    if (fs.existsSync(JOBS_BY_COUNTRY_FILE)) {
      const content = fs.readFileSync(JOBS_BY_COUNTRY_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (parsed && typeof parsed === 'object') {
        for (const c of COUNTRIES_CONFIG) {
          if (!Array.isArray(parsed[c.code]) || parsed[c.code].length === 0) {
            parsed[c.code] = c.sampleJobs.map(j => ({ ...j }));
          }
        }
        inMemoryJobsByCountry = parsed;
        return inMemoryJobsByCountry;
      }
    }
    saveAllJobsByCountry(inMemoryJobsByCountry);
    return inMemoryJobsByCountry;
  } catch (err) {
    console.error('Error loading jobs by country from disk, using fallback', err);
    return inMemoryJobsByCountry;
  }
}

export function saveAllJobsByCountry(map: Record<CountryCode, Job[]>): void {
  inMemoryJobsByCountry = map;
  ensureDataDir();
  try {
    fs.writeFileSync(JOBS_BY_COUNTRY_FILE, JSON.stringify(map, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write jobs by country to disk', err);
  }
}

export function loadJobs(countryCode?: CountryCode): Job[] {
  const all = loadAllJobsByCountry();
  const code = countryCode || loadSettings().selectedCountry || 'GB';
  return all[code] || all.GB;
}

export function saveJobs(jobs: Job[], countryCode?: CountryCode): void {
  const all = loadAllJobsByCountry();
  const code = countryCode || loadSettings().selectedCountry || 'GB';
  all[code] = jobs;
  saveAllJobsByCountry(all);
}

export function loadSettings(): AppSettings {
  ensureDataDir();
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const content = fs.readFileSync(SETTINGS_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      inMemorySettings = {
        ...DEFAULT_SETTINGS,
        ...parsed,
        countryEndpoints: {
          ...DEFAULT_SETTINGS.countryEndpoints,
          ...(parsed.countryEndpoints || {}),
        },
        quietHours: {
          ...DEFAULT_SETTINGS.quietHours,
          ...(parsed.quietHours || {}),
        },
      };
      return inMemorySettings;
    }
    saveSettings(DEFAULT_SETTINGS);
    return inMemorySettings;
  } catch (err) {
    console.error('Error loading settings from disk, using fallback', err);
    return inMemorySettings;
  }
}

/**
 * Returns settings safe for client responses (masks Telegram bot token)
 */
export function getSanitizedClientSettings(): AppSettings {
  const raw = loadSettings();
  const token = raw.telegramBotToken || '';
  const hasToken = token.trim().length > 0;
  const masked = hasToken
    ? `••••••••${token.trim().slice(-4)}`
    : '';

  return {
    ...raw,
    telegramBotToken: '', // Never expose secret token to client
    telegramBotTokenMasked: masked,
    hasTelegramToken: hasToken,
  };
}

export function saveSettings(incoming: Partial<AppSettings>): AppSettings {
  const current = loadSettings();
  const safeInterval = Math.max(5, Number(incoming.checkIntervalMinutes ?? current.checkIntervalMinutes) || 10);

  // Preserve backend telegramBotToken if client sent masked or empty string without explicit clear
  let nextToken = current.telegramBotToken || '';
  if (typeof incoming.telegramBotToken === 'string') {
    const trimmed = incoming.telegramBotToken.trim();
    if (trimmed === '__CLEAR__') {
      nextToken = '';
    } else if (trimmed.length > 0 && !trimmed.startsWith('••••')) {
      nextToken = trimmed;
    }
  }

  const nextCountry: CountryCode = (incoming.selectedCountry as CountryCode) || current.selectedCountry || 'GB';
  const nextEndpoints = {
    ...current.countryEndpoints,
    ...(incoming.countryEndpoints || {}),
  };

  inMemorySettings = {
    ...current,
    ...incoming,
    selectedCountry: nextCountry,
    countryEndpoints: nextEndpoints,
    sourceUrl: nextEndpoints[nextCountry]?.sourceUrl || current.sourceUrl,
    customHeaders: nextEndpoints[nextCountry]?.customHeaders || current.customHeaders,
    checkIntervalMinutes: safeInterval,
    telegramBotToken: nextToken,
  };

  ensureDataDir();
  try {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(inMemorySettings, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write settings to disk', err);
  }
  return inMemorySettings;
}

export function loadSavedSearches(countryCode?: CountryCode): SavedSearch[] {
  ensureDataDir();
  try {
    if (fs.existsSync(SEARCHES_FILE)) {
      const content = fs.readFileSync(SEARCHES_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        inMemorySearches = parsed;
      }
    } else {
      saveSavedSearches(inMemorySearches);
    }
  } catch (err) {
    console.error('Error loading saved searches from disk', err);
  }
  if (countryCode) {
    return inMemorySearches.filter(s => (s.countryCode || 'GB') === countryCode);
  }
  return inMemorySearches;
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

export function loadAlertedJobIds(): Set<string> {
  ensureDataDir();
  try {
    if (fs.existsSync(ALERTED_IDS_FILE)) {
      const arr = JSON.parse(fs.readFileSync(ALERTED_IDS_FILE, 'utf-8'));
      if (Array.isArray(arr)) {
        inMemoryAlertedIds = new Set(arr);
      }
    }
  } catch {
    // fallback to inMemoryAlertedIds
  }
  return inMemoryAlertedIds;
}

export function recordAlertedJobIds(ids: string[]): void {
  const set = loadAlertedJobIds();
  for (const id of ids) {
    set.add(id);
  }
  inMemoryAlertedIds = set;
  ensureDataDir();
  try {
    fs.writeFileSync(ALERTED_IDS_FILE, JSON.stringify(Array.from(set)), 'utf-8');
  } catch {
    // ignore disk error
  }
}
