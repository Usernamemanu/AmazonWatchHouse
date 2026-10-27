/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  loadAllJobsByCountry,
  loadJobs,
  saveJobs,
  loadSettings,
  getSanitizedClientSettings,
  saveSettings,
  loadSavedSearches,
  saveSavedSearches,
} from './server/storage';
import {
  executeCheck,
  simulateNewJobPosting,
  startBackgroundScheduler,
  getRecentAlertEvents,
  clearAlertEvents,
  testEndpointConnection,
} from './server/checker';
import { sendTelegramMessage } from './server/telegram';
import { CountryCode, SavedSearch, JobUserStatus } from './src/types/job';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveCountry(req: Request): CountryCode {
  const q = (req.query.country || req.body?.country || req.body?.countryCode) as string | undefined;
  if (q === 'GB' || q === 'US' || q === 'IN') {
    return q;
  }
  return loadSettings().selectedCountry || 'GB';
}

async function startAppServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '2mb' }));

  // Initialize storage & background checker on startup
  loadAllJobsByCountry();
  loadSettings();
  loadSavedSearches();
  startBackgroundScheduler();

  // =========================================================================
  // API ROUTES
  // =========================================================================

  // 1. Get active jobs for Dashboard (filtered by country)
  app.get('/api/jobs', (req: Request, res: Response) => {
    try {
      const country = resolveCountry(req);
      const allJobs = loadJobs(country);
      const activeJobs = allJobs.filter(j => !j.isFilled);
      const settings = getSanitizedClientSettings();
      res.json({
        success: true,
        countryCode: country,
        jobs: activeJobs,
        totalActive: activeJobs.length,
        totalHistorical: allJobs.length,
        lastCheckedAt: settings.lastCheckedAt,
        lastCheckStatus: settings.lastCheckStatus,
        lastCheckError: settings.lastCheckError,
        mockMode: settings.mockMode,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 2. Get all jobs (including filled/expired) for History Archive
  app.get('/api/history', (req: Request, res: Response) => {
    try {
      const country = resolveCountry(req);
      const allJobs = loadJobs(country);
      const settings = getSanitizedClientSettings();
      res.json({
        success: true,
        countryCode: country,
        jobs: allJobs,
        total: allJobs.length,
        activeCount: allJobs.filter(j => !j.isFilled).length,
        filledCount: allJobs.filter(j => j.isFilled).length,
        lastCheckedAt: settings.lastCheckedAt,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 3. Update job userStatus ('none' | 'favourite' | 'applied' | 'not_interested')
  app.post('/api/jobs/:id/status', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const country = resolveCountry(req);
      const status = (req.body.status || 'none') as JobUserStatus;
      const jobs = loadJobs(country);
      const updated = jobs.map(j => (j.id === id ? { ...j, userStatus: status } : j));
      saveJobs(updated, country);
      res.json({
        success: true,
        jobs: updated.filter(j => !j.isFilled),
        allJobs: updated,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 4. Trigger manual "Check Now"
  app.post('/api/check', async (req: Request, res: Response) => {
    try {
      const country = resolveCountry(req);
      const result = await executeCheck(true, country);
      res.json({
        success: true,
        result,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 5. Simulate a newly discovered job (Demo Mode only)
  app.post('/api/simulate-job', async (req: Request, res: Response) => {
    try {
      const country = resolveCountry(req);
      const newJob = await simulateNewJobPosting(country);
      res.json({
        success: true,
        job: newJob,
        message: `Simulated ${country} job ${newJob.id} created!`,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 6. Mark jobs as viewed (removes "isNew" badge for that country)
  app.post('/api/mark-viewed', (req: Request, res: Response) => {
    try {
      const country = resolveCountry(req);
      const { jobIds } = req.body;
      const allJobs = loadJobs(country);
      let updatedCount = 0;

      const updated = allJobs.map(j => {
        if (!jobIds || jobIds.includes(j.id)) {
          if (j.isNew) {
            updatedCount++;
            return { ...j, isNew: false };
          }
        }
        return j;
      });

      if (updatedCount > 0) {
        saveJobs(updated, country);
      }

      res.json({ success: true, updatedCount });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 7. Settings endpoints (Telegram bot token is always masked in responses)
  app.get('/api/settings', (_req: Request, res: Response) => {
    try {
      const settings = getSanitizedClientSettings();
      res.json({ success: true, settings });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/settings', (req: Request, res: Response) => {
    try {
      const incoming = req.body;
      saveSettings(incoming);
      startBackgroundScheduler();
      res.json({ success: true, settings: getSanitizedClientSettings() });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 8. Test country JSON endpoint connection and mapping
  app.post('/api/test-endpoint', async (req: Request, res: Response) => {
    try {
      const country = resolveCountry(req);
      const { sourceUrl, customHeaders } = req.body;
      if (!sourceUrl) {
        return res.status(400).json({ success: false, error: 'Endpoint URL is required' });
      }
      const testResult = await testEndpointConnection(country, sourceUrl, customHeaders || {});
      res.json({ success: true, testResult });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 9. Test Telegram connection (uses stored backend token if input is masked/omitted)
  app.post('/api/test-telegram', async (req: Request, res: Response) => {
    try {
      const stored = loadSettings();
      const rawInputToken = (req.body.botToken || '').trim();
      const effectiveToken =
        rawInputToken && !rawInputToken.startsWith('••••')
          ? rawInputToken
          : stored.telegramBotToken || '';
      const chatId = (req.body.chatId || stored.telegramChatId || '').trim();

      if (!effectiveToken || !chatId) {
        return res.status(400).json({
          success: false,
          error: 'Please enter both a Telegram Bot Token and Chat ID to test.',
        });
      }

      const text = `🔔 *WarehouseWatch Test Notification*\n━━━━━━━━━━━━━━━━━━━\n\nYour Telegram alerts are linked and ready for *${stored.selectedCountry}* warehouse listings!\n\n⏱️ _Tested at: ${new Date().toLocaleTimeString()}_`;
      const result = await sendTelegramMessage({ botToken: effectiveToken, chatId }, text, 'Markdown');

      if (!result.success) {
        return res.status(400).json({ success: false, error: result.error });
      }

      res.json({ success: true, message: 'Test message sent to Telegram!' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 10. Saved searches (per country)
  app.get('/api/saved-searches', (req: Request, res: Response) => {
    try {
      const country = req.query.country as CountryCode | undefined;
      const searches = loadSavedSearches(country);
      res.json({ success: true, searches });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/saved-searches', (req: Request, res: Response) => {
    try {
      const country = resolveCountry(req);
      const { name, filters, alertEnabled, channels, priority, quietHours } = req.body;
      if (!name || !name.trim()) {
        return res.status(400).json({ success: false, error: 'Search name is required' });
      }

      const allSearches = loadSavedSearches();
      const newSearch: SavedSearch = {
        id: `search-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        countryCode: country,
        name: name.trim(),
        filters: filters || {
          keyword: '',
          location: '',
          shiftType: 'all',
          minPay: 0,
          onlyNew: false,
        },
        alertEnabled: alertEnabled ?? true,
        channels: Array.isArray(channels) && channels.length > 0 ? channels : ['in_app', 'browser_push'],
        priority: priority === 'daily_digest' ? 'daily_digest' : 'instant',
        quietHours: quietHours || { enabled: true, startTime: '22:00', endTime: '07:00' },
        createdAt: new Date().toISOString(),
      };

      const updatedAll = [newSearch, ...allSearches];
      saveSavedSearches(updatedAll);

      res.json({
        success: true,
        search: newSearch,
        searches: updatedAll.filter(s => s.countryCode === country),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.patch('/api/saved-searches/:id', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const country = resolveCountry(req);
      const allSearches = loadSavedSearches();
      const updatedAll = allSearches.map(s => (s.id === id ? { ...s, ...req.body } : s));
      saveSavedSearches(updatedAll);
      res.json({
        success: true,
        searches: updatedAll.filter(s => s.countryCode === country),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.delete('/api/saved-searches/:id', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const country = resolveCountry(req);
      const allSearches = loadSavedSearches();
      const filteredAll = allSearches.filter(s => s.id !== id);
      saveSavedSearches(filteredAll);
      res.json({
        success: true,
        searches: filteredAll.filter(s => s.countryCode === country),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 11. Backup Export & Import (Settings + Saved Searches as JSON)
  app.get('/api/backup', (_req: Request, res: Response) => {
    try {
      const settings = getSanitizedClientSettings();
      const savedSearches = loadSavedSearches();
      res.json({
        success: true,
        backup: {
          version: '2.0',
          exportedAt: new Date().toISOString(),
          settings,
          savedSearches,
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/backup/restore', (req: Request, res: Response) => {
    try {
      const { settings, savedSearches } = req.body;
      if (settings && typeof settings === 'object') {
        saveSettings(settings);
      }
      if (Array.isArray(savedSearches)) {
        saveSavedSearches(savedSearches);
      }
      startBackgroundScheduler();
      res.json({
        success: true,
        settings: getSanitizedClientSettings(),
        searches: loadSavedSearches(loadSettings().selectedCountry),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 12. Alert events
  app.get('/api/alerts', (req: Request, res: Response) => {
    try {
      const country = req.query.country as CountryCode | undefined;
      res.json({ success: true, alerts: getRecentAlertEvents(country) });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/alerts/clear', (_req: Request, res: Response) => {
    try {
      clearAlertEvents();
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // =========================================================================
  // FRONTEND INTEGRATION (Vite in Dev, Static in Prod)
  // =========================================================================
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 WarehouseWatch server running at http://localhost:${PORT}`);
  });
}

startAppServer().catch(err => {
  console.error('Fatal: Failed to start WarehouseWatch server:', err);
  process.exit(1);
});
