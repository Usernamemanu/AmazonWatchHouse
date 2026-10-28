/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Database,
  Download,
  MapPin,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppSettings } from '../types/job';

interface SettingsViewProps {
  settings: AppSettings;
  onSaveSettings: (updated: Partial<AppSettings>) => Promise<void>;
  onApplyDefaultPostcode: (postcode: string) => void;
  onExportBackup: () => Promise<void>;
  onImportBackup: (file: File) => Promise<void>;
  onClearData: () => Promise<void>;
  onSimulateJob: () => Promise<void>;
  onClose: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  onApplyDefaultPostcode,
  onExportBackup,
  onImportBackup,
  onClearData,
  onSimulateJob,
  onClose,
}) => {
  const [defaultPostcode, setDefaultPostcode] = useState(
    settings.defaultPostcode || 'RM18'
  );
  const [telegramBotToken, setTelegramBotToken] = useState('');
  const [telegramChatId, setTelegramChatId] = useState(
    settings.telegramChatId || ''
  );
  const [quietEnabled, setQuietEnabled] = useState(
    Boolean(settings.quietHours?.enabled)
  );
  const [quietStart, setQuietStart] = useState(
    settings.quietHours?.startTime || '22:00'
  );
  const [quietEnd, setQuietEnd] = useState(
    settings.quietHours?.endTime || '07:00'
  );

  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isTestingTelegram, setIsTestingTelegram] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = defaultPostcode.trim() || 'RM18';
    await onSaveSettings({ defaultPostcode: clean });
    onApplyDefaultPostcode(clean);
    showStatus('success', `Default UK location saved (${clean}).`);
  };

  const handleToggleBrowserNotifications = async (enable: boolean) => {
    if (
      enable &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore permission prompt error
      }
    }
    await onSaveSettings({ browserPushEnabled: enable });
  };

  const handleSaveAlertsConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings({
      telegramBotToken: telegramBotToken.trim() || undefined,
      telegramChatId: telegramChatId.trim(),
      telegramAlertsEnabled: Boolean(
        telegramChatId.trim() &&
          (telegramBotToken.trim() || settings.hasTelegramToken)
      ),
      quietHours: {
        enabled: quietEnabled,
        startTime: quietStart,
        endTime: quietEnd,
      },
    });
    setTelegramBotToken('');
    showStatus('success', 'Alert settings saved.');
  };

  const handleTestTelegram = async () => {
    setIsTestingTelegram(true);
    try {
      const res = await fetch('/api/test-telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramBotToken: telegramBotToken.trim() || undefined,
          telegramChatId: telegramChatId.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showStatus(
          'error',
          data.error || 'Telegram test failed. Check your bot token and chat ID.'
        );
      } else {
        showStatus('success', 'Test Telegram message sent.');
      }
    } catch {
      showStatus('error', 'Failed to reach Telegram test endpoint.');
    } finally {
      setIsTestingTelegram(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await onImportBackup(file);
      showStatus('success', 'Backup restored.');
    } catch {
      showStatus('error', 'Invalid backup file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmClear = async () => {
    await onClearData();
    setConfirmClear(false);
    showStatus('success', 'All tracked data reset to defaults.');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8">
      {/* Page Title & Back to Jobs */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg sm:text-xl font-extrabold text-white">
          Settings
        </h1>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-orange-400" />
          <span>Back to Jobs</span>
        </button>
      </div>

      {statusMessage && (
        <div
          role="status"
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              : 'bg-red-500/15 border-red-500/40 text-red-200'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* 1. LOCATION (Default Postcode) */}
      <section
        aria-labelledby="settings-location-heading"
        className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-orange-400" />
          <h2
            id="settings-location-heading"
            className="text-sm font-bold text-white"
          >
            Location
          </h2>
        </div>

        <form
          onSubmit={handleSaveLocation}
          className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
        >
          <div className="flex-1">
            <label
              htmlFor="settings-default-postcode"
              className="block text-xs font-semibold text-zinc-300 mb-1.5"
            >
              Default UK postcode or town
            </label>
            <input
              id="settings-default-postcode"
              type="text"
              value={defaultPostcode}
              onChange={(e) => setDefaultPostcode(e.target.value)}
              placeholder="e.g. RM18, SO14, Doncaster"
              className="w-full min-h-[44px] bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl px-3.5 text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-4 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 cursor-pointer shrink-0"
          >
            Save location
          </button>
        </form>
      </section>

      {/* 2. ALERTS (On/Off, Sound, Notifications, Telegram Token & Chat ID, Quiet Hours) */}
      <section
        aria-labelledby="settings-alerts-heading"
        className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-orange-400" />
          <h2
            id="settings-alerts-heading"
            className="text-sm font-bold text-white"
          >
            Alerts
          </h2>
        </div>

        <div className="space-y-2.5">
          {/* Background Checking On/Off */}
          <label className="min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800/90 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-zinc-100">
                Background alerts (10s check)
              </div>
              <div className="text-[11px] text-zinc-400">
                Pauses automatically when tab is hidden or while scrolling
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.autoRefreshEnabled}
              onChange={(e) =>
                onSaveSettings({ autoRefreshEnabled: e.target.checked })
              }
              aria-label="Enable background alerts"
              className="accent-orange-500 w-4 h-4 rounded"
            />
          </label>

          {/* Sound Alert On/Off */}
          <label className="min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800/90 cursor-pointer">
            <span className="text-xs font-bold text-zinc-100">
              Alert sound chime
            </span>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) =>
                onSaveSettings({ soundEnabled: e.target.checked })
              }
              aria-label="Enable alert sound"
              className="accent-orange-500 w-4 h-4 rounded"
            />
          </label>

          {/* Browser Notifications On/Off */}
          <label className="min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800/90 cursor-pointer">
            <span className="text-xs font-bold text-zinc-100">
              Browser push notifications
            </span>
            <input
              type="checkbox"
              checked={settings.browserPushEnabled}
              onChange={(e) =>
                handleToggleBrowserNotifications(e.target.checked)
              }
              aria-label="Enable browser push notifications"
              className="accent-orange-500 w-4 h-4 rounded"
            />
          </label>
        </div>

        {/* Telegram & Quiet Hours Form */}
        <form
          onSubmit={handleSaveAlertsConfig}
          className="pt-3 border-t border-zinc-800/80 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="settings-telegram-token"
                className="block text-xs font-semibold text-zinc-300 mb-1"
              >
                Telegram Bot Token
              </label>
              <input
                id="settings-telegram-token"
                type="password"
                value={telegramBotToken}
                onChange={(e) => setTelegramBotToken(e.target.value)}
                placeholder={
                  settings.telegramBotTokenMasked || '123456:ABC-DEF...'
                }
                className="w-full min-h-[44px] bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl px-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
              />
            </div>

            <div>
              <label
                htmlFor="settings-telegram-chat"
                className="block text-xs font-semibold text-zinc-300 mb-1"
              >
                Telegram Chat ID
              </label>
              <input
                id="settings-telegram-chat"
                type="text"
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="e.g. 987654321"
                className="w-full min-h-[44px] bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl px-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
              />
            </div>
          </div>

          {/* Quiet Hours */}
          <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/90 space-y-3">
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-xs font-bold text-zinc-100">
                Quiet hours (mute sound &amp; notifications overnight)
              </span>
              <input
                type="checkbox"
                checked={quietEnabled}
                onChange={(e) => setQuietEnabled(e.target.checked)}
                aria-label="Enable quiet hours"
                className="accent-orange-500 w-4 h-4 rounded"
              />
            </label>

            {quietEnabled && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label
                    htmlFor="quiet-start"
                    className="block text-[11px] font-semibold text-zinc-400 mb-1"
                  >
                    Start time
                  </label>
                  <input
                    id="quiet-start"
                    type="time"
                    value={quietStart}
                    onChange={(e) => setQuietStart(e.target.value)}
                    className="w-full min-h-[40px] bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="quiet-end"
                    className="block text-[11px] font-semibold text-zinc-400 mb-1"
                  >
                    End time
                  </label>
                  <input
                    id="quiet-end"
                    type="time"
                    value={quietEnd}
                    onChange={(e) => setQuietEnd(e.target.value)}
                    className="w-full min-h-[40px] bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleTestTelegram}
              disabled={isTestingTelegram}
              className="min-h-[44px] px-3.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 text-orange-400" />
              <span>
                {isTestingTelegram ? 'Sending...' : 'Test Telegram'}
              </span>
            </button>

            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 cursor-pointer"
            >
              Save alert settings
            </button>
          </div>
        </form>
      </section>

      {/* 3. DATA (Export/Import Backup, Clear Data) */}
      <section
        aria-labelledby="settings-data-heading"
        className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-orange-400" />
          <h2
            id="settings-data-heading"
            className="text-sm font-bold text-white"
          >
            Data
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onExportBackup}
            className="min-h-[44px] px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
          >
            <Download className="w-4 h-4 text-orange-400" />
            <span>Export backup</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-orange-400" />
            <span>Import backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Import backup JSON file"
          />

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="min-h-[44px] px-4 rounded-xl bg-zinc-950 hover:bg-red-500/15 border border-zinc-800 hover:border-red-500/40 text-xs font-bold text-red-400 inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 cursor-pointer ml-auto"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={handleConfirmClear}
                className="min-h-[44px] px-3.5 rounded-xl bg-red-500 hover:bg-red-400 text-zinc-950 font-extrabold text-xs cursor-pointer"
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] px-3 rounded-xl bg-zinc-800 text-zinc-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Small Demo Mode Toggle at bottom */}
      <div className="bg-zinc-900/50 border border-zinc-800/70 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <label className="min-h-[36px] flex items-center gap-2.5 text-xs font-semibold text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.mockMode}
            onChange={(e) => onSaveSettings({ mockMode: e.target.checked })}
            aria-label="Demo Mode"
            className="accent-orange-500 w-4 h-4 rounded"
          />
          <span>Demo Mode (UK sample warehouse jobs)</span>
        </label>

        {settings.mockMode && (
          <button
            type="button"
            onClick={onSimulateJob}
            className="min-h-[38px] px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-orange-300 text-xs font-bold inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-orange-400" />
            <span>Simulate new job</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default SettingsView;
