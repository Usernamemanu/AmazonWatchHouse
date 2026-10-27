/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Job, CheckResult } from '../src/types/job';
import { loadJobs, saveJobs, loadSettings, saveSettings, loadSavedSearches } from './storage';
import { mapJobsResponse } from '../src/utils/jobMapper';
import { generateRandomMockJob } from './mockJobs';
import { sendJobAlertToTelegram } from './telegram';
import { findMatchingAlertJobs } from '../src/utils/filterJobs';

let checkIntervalHandle: NodeJS.Timeout | null = null;
let isCheckRunning = false;

// Store recent alerts in memory for client notifications
let recentAlertEvents: Array<{
  id: string;
  timestamp: string;
  count: number;
  jobs: Job[];
  message: string;
}> = [];

export function getRecentAlertEvents() {
  return recentAlertEvents;
}

export function clearAlertEvents() {
  recentAlertEvents = [];
}

/**
 * Runs a single check pass against either Mock feed or live External endpoint
 */
export async function executeCheck(forcedManual = false): Promise<CheckResult> {
  if (isCheckRunning) {
    console.log('[Checker] Check already in progress, skipping overlapping run.');
    const existing = loadJobs();
    return {
      timestamp: new Date().toISOString(),
      totalJobs: existing.length,
      activeJobsCount: existing.filter(j => !j.isFilled).length,
      filledJobsCount: existing.filter(j => j.isFilled).length,
      newJobsCount: 0,
      newJobs: [],
      source: loadSettings().mockMode ? 'mock' : 'live',
    };
  }

  isCheckRunning = true;
  const settings = loadSettings();
  const currentJobs = loadJobs();
  const existingJobMap = new Map<string, Job>(currentJobs.map(j => [j.id, j]));

  let incomingJobs: Job[] = [];
  let fetchError: string | null = null;

  try {
    if (settings.mockMode) {
      // In mock mode, we use the active stored jobs (and any generated jobs)
      console.log('[Checker] Running in MOCK DATA mode');
      incomingJobs = currentJobs.filter(j => !j.isFilled);
    } else {
      // Live external endpoint fetch
      console.log(`[Checker] Fetching live jobs from: ${settings.sourceUrl}`);
      const headers: Record<string, string> = {
        'User-Agent': 'WarehouseWatch-Bot/1.0 (Polite Amazon Fulfillment Job Monitor; Mozilla/5.0 compatible)',
        'Accept': 'application/json, text/plain, */*',
        ...(settings.customHeaders || {}),
      };

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 18000); // 18s timeout

      const response = await fetch(settings.sourceUrl, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`External source returned HTTP ${response.status}: ${response.statusText}`);
      }

      const rawJson = await response.json();
      incomingJobs = mapJobsResponse(rawJson);

      if (incomingJobs.length === 0) {
        console.warn('[Checker] Live endpoint returned 0 mapped jobs. Check JSON mapping configuration.');
      }
    }
  } catch (err: any) {
    fetchError = err?.name === 'AbortError' ? 'Request timed out after 18 seconds' : (err?.message || 'Failed to fetch jobs endpoint');
    console.error('[Checker Error]', fetchError);
  }

  const nowIso = new Date().toISOString();
  const newJobsFound: Job[] = [];
  const updatedAllJobs: Job[] = [];

  if (!fetchError && incomingJobs.length > 0) {
    const incomingIds = new Set(incomingJobs.map(j => j.id));

    // Process incoming jobs
    for (const job of incomingJobs) {
      if (!existingJobMap.has(job.id)) {
        // Completely new job never seen before!
        const brandNewJob: Job = {
          ...job,
          dateFound: nowIso,
          lastSeen: nowIso,
          isNew: true,
          isFilled: false,
        };
        newJobsFound.push(brandNewJob);
        updatedAllJobs.push(brandNewJob);
      } else {
        // Known job - update lastSeen and keep existing dateFound
        const existing = existingJobMap.get(job.id)!;
        updatedAllJobs.push({
          ...existing,
          ...job,
          dateFound: existing.dateFound,
          lastSeen: nowIso,
          isFilled: false,
          isNew: existing.isNew ?? false,
        });
      }
    }

    // Process existing jobs that disappeared from feed (mark as filled/removed)
    for (const [id, oldJob] of existingJobMap.entries()) {
      if (!incomingIds.has(id)) {
        updatedAllJobs.push({
          ...oldJob,
          isFilled: true,
          isNew: false,
        });
      }
    }

    // Save to storage
    saveJobs(updatedAllJobs);
  } else {
    // If error occurred, keep existing jobs as they were
    updatedAllJobs.push(...currentJobs);
  }

  // Handle Alerts if new jobs were found
  if (newJobsFound.length > 0) {
    const savedSearches = loadSavedSearches();
    const matchingAlerts = findMatchingAlertJobs(newJobsFound, savedSearches);

    // Save alert event for frontend banner/sound
    const alertMessage = matchingAlerts.length > 0
      ? `🚨 ${newJobsFound.length} new Amazon job(s) found! Matches saved search: "${matchingAlerts[0].matchedSearchName}"`
      : `📦 ${newJobsFound.length} new Amazon job(s) detected!`;

    recentAlertEvents.unshift({
      id: `alert-${Date.now()}`,
      timestamp: nowIso,
      count: newJobsFound.length,
      jobs: newJobsFound,
      message: alertMessage,
    });
    if (recentAlertEvents.length > 20) {
      recentAlertEvents = recentAlertEvents.slice(0, 20);
    }

    // Telegram Notification
    if (settings.telegramAlertsEnabled && settings.telegramBotToken && settings.telegramChatId) {
      console.log(`[Checker] Dispatching Telegram alert for ${newJobsFound.length} jobs`);
      sendJobAlertToTelegram(
        { botToken: settings.telegramBotToken, chatId: settings.telegramChatId },
        newJobsFound,
        matchingAlerts.length > 0 ? matchingAlerts[0].matchedSearchName : undefined
      ).catch(e => console.error('[Checker] Telegram dispatch failed', e));
    }
  }

  // Update Settings Status
  const updatedSettings = {
    ...settings,
    lastCheckedAt: nowIso,
    lastCheckStatus: fetchError ? ('error' as const) : ('success' as const),
    lastCheckError: fetchError || undefined,
  };
  saveSettings(updatedSettings);

  isCheckRunning = false;

  const activeCount = updatedAllJobs.filter(j => !j.isFilled).length;
  const filledCount = updatedAllJobs.filter(j => j.isFilled).length;

  return {
    timestamp: nowIso,
    totalJobs: updatedAllJobs.length,
    activeJobsCount: activeCount,
    filledJobsCount: filledCount,
    newJobsCount: newJobsFound.length,
    newJobs: newJobsFound,
    source: settings.mockMode ? 'mock' : 'live',
  };
}

/**
 * Simulates a newly posted job for interactive testing of alerts, audio chime, and badges
 */
export async function simulateNewJobPosting(): Promise<Job> {
  const newJob = generateRandomMockJob();
  const currentJobs = loadJobs();
  const settings = loadSettings();
  const savedSearches = loadSavedSearches();

  const updatedJobs = [newJob, ...currentJobs];
  saveJobs(updatedJobs);

  const matchingAlerts = findMatchingAlertJobs([newJob], savedSearches);
  const alertMessage = matchingAlerts.length > 0
    ? `🚨 New Amazon job matched: "${matchingAlerts[0].matchedSearchName}" - ${newJob.title} (${newJob.warehouseCode})`
    : `📦 New Amazon listing: ${newJob.title} (${newJob.location})`;

  recentAlertEvents.unshift({
    id: `alert-${Date.now()}`,
    timestamp: new Date().toISOString(),
    count: 1,
    jobs: [newJob],
    message: alertMessage,
  });

  // Telegram alert if configured
  if (settings.telegramAlertsEnabled && settings.telegramBotToken && settings.telegramChatId) {
    sendJobAlertToTelegram(
      { botToken: settings.telegramBotToken, chatId: settings.telegramChatId },
      [newJob],
      matchingAlerts.length > 0 ? matchingAlerts[0].matchedSearchName : 'Simulated Test Search'
    ).catch(e => console.error('Telegram simulate alert failed', e));
  }

  return newJob;
}

/**
 * Initializes and restarts the polite background checking interval (minimum 5 mins)
 */
export function startBackgroundScheduler(): void {
  if (checkIntervalHandle) {
    clearInterval(checkIntervalHandle);
    checkIntervalHandle = null;
  }

  const settings = loadSettings();
  if (!settings.autoCheckEnabled) {
    console.log('[Checker] Auto-check disabled in settings.');
    return;
  }

  // Min interval 5 mins (300,000 ms), default 10 mins (600,000 ms)
  const intervalMinutes = Math.max(5, settings.checkIntervalMinutes || 10);
  const intervalMs = intervalMinutes * 60 * 1000;

  console.log(`[Checker] Initialized polite background monitor every ${intervalMinutes} minutes (${intervalMs / 1000}s).`);

  checkIntervalHandle = setInterval(() => {
    console.log(`[Checker] Periodic check triggered (${intervalMinutes}m interval)`);
    executeCheck(false).catch(err => console.error('[Checker interval error]', err));
  }, intervalMs);
}
