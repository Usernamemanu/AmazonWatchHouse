/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import {
  addBulkManualJobsToStorage,
  addManualJobToStorage,
  clearAllUserData,
  exportUserDataBackup,
  getSanitizedClientSettings,
  getSavedSearches,
  getSettings,
  getStoredJobs,
  getTrackedStatuses,
  importUserDataBackup,
  saveSavedSearches,
  saveSettings,
  saveStoredJobs,
  updateJobUserStatus,
} from './server/storage';
import {
  performJobCheck,
  sendTelegramAlert,
} from './server/checker';
import { INITIAL_UK_JOBS } from './src/config/ukData';
import {
  BulkManualImportInput,
  JobUserStatus,
  ManualImportInput,
  SavedSearch,
  UkLocationSuggestion,
} from './src/types/job';
import {
  getUkLocationSuggestions,
  resolveUkLocationCoordinates,
} from './src/utils/filterJobs';

const PORT = 3000;

/**
 * Server-side UK Geocoder:
 * Resolves full postcodes, outcodes (e.g. RM18, SO14), or UK town names
 * using our built-in UK gazetteer + free postcodes.io API.
 */
async function geocodeUkQuery(query: string): Promise<{
  suggestions: UkLocationSuggestion[];
  resolved: UkLocationSuggestion | null;
}> {
  const trimmed = (query || '').trim();
  if (!trimmed) {
    return { suggestions: getUkLocationSuggestions(''), resolved: null };
  }

  const localSuggestions = getUkLocationSuggestions(trimmed);
  const localResolved = resolveUkLocationCoordinates(trimmed);

  const postcodeRegex = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d?[A-Z]{0,2}$/i;
  if (postcodeRegex.test(trimmed)) {
    const cleanCode = trimmed.replace(/\s+/g, '').toUpperCase();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);

      const endpoint =
        cleanCode.length >= 5
          ? `https://api.postcodes.io/postcodes/${encodeURIComponent(cleanCode)}`
          : `https://api.postcodes.io/outcodes/${encodeURIComponent(cleanCode)}`;

      const res = await fetch(endpoint, { signal: controller.signal });
      clearTimeout(timeout);

      if (res.ok) {
        const data: any = await res.json();
        if (data?.result && typeof data.result.latitude === 'number') {
          const r = data.result;
          const townName =
            r.admin_district ||
            r.parish ||
            (Array.isArray(r.admin_district) ? r.admin_district[0] : '') ||
            trimmed.toUpperCase();
          const countyName = r.region || r.country || 'United Kingdom';
          const codeDisplay = r.postcode || r.outcode || trimmed.toUpperCase();

          const apiMatch: UkLocationSuggestion = {
            label: `${townName} (${codeDisplay})`,
            postcodeOrArea: codeDisplay,
            town: townName,
            county: countyName,
            lat: r.latitude,
            lng: r.longitude,
          };

          const merged = [
            apiMatch,
            ...localSuggestions.filter(
              (s) =>
                s.postcodeOrArea.toUpperCase() !== codeDisplay.toUpperCase()
            ),
          ].slice(0, 8);

          return {
            suggestions: merged,
            resolved: apiMatch,
          };
        }
      }
    } catch {
      // Fall back to local gazetteer silently if offline or postcodes.io times out
    }
  }

  return {
    suggestions: localSuggestions,
    resolved: localResolved || localSuggestions[0] || null,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // 1. GET /api/geocode?q=... -> UK postcode & town geocoding + autocomplete suggestions
  app.get('/api/geocode', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const result = await geocodeUkQuery(q);
    res.json(result);
  });

  // 2. GET /api/jobs -> Returns UK warehouse jobs + lightweight trackedStatuses map + savedSearches + settings
  app.get('/api/jobs', (_req, res) => {
    const jobs = getStoredJobs();
    const trackedStatuses = getTrackedStatuses();
    const savedSearches = getSavedSearches();
    const settings = getSanitizedClientSettings();
    res.json({
      jobs,
      trackedStatuses,
      savedSearches,
      settings,
    });
  });

  // 3. PATCH /api/jobs/:id/status -> Updates lightweight trackedStatuses map ('none' | 'opened' | 'applied' | 'skip' | 'favourite')
  app.patch('/api/jobs/:id/status', (req, res) => {
    const { id } = req.params;
    const { userStatus } = req.body as { userStatus: JobUserStatus };
    const validStatuses: JobUserStatus[] = [
      'none',
      'opened',
      'applied',
      'skip',
      'favourite',
    ];
    if (!validStatuses.includes(userStatus)) {
      res.status(400).json({ error: 'Invalid userStatus value' });
      return;
    }
    const trackedStatuses = updateJobUserStatus(id, userStatus);
    res.json({ id, userStatus, trackedStatuses });
  });

  // 4. POST /api/manual-import -> Quick Add / Paste-to-Add a single job
  app.post('/api/manual-import', (req, res) => {
    const input: ManualImportInput = req.body || {};
    const { job, trackedStatuses } = addManualJobToStorage(input);
    res.json({
      job,
      jobs: getStoredJobs(),
      trackedStatuses,
    });
  });

  // 4b. POST /api/manual-import-bulk -> Bulk Add multiple job links (one per line)
  app.post('/api/manual-import-bulk', (req, res) => {
    const input: BulkManualImportInput = req.body || {};
    const { addedJobs, trackedStatuses } = addBulkManualJobsToStorage(input);
    res.json({
      addedJobs,
      addedCount: addedJobs.length,
      jobs: getStoredJobs(),
      trackedStatuses,
    });
  });

  // 5. POST /api/check -> Background 10-second check endpoint
  app.post('/api/check', async (req, res) => {
    const simulateNewJob = Boolean(req.body?.simulateNewJob);
    const result = await performJobCheck({ simulateNewJob });
    res.json({
      result,
      settings: getSanitizedClientSettings(),
    });
  });

  // 6. POST /api/simulate-job -> Injects a realistic UK Amazon warehouse job in Demo Mode
  app.post('/api/simulate-job', async (_req, res) => {
    const currentSettings = getSettings();
    if (!currentSettings.mockMode) {
      saveSettings({ mockMode: true });
    }
    const result = await performJobCheck({ simulateNewJob: true });
    res.json({
      result,
      settings: getSanitizedClientSettings(),
    });
  });

  // 7. POST /api/mark-seen -> Clears the "isNew" flag on jobs
  app.post('/api/mark-seen', (_req, res) => {
    const jobs = getStoredJobs().map((j) => ({ ...j, isNew: false }));
    saveStoredJobs(jobs);
    res.json({ success: true, jobs });
  });

  // 8. GET & PUT /api/settings -> Reads/updates simplified UK configuration
  app.get('/api/settings', (_req, res) => {
    res.json(getSanitizedClientSettings());
  });

  app.put('/api/settings', (req, res) => {
    saveSettings(req.body || {});
    res.json(getSanitizedClientSettings());
  });

  // 9. POST /api/test-telegram -> Sends a test Telegram alert
  app.post('/api/test-telegram', async (req, res) => {
    const stored = getSettings();
    const providedToken =
      typeof req.body?.telegramBotToken === 'string' &&
      req.body.telegramBotToken.trim().length > 0 &&
      !req.body.telegramBotToken.includes('••••')
        ? req.body.telegramBotToken.trim()
        : stored.telegramBotToken;

    const chatId = req.body?.telegramChatId || stored.telegramChatId;
    const sampleJob = getStoredJobs()[0] || INITIAL_UK_JOBS[0];

    const response = await sendTelegramAlert(
      providedToken || '',
      chatId || '',
      [sampleJob],
      ['Test UK Alert from WarehouseWatch Settings']
    );

    if (!response.ok) {
      res.status(400).json(response);
      return;
    }
    res.json(response);
  });

  // 10. GET / POST / DELETE /api/saved-searches -> Manages UK saved searches
  app.get('/api/saved-searches', (_req, res) => {
    res.json(getSavedSearches());
  });

  app.post('/api/saved-searches', (req, res) => {
    const current = getSavedSearches();
    const incoming: SavedSearch = {
      ...req.body,
      id: req.body.id || `uk-search-${Date.now()}`,
      channels: req.body.channels || ['in_app', 'browser_push'],
      quietHours: req.body.quietHours || {
        enabled: false,
        startTime: '22:00',
        endTime: '07:00',
      },
      createdAt: req.body.createdAt || new Date().toISOString(),
    };

    const existingIdx = current.findIndex((s) => s.id === incoming.id);
    let updated: SavedSearch[];
    if (existingIdx >= 0) {
      updated = [...current];
      updated[existingIdx] = incoming;
    } else {
      updated = [incoming, ...current];
    }

    saveSavedSearches(updated);
    res.json(updated);
  });

  app.delete('/api/saved-searches/:id', (req, res) => {
    const { id } = req.params;
    const current = getSavedSearches();
    const updated = current.filter((s) => s.id !== id);
    saveSavedSearches(updated);
    res.json(updated);
  });

  // 11. GET & POST /api/backup -> JSON backup export & import
  app.get('/api/backup', (_req, res) => {
    res.json(exportUserDataBackup());
  });

  app.post('/api/backup', (req, res) => {
    try {
      const stats = importUserDataBackup(req.body || {});
      res.json({
        success: true,
        ...stats,
        jobs: getStoredJobs(),
        trackedStatuses: getTrackedStatuses(),
        settings: getSanitizedClientSettings(),
        savedSearches: getSavedSearches(),
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: err?.message || 'Invalid backup file format',
      });
    }
  });

  // 12. POST /api/clear-data -> Clears tracked data and resets to default UK sample state
  app.post('/api/clear-data', (_req, res) => {
    const fresh = clearAllUserData();
    res.json(fresh);
  });

  // Vite middleware in development, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WarehouseWatch UK server running on http://localhost:${PORT}`);
  });
}

startServer();
