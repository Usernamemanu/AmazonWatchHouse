/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  CheckResult,
  Job,
  SavedSearch,
} from '../src/types/job';
import {
  filterJobs,
  filterUnalertedJobs,
  isWithinQuietHours,
} from '../src/utils/filterJobs';
import {
  getSavedSearches,
  getSettings,
  getStoredJobs,
  saveSettings,
  saveStoredJobs,
} from './storage';
import { generateSimulatedUkJob } from '../src/config/ukData';

/**
 * Sends a Telegram notification when new UK jobs match saved searches
 */
export async function sendTelegramAlert(
  botToken: string,
  chatId: string,
  jobs: Job[],
  matchedSearchNames: string[]
): Promise<{ ok: boolean; error?: string }> {
  if (!botToken || !chatId || jobs.length === 0) {
    return { ok: false, error: 'Missing bot token, chat ID, or jobs' };
  }

  try {
    const searchSummary =
      matchedSearchNames.length > 0
        ? `Matched Saved Searches: *${matchedSearchNames.join(', ')}*\n\n`
        : '';

    const jobLines = jobs
      .slice(0, 5)
      .map(
        (j) =>
          `🟠 *${j.title}*\n📍 ${j.location} (${j.site})${
            j.postalCode ? ` • ${j.postalCode}` : ''
          }\n💷 *${j.pay}* • ${j.type.toUpperCase()}\n🔗 [Apply on Amazon UK Jobs](${
            j.url
          })`
      )
      .join('\n\n');

    const extraCount =
      jobs.length > 5
        ? `\n\n_...and ${jobs.length - 5} more new UK job(s)._`
        : '';

    const text = `🚨 *WarehouseWatch UK Alert: ${jobs.length} New Job(s) Found!*\n\n${searchSummary}${jobLines}${extraCount}`;

    const telegramUrl = `https://api.telegram.org/bot${botToken.trim()}/sendMessage`;
    const response = await fetch(telegramUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId.trim(),
        text,
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
      }),
    });

    if (!response.ok) {
      const errData = await response.text();
      return { ok: false, error: `Telegram API ${response.status}: ${errData}` };
    }

    return { ok: true };
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || 'Failed to send Telegram alert',
    };
  }
}

/**
 * Runs a job check cycle, compares job IDs against stored jobs, flags new jobs,
 * and triggers optional Telegram alerts when new jobs match saved searches.
 */
export async function performJobCheck(options?: {
  simulateNewJob?: boolean;
}): Promise<CheckResult> {
  const settings = getSettings();
  const storedJobs = getStoredJobs();
  const nowIso = new Date().toISOString();

  let incomingJobs: Job[] = [...storedJobs];

  if (options?.simulateNewJob && settings.mockMode) {
    const simJob = generateSimulatedUkJob();
    incomingJobs = [simJob, ...incomingJobs];
  }

  const storedById = new Map<string, Job>();
  for (const job of storedJobs) {
    storedById.set(job.id, job);
  }

  const newlyDiscoveredJobs: Job[] = [];
  const updatedJobsList: Job[] = [];

  for (const incoming of incomingJobs) {
    const existing = storedById.get(incoming.id);
    if (!existing) {
      const brandNewJob: Job = {
        ...incoming,
        dateFound: incoming.dateFound || nowIso,
        isNew: true,
      };
      newlyDiscoveredJobs.push(brandNewJob);
      updatedJobsList.push(brandNewJob);
    } else {
      updatedJobsList.push({
        ...existing,
        ...incoming,
        dateFound: existing.dateFound,
        isNew: existing.isNew ?? false,
        isManualImport: existing.isManualImport,
      });
    }
  }

  updatedJobsList.sort(
    (a, b) => new Date(b.dateFound).getTime() - new Date(a.dateFound).getTime()
  );

  saveStoredJobs(updatedJobsList);
  saveSettings({ lastCheckedAt: nowIso });

  // Send Telegram alert if enabled and not in quiet hours
  if (
    newlyDiscoveredJobs.length > 0 &&
    settings.telegramAlertsEnabled &&
    settings.telegramBotToken &&
    settings.telegramChatId &&
    !isWithinQuietHours(settings.quietHours)
  ) {
    const savedSearches: SavedSearch[] = getSavedSearches().filter(
      (s) => s.alertEnabled && s.channels?.includes('telegram')
    );

    if (savedSearches.length > 0) {
      const matchedSearchNames: string[] = [];
      const matchedJobsMap = new Map<string, Job>();

      for (const search of savedSearches) {
        if (isWithinQuietHours(search.quietHours)) continue;
        const unalerted = filterUnalertedJobs(newlyDiscoveredJobs, []);
        const matches = filterJobs(unalerted, search.filters);
        if (matches.length > 0) {
          matchedSearchNames.push(search.name);
          matches.forEach((m) => matchedJobsMap.set(m.id, m));
        }
      }

      if (matchedJobsMap.size > 0) {
        await sendTelegramAlert(
          settings.telegramBotToken,
          settings.telegramChatId,
          Array.from(matchedJobsMap.values()),
          matchedSearchNames
        );
      }
    }
  }

  return {
    timestamp: nowIso,
    totalJobs: updatedJobsList.length,
    newJobsCount: newlyDiscoveredJobs.length,
    newJobs: newlyDiscoveredJobs,
    allActiveJobs: updatedJobsList,
  };
}
