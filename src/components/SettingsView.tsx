/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Send,
  Bell,
  Volume2,
  Clock,
  Globe,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Save,
} from 'lucide-react';
import { AppSettings } from '../types/job';
import { playAlertSound } from '../utils/audioAlert';
import { requestNotificationPermission } from '../utils/browserNotifications';

interface SettingsViewProps {
  settings: AppSettings;
  onSaveSettings: (updated: AppSettings) => Promise<void>;
  onTestTelegram: (token: string, chatId: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  onOpenGuide: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  onTestTelegram,
  onOpenGuide,
}) => {
  const [formData, setFormData] = useState<AppSettings>(settings);
  const [headersText, setHeadersText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [telegramTesting, setTelegramTesting] = useState(false);
  const [telegramStatus, setTelegramStatus] = useState<{ success?: boolean; message?: string } | null>(null);
  const [pushStatus, setPushStatus] = useState<string>('');

  useEffect(() => {
    setFormData(settings);
    try {
      setHeadersText(JSON.stringify(settings.customHeaders || {}, null, 2));
    } catch {
      setHeadersText('{}');
    }
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    let parsedHeaders = {};
    try {
      if (headersText.trim()) {
        parsedHeaders = JSON.parse(headersText);
      }
    } catch {
      alert('Invalid JSON in Custom Headers. Please verify format.');
      setIsSaving(false);
      return;
    }

    const payload: AppSettings = {
      ...formData,
      customHeaders: parsedHeaders,
      checkIntervalMinutes: Math.max(5, Number(formData.checkIntervalMinutes) || 10),
    };

    try {
      await onSaveSettings(payload);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      alert(`Failed to save settings: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestTelegram = async () => {
    if (!formData.telegramBotToken || !formData.telegramChatId) {
      setTelegramStatus({
        success: false,
        message: 'Please fill in both Telegram Bot Token and Chat ID first.',
      });
      return;
    }

    setTelegramTesting(true);
    setTelegramStatus(null);
    try {
      const res = await onTestTelegram(formData.telegramBotToken, formData.telegramChatId);
      setTelegramStatus({
        success: res.success,
        message: res.success ? (res.message || 'Telegram test message delivered!') : res.error,
      });
    } catch (err: any) {
      setTelegramStatus({
        success: false,
        message: err.message || 'Failed to send test message',
      });
    } finally {
      setTelegramTesting(false);
    }
  };

  const handleTestPushNotification = async () => {
    const perm = await requestNotificationPermission();
    if (perm === 'granted') {
      setPushStatus('Push notification permissions GRANTED! Showing test notification...');
      new Notification('📦 WarehouseWatch Test Alert', {
        body: 'Browser push notifications are active! You will be alerted when new warehouse jobs appear.',
        icon: '/icon-192.svg',
      });
    } else {
      setPushStatus(`Permission status: ${perm}. Please allow notifications in browser settings.`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Title */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Sliders className="w-6 h-6 text-amber-500" />
          Settings & Notification Channels
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Configure real Amazon job data sources, background polling frequency, Telegram bots, and sound
          preferences.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* SECTION 1: DATA SOURCE CONFIGURATION */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Globe className="w-4 h-4 text-amber-500" />
              1. Jobs Data Source Configuration
            </h3>
            <button
              type="button"
              onClick={onOpenGuide}
              className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1 underline underline-offset-4"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              How to find real Amazon JSON endpoint?
            </button>
          </div>

          {/* Mock Mode Toggle */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white">Data Mode:</span>
                <span
                  className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase ${
                    formData.mockMode
                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                      : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                  }`}
                >
                  {formData.mockMode ? 'Mock Sample Data' : 'Live External Endpoint'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {formData.mockMode
                  ? 'Currently simulating realistic Amazon fulfillment center jobs (ONT8, JFK8, BFI4, etc.). Switch off to poll your custom JSON endpoint.'
                  : 'Currently fetching real jobs directly from your external JSON endpoint via server-side Node.js.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setFormData(p => ({ ...p, mockMode: !p.mockMode }))}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                formData.mockMode
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {formData.mockMode ? 'Switch to Live URL' : 'Switch to Mock Mode'}
            </button>
          </div>

          {/* Endpoint URL */}
          <div>
            <label htmlFor="source-url" className="block text-xs font-semibold text-slate-300 mb-1">
              JSON Data Source Endpoint URL
            </label>
            <input
              id="source-url"
              type="url"
              required
              disabled={formData.mockMode}
              placeholder="https://hiring.amazon.com/api/jobs/search?locale=en-US"
              value={formData.sourceUrl}
              onChange={e => setFormData(p => ({ ...p, sourceUrl: e.target.value }))}
              className="w-full bg-slate-950 border border-slate-800 disabled:opacity-50 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Backend fetches this URL server-side (completely bypassing browser CORS restrictions).
            </p>
          </div>

          {/* Custom Headers */}
          <div>
            <label htmlFor="custom-headers" className="block text-xs font-semibold text-slate-300 mb-1">
              Custom Request Headers (JSON object)
            </label>
            <textarea
              id="custom-headers"
              rows={3}
              disabled={formData.mockMode}
              value={headersText}
              onChange={e => setHeadersText(e.target.value)}
              placeholder='{ "User-Agent": "WarehouseWatch/1.0", "Accept": "application/json" }'
              className="w-full bg-slate-950 border border-slate-800 disabled:opacity-50 rounded-xl p-3 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
            />
            <p className="text-[11px] text-slate-500 mt-0.5">
              Specify headers if the endpoint requires specific cookies or User-Agent headers.
            </p>
          </div>

          {/* Polling Interval */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label htmlFor="check-interval" className="block text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-500" />
                Background Polling Frequency
              </label>
              <span className="text-xs font-bold text-amber-400">
                Every {formData.checkIntervalMinutes} minutes
              </span>
            </div>
            <input
              id="check-interval"
              type="range"
              min="5"
              max="60"
              step="5"
              value={formData.checkIntervalMinutes}
              onChange={e => setFormData(p => ({ ...p, checkIntervalMinutes: parseInt(e.target.value) || 10 }))}
              className="w-full accent-amber-500 h-2 bg-slate-950 rounded-lg cursor-pointer"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
              <span>Minimum 5 minutes (polite rate-limit enforcement)</span>
              <span>Maximum 60 minutes</span>
            </div>
          </div>
        </div>

        {/* SECTION 2: TELEGRAM ALERTS */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Send className="w-4 h-4 text-sky-400" />
              2. Telegram Instant Notifications
            </h3>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.telegramAlertsEnabled}
                onChange={e => setFormData(p => ({ ...p, telegramAlertsEnabled: e.target.checked }))}
                className="accent-amber-500 rounded cursor-pointer"
              />
              <span className="text-xs font-semibold text-white">Enable Telegram Alerts</span>
            </label>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Receive formatted Telegram messages directly to your phone when new fulfillment jobs appear or
            match your saved searches.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="telegram-token" className="block text-xs font-semibold text-slate-300 mb-1">
                Telegram Bot Token
              </label>
              <input
                id="telegram-token"
                type="text"
                placeholder="123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ"
                value={formData.telegramBotToken}
                onChange={e => setFormData(p => ({ ...p, telegramBotToken: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                From Telegram's @BotFather when creating a bot.
              </p>
            </div>

            <div>
              <label htmlFor="telegram-chatid" className="block text-xs font-semibold text-slate-300 mb-1">
                Your Telegram Chat ID
              </label>
              <input
                id="telegram-chatid"
                type="text"
                placeholder="e.g. 987654321 or @your_channel"
                value={formData.telegramChatId}
                onChange={e => setFormData(p => ({ ...p, telegramChatId: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Get your personal ID from @userinfobot on Telegram.
              </p>
            </div>
          </div>

          {/* Test Telegram Button */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleTestTelegram}
              disabled={telegramTesting}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-sky-400 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 transition-colors disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{telegramTesting ? 'Testing Connection...' : 'Test Telegram Connection'}</span>
            </button>

            {telegramStatus && (
              <div
                className={`text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-medium ${
                  telegramStatus.success
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                }`}
              >
                {telegramStatus.success ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{telegramStatus.message}</span>
              </div>
            )}
          </div>
        </div>

        {/* SECTION 3: IN-APP AUDIO & BROWSER PUSH */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-slate-800">
            <Bell className="w-4 h-4 text-amber-500" />
            3. Sound & Browser Push Permissions
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Audio Alert Test */}
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-amber-400" />
                  Alert Chime Sound
                </span>
                <input
                  type="checkbox"
                  checked={formData.soundEnabled}
                  onChange={e => setFormData(p => ({ ...p, soundEnabled: e.target.checked }))}
                  className="accent-amber-500 rounded"
                />
              </div>
              <p className="text-[11px] text-slate-400">
                Synthesized two-tone high-attention chime that sounds when new jobs are detected.
              </p>
              <button
                type="button"
                onClick={playAlertSound}
                className="mt-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-400 transition-colors"
              >
                Play Sample Chime
              </button>
            </div>

            {/* Desktop Push Test */}
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-amber-400" />
                  Browser Desktop / Mobile Push
                </span>
                <input
                  type="checkbox"
                  checked={formData.browserPushEnabled}
                  onChange={e => setFormData(p => ({ ...p, browserPushEnabled: e.target.checked }))}
                  className="accent-amber-500 rounded"
                />
              </div>
              <p className="text-[11px] text-slate-400">
                Pops up native browser notifications even when tab is in the background.
              </p>
              <button
                type="button"
                onClick={handleTestPushNotification}
                className="mt-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-400 transition-colors"
              >
                Request Permission & Test
              </button>
            </div>
          </div>

          {pushStatus && (
            <p className="text-xs text-amber-400 font-medium bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20">
              {pushStatus}
            </p>
          )}
        </div>

        {/* Form Submission Footer */}
        <div className="flex items-center justify-between pt-2">
          {saveSuccess ? (
            <span className="text-xs text-emerald-400 font-bold flex items-center gap-1.5 animate-pulse">
              <CheckCircle2 className="w-4 h-4" />
              Settings saved and poller restarted successfully!
            </span>
          ) : (
            <span className="text-xs text-slate-500">
              Changes take effect immediately upon saving.
            </span>
          )}

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 shadow-lg shadow-orange-500/20 transition-all hover:scale-[1.02] disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving Changes...' : 'Save Settings'}</span>
          </button>
        </div>

      </form>
    </div>
  );
};
