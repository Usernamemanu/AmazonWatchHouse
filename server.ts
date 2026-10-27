/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  loadJobs,
  saveJobs,
  loadSettings,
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
} from './server/checker';
import { sendTelegramMessage } from './server/telegram';
import { SavedSearch } from './src/types/job';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startAppServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // Initialize storage & background checker on startup
  loadJobs();
  loadSettings();
  loadSavedSearches();
  startBackgroundScheduler();

  // =========================================================================
  // API ROUTES
  // =========================================================================

  // 1. Get active jobs for Dashboard
  app.get('/api/jobs', (_req: Request, res: Response) => {
    try {
      const allJobs = loadJobs();
      const activeJobs = allJobs.filter(j => !j.isFilled);
      const settings = loadSettings();
      res.json({
        success: true,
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

  // 2. Get all jobs (including filled/expired) for History page
  app.get('/api/history', (_req: Request, res: Response) => {
    try {
      const allJobs = loadJobs();
      const settings = loadSettings();
      res.json({
        success: true,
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

  // 3. Trigger manual "Check Now"
  app.post('/api/check', async (_req: Request, res: Response) => {
    try {
      const result = await executeCheck(true);
      res.json({
        success: true,
        result,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 4. Simulate a newly discovered job (Instant test for user alerts)
  app.post('/api/simulate-job', async (_req: Request, res: Response) => {
    try {
      const newJob = await simulateNewJobPosting();
      res.json({
        success: true,
        job: newJob,
        message: `Simulated job ${newJob.id} created!`,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 5. Mark jobs as seen (removes "isNew" badge)
  app.post('/api/mark-viewed', (req: Request, res: Response) => {
    try {
      const { jobIds } = req.body;
      const allJobs = loadJobs();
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
        saveJobs(updated);
      }

      res.json({ success: true, updatedCount });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 6. Settings endpoints
  app.get('/api/settings', (_req: Request, res: Response) => {
    try {
      const settings = loadSettings();
      res.json({ success: true, settings });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/settings', (req: Request, res: Response) => {
    try {
      const incoming = req.body;
      const existing = loadSettings();
      const updated = {
        ...existing,
        ...incoming,
        checkIntervalMinutes: Math.max(5, Number(incoming.checkIntervalMinutes) || 10),
      };

      saveSettings(updated);
      startBackgroundScheduler(); // restart timer with new interval or status

      res.json({ success: true, settings: updated });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 7. Test Telegram connection
  app.post('/api/test-telegram', async (req: Request, res: Response) => {
    try {
      const { botToken, chatId } = req.body;
      if (!botToken || !chatId) {
        return res.status(400).json({
          success: false,
          error: 'Please enter both Telegram Bot Token and Chat ID to test.',
        });
      }

      const text = `🔔 *WarehouseWatch Test Notification*\n━━━━━━━━━━━━━━━━━━━\n\nYour Telegram alerts are successfully linked and ready! You will receive instant notifications when new Amazon warehouse jobs are detected.\n\n⏱️ _Tested at: ${new Date().toLocaleTimeString()}_`;
      const result = await sendTelegramMessage({ botToken, chatId }, text, 'Markdown');

      if (!result.success) {
        return res.status(400).json({ success: false, error: result.error });
      }

      res.json({ success: true, message: 'Test message sent successfully to Telegram!' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 8. Saved searches
  app.get('/api/saved-searches', (_req: Request, res: Response) => {
    try {
      const searches = loadSavedSearches();
      res.json({ success: true, searches });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/saved-searches', (req: Request, res: Response) => {
    try {
      const { name, filters, alertEnabled } = req.body;
      if (!name || !name.trim()) {
        return res.status(400).json({ success: false, error: 'Search name is required' });
      }

      const searches = loadSavedSearches();
      const newSearch: SavedSearch = {
        id: `search-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: name.trim(),
        filters: filters || {
          keyword: '',
          location: '',
          shiftType: 'all',
          minPay: 0,
          onlyNew: false,
        },
        alertEnabled: alertEnabled ?? true,
        createdAt: new Date().toISOString(),
      };

      const updated = [newSearch, ...searches];
      saveSavedSearches(updated);

      res.json({ success: true, search: newSearch, searches: updated });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.delete('/api/saved-searches/:id', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const searches = loadSavedSearches();
      const filtered = searches.filter(s => s.id !== id);
      saveSavedSearches(filtered);
      res.json({ success: true, searches: filtered });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 9. Alert events
  app.get('/api/alerts', (_req: Request, res: Response) => {
    try {
      res.json({ success: true, alerts: getRecentAlertEvents() });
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
