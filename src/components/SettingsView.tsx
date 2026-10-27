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
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Save,
  Download,
  Upload,
  Lock,
  Activity,
  AlertTriangle,
} from 'lucide-react';
import { AppSettings, CountryCode, EndpointTestResult } from '../types/job';
import { COUNTRIES_CONFIG, getCountryConfig } from '../config/countries';
import { playAlertSound } from '../utils/audioAlert';
import { requestNotificationPermission } from '../utils/browserNotifications';

interface SettingsViewProps {
  settings: AppSettings;
  selectedCountry: CountryCode;
  onChangeCountry: (country: CountryCode) => void;
  onSaveSettings: (updated: Partial<AppSettings>) => Promise<void>;
  onTestTelegram: (token: string, chatId: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  onTestEndpoint: (
    country: CountryCode,
    sourceUrl: string,
    customHeaders: Record<string, string>
  ) => Promise<EndpointTestResult>;
  onExportBackup: () => Promise<void>;
  onImportBackup: (jsonContent: string) => Promise<void>;
  onOpenGuide: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  selectedCountry,
  onChangeCountry,
  onSaveSettings,
  onTestTelegram,
  onTestEndpoint,
  onExportBackup,
  onImportBackup,
  onOpenGuide,
}) => {
  const [formData, setFormData] = useState<AppSettings>(settings);
  const [newBotTokenInput, setNewBotTokenInput] = useState('');
  const [headersText, setHeadersText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [endpointTesting, setEndpointTesting] = useState(false);
  const [endpointTestResult, setEndpointTestResult] = useState<EndpointTestResult | null>(null);

  const [telegramTesting, setTelegramTesting] = useState(false);
  const [telegramStatus, setTelegramStatus] = useState<{ success?: boolean; message?: string } | null>(null);
  const [pushStatus, setPushStatus] = useState<string>('');
  const [backupMessage, setBackupMessage] = useState<string>('');

  const countryCfg = getCountryConfig(selectedCountry);

  useEffect(() => {
    setFormData(settings);
    const activeEndpoint = settings.countryEndpoints?.[selectedCountry] || {
      sourceUrl: countryCfg.jobsSourceUrl,
      customHeaders: settings.customHeaders || {},
    };
    try {
      setHeadersText(JSON.stringify(activeEndpoint.customHeaders || {}, null, 2));
    } catch {
      setHeadersText('{}');
    }
    setEndpointTestResult(null);
  }, [settings, selectedCountry, countryCfg.jobsSourceUrl]);

  const currentCountryUrl =
    formData.countryEndpoints?.[selectedCountry]?.sourceUrl || countryCfg.jobsSourceUrl;

  const handleCountryUrlChange = (newUrl: string) => {
    setFormData(prev => ({
      ...prev,
      sourceUrl: newUrl,
      countryEndpoints: {
        ...prev.countryEndpoints,
        [selectedCountry]: {
          sourceUrl: newUrl,
          customHeaders: prev.countryEndpoints?.[selectedCountry]?.customHeaders || {},
        },
      },
    }));
  };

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
      setTelegramStatus({
        success: false,
        message: 'Invalid JSON in Custom Headers. Please verify format.',
      });
      setIsSaving(false);
      return;
    }

    const updatedEndpoints = {
      ...formData.countryEndpoints,
      [selectedCountry]: {
        sourceUrl: currentCountryUrl,
        customHeaders: parsedHeaders,
      },
    };

    const payload: Partial<AppSettings> = {
      ...formData,
      selectedCountry,
      countryEndpoints: updatedEndpoints,
      sourceUrl: currentCountryUrl,
      customHeaders: parsedHeaders,
      checkIntervalMinutes: Math.max(5, Number(formData.checkIntervalMinutes) || 10),
      telegramBotToken: newBotTokenInput.trim() ? newBotTokenInput.trim() : undefined,
    };

    try {
      await onSaveSettings(payload);
      setNewBotTokenInput('');
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      setTelegramStatus({ success: false, message: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRunEndpointTest = async () => {
    setEndpointTesting(true);
    setEndpointTestResult(null);
    let parsedHeaders = {};
    try {
      if (headersText.trim()) parsedHeaders = JSON.parse(headersText);
    } catch {
      // ignore invalid JSON
    }
    try {
      const res = await onTestEndpoint(selectedCountry, currentCountryUrl, parsedHeaders);
      setEndpointTestResult(res);
    } finally {
      setEndpointTesting(false);
    }
  };

  const handleTestTelegram = async () => {
    const tokenToTest = newBotTokenInput.trim() || settings.telegramBotTokenMasked || '';
    if (!tokenToTest && !settings.hasTelegramToken) {
      setTelegramStatus({
        success: false,
        message: 'Please enter a Telegram Bot Token and Chat ID first.',
      });
      return;
    }
    if (!formData.telegramChatId) {
      setTelegramStatus({
        success: false,
        message: 'Please enter your Telegram Chat ID first.',
      });
      return;
    }

    setTelegramTesting(true);
    setTelegramStatus(null);
    try {
      const res = await onTestTelegram(tokenToTest, formData.telegramChatId);
      setTelegramStatus({
        success: res.success,
        message: res.success ? res.message || 'Telegram test message delivered!' : res.error,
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
      new Notification(`📦 WarehouseWatch (${countryCfg.name})`, {
        body: `Browser push notifications are active for ${countryCfg.name} jobs!`,
        icon: '/icon-192.svg',
      });
    } else {
      setPushStatus(`Permission status: ${perm}. Allow notifications in browser settings.`);
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await onImportBackup(text);
      setBackupMessage('Backup imported successfully! Settings and saved searches restored.');
    } catch (err: any) {
      setBackupMessage(`Import failed: ${err.message || 'Invalid backup file'}`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Sliders className="w-6 h-6 text-amber-500" />
          <span>Settings, Country Endpoints &amp; Alert Channels</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Configure region-specific Amazon job JSON endpoints, test field mapping, set up server-side Telegram
          alerts, and export/import your configuration backup.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* SECTION 1: COUNTRY & DATA SOURCE CONFIGURATION */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Globe className="w-4 h-4 text-amber-500" />
              1. Country &amp; Jobs Data Source Configuration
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

          {/* Country Picker Cards in Settings */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300">
              Active Monitoring Country
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {COUNTRIES_CONFIG.map(c => {
                const isSelected = c.code === selectedCountry;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => onChangeCountry(c.code)}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-500 text-white shadow-md'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="text-2xl">{c.flag}</span>
                    <div>
                      <div className="text-xs font-bold text-white">{c.name}</div>
                      <div className="text-[11px] text-amber-400 font-mono">
                        {c.currencySymbol} / {c.payUnit === 'hour' ? 'hr' : 'month'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Demo Mode vs Live Mode Switch */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">Operating Mode:</span>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase ${
                      formData.mockMode
                        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    }`}
                  >
                    {formData.mockMode ? 'Demo Mode (Sample Jobs)' : 'Live Mode (External Endpoint)'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  {formData.mockMode
                    ? `Currently using realistic sample jobs for ${countryCfg.name} (${countryCfg.locationExample}).`
                    : `Polling live JSON endpoint for ${countryCfg.name} server-side with exponential backoff.`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setFormData(p => ({ ...p, mockMode: !p.mockMode }))}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                  formData.mockMode
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {formData.mockMode ? 'Switch to Live Mode' : 'Switch to Demo Mode'}
              </button>
            </div>

            {!formData.mockMode && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Live Mode Notice:</strong> Live Mode requires a valid, accessible JSON endpoint for{' '}
                  {countryCfg.name}. Use the <strong>Test Connection &amp; Mapping</strong> button below to verify your
                  endpoint before relying on background checks.
                </span>
              </div>
            )}
          </div>

          {/* Per-Country Endpoint URL + Test Connection */}
          <div className="space-y-2">
            <label htmlFor="source-url" className="block text-xs font-semibold text-slate-300">
              {countryCfg.flag} {countryCfg.name} JSON Data Source URL
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="source-url"
                type="url"
                required
                placeholder={countryCfg.jobsSourceUrl}
                value={currentCountryUrl}
                onChange={e => handleCountryUrlChange(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={handleRunEndpointTest}
                disabled={endpointTesting}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 shrink-0"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>{endpointTesting ? 'Testing...' : 'Test Connection & Mapping'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Fetched server-side by Node.js (bypasses browser CORS restrictions). Each country stores its own URL.
            </p>

            {/* Endpoint Test Result Inspector */}
            {endpointTestResult && (
              <div className="mt-3 p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {endpointTestResult.mappingValid ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Field Mapping Worked ({endpointTestResult.mappedCount} jobs mapped)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30 font-bold">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Mapping Failed (0 jobs)
                      </span>
                    )}
                    <span className="text-slate-400 font-mono">
                      {endpointTestResult.durationMs}ms
                    </span>
                  </div>
                  {endpointTestResult.error && (
                    <span className="text-amber-400 text-[11px]">{endpointTestResult.error}</span>
                  )}
                </div>

                {endpointTestResult.sampleMappedJob && (
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[11px] text-emerald-300 overflow-x-auto">
                    <div className="text-slate-400 mb-1">// Mapped Sample Job Object ({selectedCountry}):</div>
                    {JSON.stringify(
                      {
                        id: endpointTestResult.sampleMappedJob.id,
                        title: endpointTestResult.sampleMappedJob.title,
                        location: endpointTestResult.sampleMappedJob.location,
                        pay: endpointTestResult.sampleMappedJob.pay,
                        shiftType: endpointTestResult.sampleMappedJob.shiftType,
                        warehouseCode: endpointTestResult.sampleMappedJob.warehouseCode,
                      },
                      null,
                      2
                    )}
                  </div>
                )}

                <div>
                  <div className="text-[11px] font-semibold text-slate-400 mb-1">Raw Response Preview:</div>
                  <pre className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[11px] text-slate-300 max-h-40 overflow-auto">
                    {endpointTestResult.rawPreview}
                  </pre>
                </div>
              </div>
            )}
          </div>

          {/* Custom Headers */}
          <div>
            <label htmlFor="custom-headers" className="block text-xs font-semibold text-slate-300 mb-1">
              Custom Request Headers for {countryCfg.name} (JSON)
            </label>
            <textarea
              id="custom-headers"
              rows={3}
              value={headersText}
              onChange={e => setHeadersText(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Polling Interval */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label
                htmlFor="check-interval"
                className="block text-xs font-semibold text-slate-300 flex items-center gap-1.5"
              >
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
              onChange={e =>
                setFormData(p => ({ ...p, checkIntervalMinutes: parseInt(e.target.value) || 10 }))
              }
              className="w-full accent-amber-500 h-2 bg-slate-950 rounded-lg cursor-pointer"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
              <span>Minimum 5 minutes (polite rate-limit enforcement)</span>
              <span>Maximum 60 minutes</span>
            </div>
          </div>
        </div>

        {/* SECTION 2: TELEGRAM ALERTS (SERVER-SIDE MASKED TOKEN) */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Send className="w-4 h-4 text-sky-400" />
              2. Telegram Instant Notifications (Server-Side Protected)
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="telegram-token" className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1">
                <Lock className="w-3 h-3 text-amber-400" />
                Telegram Bot Token (Stored on Backend Only)
              </label>
              <input
                id="telegram-token"
                type="password"
                autoComplete="off"
                placeholder={
                  settings.hasTelegramToken
                    ? `Stored (${settings.telegramBotTokenMasked}) — enter new token to replace`
                    : 'Paste bot token from @BotFather'
                }
                value={newBotTokenInput}
                onChange={e => setNewBotTokenInput(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                {settings.hasTelegramToken
                  ? `Active backend token: ${settings.telegramBotTokenMasked}. Never exposed in browser storage.`
                  : 'Your token is kept strictly on the Express backend and masked in the UI.'}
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
              <p className="text-[11px] text-slate-400 mt-1">
                Get your personal ID from @userinfobot on Telegram.
              </p>
            </div>
          </div>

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
                {telegramStatus.success ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                <span>{telegramStatus.message}</span>
              </div>
            )}
          </div>
        </div>

        {/* SECTION 3: SOUND, BROWSER PUSH & QUIET HOURS */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-slate-800">
            <Bell className="w-4 h-4 text-amber-500" />
            3. Sound, Push &amp; Quiet Hours
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                Synthesized two-tone chime when new warehouse jobs appear.
              </p>
              <button
                type="button"
                onClick={playAlertSound}
                className="mt-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-400 transition-colors"
              >
                Play Sample Chime
              </button>
            </div>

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
                Native push notifications even when WarehouseWatch is in a background tab.
              </p>
              <button
                type="button"
                onClick={handleTestPushNotification}
                className="mt-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-400 transition-colors"
              >
                Request Permission &amp; Test
              </button>
            </div>
          </div>

          {pushStatus && (
            <p className="text-xs text-amber-400 font-medium bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20">
              {pushStatus}
            </p>
          )}
        </div>

        {/* SECTION 4: SETTINGS & SAVED SEARCHES JSON BACKUP */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-slate-800">
            <Download className="w-4 h-4 text-amber-500" />
            4. Settings &amp; Saved Searches Backup (JSON)
          </h3>
          <p className="text-xs text-slate-400">
            Export all country endpoints, preferences, and saved searches to a portable JSON file, or restore a
            previous backup.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Backup (JSON)</span>
            </button>

            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span>Import Backup (JSON)</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileImport}
                className="hidden"
              />
            </label>
          </div>
          {backupMessage && <p className="text-xs text-emerald-400 font-medium">{backupMessage}</p>}
        </div>

        {/* Save Footer */}
        <div className="flex items-center justify-between pt-2">
          {saveSuccess ? (
            <span className="text-xs text-emerald-400 font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Settings saved and background poller updated!
            </span>
          ) : (
            <span className="text-xs text-slate-400">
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
