/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Job } from '../src/types/job';

export interface TelegramConfig {
  botToken: string;
  chatId: string;
}

export async function sendTelegramMessage(
  config: TelegramConfig,
  text: string,
  parseMode: 'Markdown' | 'HTML' = 'Markdown'
): Promise<{ success: boolean; error?: string }> {
  if (!config.botToken || !config.chatId) {
    return { success: false, error: 'Telegram Bot Token or Chat ID not configured.' };
  }

  const cleanToken = config.botToken.trim();
  const cleanChatId = config.chatId.trim();

  const url = `https://api.telegram.org/bot${cleanToken}/sendMessage`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: cleanChatId,
        text,
        parse_mode: parseMode,
        disable_web_page_preview: false,
      }),
    });

    const data = await res.json() as any;

    if (!res.ok || !data.ok) {
      const errMsg = data.description || `HTTP ${res.status}: ${res.statusText}`;
      console.error('[Telegram Alert Error]', errMsg);
      return { success: false, error: errMsg };
    }

    return { success: true };
  } catch (err: any) {
    console.error('[Telegram Network Error]', err);
    return { success: false, error: err?.message || 'Failed to connect to Telegram API' };
  }
}

export async function sendJobAlertToTelegram(
  config: TelegramConfig,
  jobs: Job[],
  matchedSearchName?: string
): Promise<{ success: boolean; error?: string }> {
  if (jobs.length === 0) return { success: true };

  const countStr = jobs.length === 1 ? '1 New Amazon Job Found!' : `${jobs.length} New Amazon Jobs Found!`;
  const searchNote = matchedSearchName ? `🎯 *Matched Saved Search:* _${matchedSearchName}_\n` : '';

  let message = `📦 *WarehouseWatch Alert*\n${countStr}\n${searchNote}━━━━━━━━━━━━━━━━━━━\n\n`;

  // Format first 5 jobs nicely so we don't exceed Telegram message size
  const displayJobs = jobs.slice(0, 5);
  for (const job of displayJobs) {
    message += `🏷️ *${escapeMarkdown(job.title)}*\n`;
    message += `📍 Location: ${escapeMarkdown(job.location)}\n`;
    if (job.warehouseCode) {
      message += `🏢 Facility: \`${job.warehouseCode}\`\n`;
    }
    message += `💰 Pay: *${escapeMarkdown(job.pay)}*\n`;
    message += `⏰ Shift: ${job.shiftType.toUpperCase()}\n`;
    if (job.scheduleSummary) {
      message += `📅 Hours: ${escapeMarkdown(job.scheduleSummary)}\n`;
    }
    message += `🔗 [Apply Now on Amazon](${job.url})\n\n`;
  }

  if (jobs.length > 5) {
    message += `_...plus ${jobs.length - 5} more new job listings in WarehouseWatch dashboard._\n`;
  }

  message += `⏱️ _Detected at ${new Date().toLocaleTimeString()}_`;

  return sendTelegramMessage(config, message, 'Markdown');
}

function escapeMarkdown(text: string): string {
  if (!text) return '';
  return text.replace(/([_*\[\]()~`>#+=|{}.!-])/g, '\\$1');
}
