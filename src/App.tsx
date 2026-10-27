/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useDeferredValue, useRef } from 'react';
import { Header, NavTab } from './components/Header';
import { JobCard } from './components/JobCard';
import { FiltersBar } from './components/FiltersBar';
import { SavedSearchesModal } from './components/SavedSearchesModal';
import { SavedSearchesView } from './components/SavedSearchesView';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { DevToolsGuideModal } from './components/DevToolsGuideModal';
import { AlertBanner } from './components/AlertBanner';
import { WelcomeCountryModal } from './components/WelcomeCountryModal';
import { FavouritesView } from './components/FavouritesView';
import {
  Job,
  FilterOptions,
  SavedSearch,
  AppSettings,
  CountryCode,
  SortOption,
  JobUserStatus,
  AlertChannel,
  AlertPriority,
  QuietHoursConfig,
} from './types/job';
import { filterJobs, sortJobs, calculateDashboardStats } from './utils/filterJobs';
import { getCountryConfig } from './config/countries';
import { playAlertSound } from './utils/audioAlert';
import { showBrowserNotification } from './utils/browserNotifications';
import {
  RotateCcw,
  Sparkles,
  CheckCircle,
  FilterX,
  Zap,
  AlertTriangle,
  Briefcase,
  TrendingUp,
  MapPin,
  Sliders,
} from 'lucide-react';

const COUNTRY_STORAGE_KEY = 'ww_selected_country';
const ONBOARDED_STORAGE_KEY = 'ww_country_onboarded';
const THEME_STORAGE_KEY = 'ww_theme';

function getInitialCountry(): CountryCode {
  try {
    const saved = localStorage.getItem(COUNTRY_STORAGE_KEY);
    if (saved === 'GB' || saved === 'US' || saved === 'IN') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'GB'; // Default: United Kingdom
}

function shouldShowWelcomeModal(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return false;
    return localStorage.getItem(ONBOARDED_STORAGE_KEY) !== '1';
  } catch {
    return false;
  }
}

export default function App() {
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(getInitialCountry);
  const [isWelcomeOpen, setIsWelcomeOpen] = useState<boolean>(shouldShowWelcomeModal);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  // Per-country job cache for instant switching
  const jobsCacheRef = useRef<Partial<Record<CountryCode, Job[]>>>({});

  // Core Data States
  const [jobs, setJobs] = useState<Job[]>([]);
  const [historyJobs, setHistoryJobs] = useState<Job[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    selectedCountry: 'GB',
    mockMode: true,
    sourceUrl: getCountryConfig('GB').jobsSourceUrl,
    customHeaders: {},
    countryEndpoints: {
      GB: { sourceUrl: getCountryConfig('GB').jobsSourceUrl, customHeaders: {} },
      US: { sourceUrl: getCountryConfig('US').jobsSourceUrl, customHeaders: {} },
      IN: { sourceUrl: getCountryConfig('IN').jobsSourceUrl, customHeaders: {} },
    },
    checkIntervalMinutes: 10,
    telegramChatId: '',
    telegramAlertsEnabled: false,
    browserPushEnabled: true,
    soundEnabled: true,
    quietHours: { enabled: true, startTime: '22:00', endTime: '07:00' },
    lastCheckedAt: null,
    lastCheckStatus: 'idle',
    autoCheckEnabled: true,
  });

  // UI States
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [activeAlert, setActiveAlert] = useState<{ message: string; jobs: Job[] } | null>(null);
  const [liveModeWarning, setLiveModeWarning] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  // View & Sort States
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  // Filter States
  const [filters, setFilters] = useState<FilterOptions>({
    keyword: '',
    location: '',
    shiftType: 'all',
    minPay: 0,
    onlyNew: false,
  });

  // Debounced filters for instant input feel
  const deferredFilters = useDeferredValue(filters);
  const countryCfg = getCountryConfig(selectedCountry);

  // Listen for PWA beforeinstallprompt
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  // Fetch data for a specific country
  const fetchCountryData = useCallback(async (country: CountryCode, showSkeleton = false) => {
    if (showSkeleton && !jobsCacheRef.current[country]) {
      setIsLoadingJobs(true);
    } else if (jobsCacheRef.current[country]) {
      setJobs(jobsCacheRef.current[country]!);
    }

    try {
      const [jobsRes, historyRes, searchesRes, settingsRes] = await Promise.all([
        fetch(`/api/jobs?country=${country}`).then(r => r.json()),
        fetch(`/api/history?country=${country}`).then(r => r.json()),
        fetch(`/api/saved-searches?country=${country}`).then(r => r.json()),
        fetch('/api/settings').then(r => r.json()),
      ]);

      if (jobsRes.success) {
        jobsCacheRef.current[country] = jobsRes.jobs;
        setJobs(jobsRes.jobs);
      }
      if (historyRes.success) setHistoryJobs(historyRes.jobs);
      if (searchesRes.success) setSavedSearches(searchesRes.searches);
      if (settingsRes.success) setSettings(settingsRes.settings);
    } catch (err) {
      console.error('Failed to load country data', err);
    } finally {
      setIsLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    fetchCountryData(selectedCountry, true);
  }, [selectedCountry, fetchCountryData]);

  // Handle country switching
  const handleChangeCountry = async (newCountry: CountryCode) => {
    setSelectedCountry(newCountry);
    try {
      localStorage.setItem(COUNTRY_STORAGE_KEY, newCountry);
    } catch {
      // ignore storage error
    }
    // Reset filters so minPay and location match the new country's scale
    setFilters({
      keyword: '',
      location: '',
      shiftType: 'all',
      minPay: 0,
      onlyNew: false,
    });
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ selectedCountry: newCountry }),
    });
    await fetchCountryData(newCountry, true);
  };

  const handleConfirmWelcome = () => {
    try {
      localStorage.setItem(ONBOARDED_STORAGE_KEY, '1');
      localStorage.setItem(COUNTRY_STORAGE_KEY, selectedCountry);
    } catch {
      // ignore
    }
    setIsWelcomeOpen(false);
  };

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  // Visible active jobs on Dashboard (excludes jobs marked "not_interested")
  const visibleJobs = useMemo(() => {
    return jobs.filter(j => j.userStatus !== 'not_interested');
  }, [jobs]);

  const filteredAndSortedJobs = useMemo(() => {
    const matched = filterJobs(visibleJobs, deferredFilters);
    return sortJobs(matched, sortBy);
  }, [visibleJobs, deferredFilters, sortBy]);

  const dashboardStats = useMemo(() => {
    return calculateDashboardStats(visibleJobs, selectedCountry);
  }, [visibleJobs, selectedCountry]);

  const newJobsCount = useMemo(() => {
    return visibleJobs.filter(j => j.isNew).length;
  }, [visibleJobs]);

  const newFilteredCount = useMemo(() => {
    return filteredAndSortedJobs.filter(j => j.isNew).length;
  }, [filteredAndSortedJobs]);

  const favouritesAndAppliedCount = useMemo(() => {
    return jobs.filter(j => j.userStatus === 'favourite' || j.userStatus === 'applied').length;
  }, [jobs]);

  // Update Job User Status (Favourite / Applied / Not Interested)
  const handleUpdateJobStatus = async (jobId: string, status: JobUserStatus) => {
    setJobs(prev => prev.map(j => (j.id === jobId ? { ...j, userStatus: status } : j)));
    try {
      const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ country: selectedCountry, status }),
      });
      const data = await res.json();
      if (data.success) {
        jobsCacheRef.current[selectedCountry] = data.jobs;
        setJobs(data.jobs);
        setHistoryJobs(data.allJobs);
      }
    } catch (err) {
      console.error('Failed to update job status', err);
    }
  };

  // Manual Check Now trigger
  const handleCheckNow = async () => {
    try {
      setIsChecking(true);
      const res = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ country: selectedCountry }),
      });
      const data = await res.json();

      if (data.success && data.result) {
        const newCount = data.result.newJobsCount;
        await fetchCountryData(selectedCountry, false);

        if (newCount > 0) {
          if (settings.soundEnabled) playAlertSound();
          if (settings.browserPushEnabled && data.result.newJobs?.[0]) {
            showBrowserNotification(data.result.newJobs[0]);
          }
          setActiveAlert({
            message: `Found ${newCount} new ${countryCfg.name} warehouse listing${newCount === 1 ? '' : 's'}!`,
            jobs: data.result.newJobs || [],
          });
        }
      }
    } catch (err) {
      console.error('Manual check failed', err);
    } finally {
      setIsChecking(false);
    }
  };

  // Simulate New Job listing (Demo Mode only)
  const handleSimulateJob = async () => {
    try {
      setIsSimulating(true);
      const res = await fetch('/api/simulate-job', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ country: selectedCountry }),
      });
      const data = await res.json();

      if (data.success && data.job) {
        await fetchCountryData(selectedCountry, false);
        if (settings.soundEnabled) playAlertSound();
        if (settings.browserPushEnabled) {
          showBrowserNotification(data.job);
        }
        setActiveAlert({
          message: `New ${countryCfg.name} Job Alert: ${data.job.title}`,
          jobs: [data.job],
        });
      }
    } catch (err) {
      console.error('Simulate failed', err);
    } finally {
      setIsSimulating(false);
    }
  };

  // One-click Demo Mode vs Live Mode toggle
  const handleToggleMockMode = async () => {
    const nextMock = !settings.mockMode;
    setSettings(prev => ({ ...prev, mockMode: nextMock }));
    if (!nextMock) {
      setLiveModeWarning(
        `Switched to Live Mode for ${countryCfg.name}. Ensure a valid JSON endpoint URL is configured in Settings.`
      );
      setTimeout(() => setLiveModeWarning(null), 6000);
    } else {
      setLiveModeWarning(null);
    }
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mockMode: nextMock }),
    });
  };

  // Sound toggle
  const handleToggleSound = async () => {
    const updatedSound = !settings.soundEnabled;
    setSettings(prev => ({ ...prev, soundEnabled: updatedSound }));
    if (updatedSound) {
      playAlertSound();
    }
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ soundEnabled: updatedSound }),
    });
  };

  // Save Search handler
  const handleSaveSearch = async (
    name: string,
    alertEnabled: boolean,
    channels: AlertChannel[],
    priority: AlertPriority,
    quietHours: QuietHoursConfig
  ) => {
    const res = await fetch('/api/saved-searches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        countryCode: selectedCountry,
        name,
        filters,
        alertEnabled,
        channels,
        priority,
        quietHours,
      }),
    });
    const data = await res.json();
    if (data.success) {
      setSavedSearches(data.searches);
    } else {
      throw new Error(data.error);
    }
  };

  const handleUpdateSavedSearch = async (id: string, patch: Partial<SavedSearch>) => {
    const res = await fetch(`/api/saved-searches/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...patch, country: selectedCountry }),
    });
    const data = await res.json();
    if (data.success) {
      setSavedSearches(data.searches);
    }
  };

  const handleDeleteSearch = async (id: string) => {
    const res = await fetch(`/api/saved-searches/${id}?country=${selectedCountry}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (data.success) {
      setSavedSearches(data.searches);
    }
  };

  const handleApplySavedSearch = (search: SavedSearch) => {
    setFilters(search.filters);
    setCurrentTab('dashboard');
  };

  const handleMarkAllViewed = async () => {
    try {
      await fetch('/api/mark-viewed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ country: selectedCountry }),
      });
      setJobs(prev => prev.map(j => ({ ...j, isNew: false })));
      setActiveAlert(null);
    } catch (e) {
      console.error('Failed to mark jobs viewed', e);
    }
  };

  const handleSaveSettings = async (updated: Partial<AppSettings>) => {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    const data = await res.json();
    if (data.success) {
      setSettings(data.settings);
    } else {
      throw new Error(data.error || 'Failed to update settings');
    }
  };

  const handleTestTelegram = async (botToken: string, chatId: string) => {
    const res = await fetch('/api/test-telegram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ botToken, chatId }),
    });
    return res.json();
  };

  const handleTestEndpoint = async (
    country: CountryCode,
    sourceUrl: string,
    customHeaders: Record<string, string>
  ) => {
    const res = await fetch('/api/test-endpoint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country, sourceUrl, customHeaders }),
    });
    const data = await res.json();
    return data.testResult;
  };

  const handleExportBackup = async () => {
    const res = await fetch('/api/backup');
    const data = await res.json();
    if (data.success && data.backup) {
      const blob = new Blob([JSON.stringify(data.backup, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `warehousewatch-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const handleImportBackup = async (jsonContent: string) => {
    const parsed = JSON.parse(jsonContent);
    const res = await fetch('/api/backup/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed),
    });
    const data = await res.json();
    if (data.success) {
      setSettings(data.settings);
      setSavedSearches(data.searches);
      await fetchCountryData(selectedCountry, false);
    } else {
      throw new Error(data.error || 'Restore failed');
    }
  };

  return (
    <div
      className={`min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans pb-16 md:pb-0 selection:bg-amber-500 selection:text-slate-950 ${
        theme === 'light' ? 'theme-light' : ''
      }`}
    >
      {/* First-Launch Country Welcome Modal */}
      <WelcomeCountryModal
        isOpen={isWelcomeOpen}
        selectedCountry={selectedCountry}
        onSelectCountry={handleChangeCountry}
        onConfirm={handleConfirmWelcome}
      />

      {/* Sticky Header */}
      <Header
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        selectedCountry={selectedCountry}
        onChangeCountry={handleChangeCountry}
        activeCount={visibleJobs.length}
        favouritesCount={favouritesAndAppliedCount}
        totalHistoryCount={historyJobs.length}
        savedSearchesCount={savedSearches.length}
        lastCheckedAt={settings.lastCheckedAt}
        lastCheckStatus={settings.lastCheckStatus}
        lastCheckError={settings.lastCheckError}
        isChecking={isChecking}
        onCheckNow={handleCheckNow}
        soundEnabled={settings.soundEnabled}
        onToggleSound={handleToggleSound}
        mockMode={settings.mockMode}
        onToggleMockMode={handleToggleMockMode}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        installPrompt={installPrompt}
        onInstallApp={handleInstallApp}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Source Unreachable / Error Banner */}
        {settings.lastCheckStatus === 'error' && settings.lastCheckError && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-200"
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              <div>
                <strong className="font-bold text-white">
                  Source unreachable, showing last known jobs ({countryCfg.name})
                </strong>
                <p className="text-rose-300/90 mt-0.5">{settings.lastCheckError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCurrentTab('settings')}
              className="px-3 py-1.5 rounded-xl font-bold bg-rose-500/20 hover:bg-rose-500/30 text-white border border-rose-500/40 shrink-0"
            >
              Configure Endpoint
            </button>
          </div>
        )}

        {/* Live Mode Warning Banner */}
        {liveModeWarning && (
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{liveModeWarning}</span>
            </div>
            <button
              type="button"
              onClick={() => setCurrentTab('settings')}
              className="underline font-bold text-amber-300"
            >
              Open Settings
            </button>
          </div>
        )}

        {/* TAB 1: DASHBOARD */}
        {currentTab === 'dashboard' && (
          <div className="space-y-5">
            {/* Demo Mode Panel (Houses "Simulate New Job" so it disappears when Demo Mode is OFF) */}
            {settings.mockMode && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-900/90 border border-amber-500/30">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-400 font-bold uppercase tracking-wider text-[10px]">
                    Demo Mode Panel
                  </span>
                  <span className="text-slate-300">
                    Showing realistic sample listings for{' '}
                    <strong className="text-white">
                      {countryCfg.flag} {countryCfg.name}
                    </strong>
                    . Test real-time alerts and chimes anytime:
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSimulateJob}
                    disabled={isSimulating}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <Zap className={`w-3.5 h-3.5 text-amber-400 ${isSimulating ? 'animate-bounce' : ''}`} />
                    <span>{isSimulating ? 'Simulating...' : `Simulate New ${countryCfg.code} Job`}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCurrentTab('settings')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Switch to Live URL</span>
                  </button>
                </div>
              </div>
            )}

            {/* Compact Stats Strip Above Cards */}
            <div
              aria-label="Country Job Statistics"
              className="grid grid-cols-2 lg:grid-cols-4 gap-3"
            >
              <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-400">
                    Total Jobs ({countryCfg.code})
                  </div>
                  <div className="text-lg font-black text-white">{dashboardStats.totalJobs}</div>
                </div>
              </div>

              <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-400">New Today</div>
                  <div className="text-lg font-black text-emerald-400">{dashboardStats.newToday}</div>
                </div>
              </div>

              <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-400">Average Pay</div>
                  <div className="text-base font-black text-amber-400">
                    {dashboardStats.averagePayFormatted}
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-400">Top-Paying Location</div>
                  <div className="text-sm font-bold text-white truncate">
                    {dashboardStats.topPayingLocation}
                  </div>
                </div>
              </div>
            </div>

            {/* New Listings Notification Bar */}
            {newJobsCount > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-transparent border border-amber-500/40 shadow-lg shadow-amber-500/10">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-amber-500 text-slate-950 font-black">
                    <Sparkles className="w-5 h-5 fill-slate-950" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white">
                      {newJobsCount} New {countryCfg.name} Warehouse Listing{newJobsCount === 1 ? '' : 's'} Detected!
                    </h2>
                    <p className="text-xs text-amber-300/90">
                      Appeared since your last review session for {countryCfg.name}.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setFilters(prev => ({ ...prev, onlyNew: true }))}
                    className="flex-1 sm:flex-initial px-3 py-1.5 rounded-xl text-xs font-bold text-amber-300 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40"
                  >
                    Filter Only New
                  </button>
                  <button
                    type="button"
                    onClick={handleMarkAllViewed}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-md shadow-orange-500/20"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Mark All as Viewed</span>
                  </button>
                </div>
              </div>
            )}

            {/* Filter Bar */}
            <FiltersBar
              selectedCountry={selectedCountry}
              filters={filters}
              setFilters={setFilters}
              sortBy={sortBy}
              setSortBy={setSortBy}
              viewMode={viewMode}
              setViewMode={setViewMode}
              savedSearches={savedSearches}
              onSelectSavedSearch={handleApplySavedSearch}
              onOpenSaveModal={() => setIsSaveModalOpen(true)}
              totalMatches={filteredAndSortedJobs.length}
              newMatchesCount={newFilteredCount}
            />

            {/* Skeleton Loading State */}
            {isLoadingJobs ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map(n => (
                  <div
                    key={n}
                    className="h-52 rounded-2xl bg-slate-900/60 border border-slate-800 p-6 animate-pulse space-y-4"
                  >
                    <div className="flex justify-between">
                      <div className="h-5 w-32 bg-slate-800 rounded" />
                      <div className="h-7 w-24 bg-slate-800 rounded" />
                    </div>
                    <div className="h-6 w-3/4 bg-slate-800 rounded" />
                    <div className="h-4 w-1/2 bg-slate-800 rounded" />
                    <div className="h-10 w-full bg-slate-800 rounded-xl mt-4" />
                  </div>
                ))}
              </div>
            ) : filteredAndSortedJobs.length === 0 ? (
              /* Friendly Empty State */
              <div className="text-center py-20 bg-slate-900/40 rounded-2xl border border-slate-800 p-8 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                  <FilterX className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-white">
                  No {countryCfg.name} jobs match your active filters
                </h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Try broadening your search keyword, lowering minimum {countryCfg.currency} pay, or clearing
                  active filters.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setFilters({
                      keyword: '',
                      location: '',
                      shiftType: 'all',
                      minPay: 0,
                      onlyNew: false,
                    })
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear Filters</span>
                </button>
              </div>
            ) : (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                    : 'flex flex-col space-y-3'
                }
              >
                {filteredAndSortedJobs.map(job => (
                  <JobCard
                    key={job.id}
                    job={job}
                    viewMode={viewMode}
                    onUpdateStatus={handleUpdateJobStatus}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: FAVOURITES & APPLIED */}
        {currentTab === 'favourites' && (
          <FavouritesView
            selectedCountry={selectedCountry}
            jobs={jobs}
            onUpdateStatus={handleUpdateJobStatus}
          />
        )}

        {/* TAB 3: SAVED SEARCHES */}
        {currentTab === 'saved' && (
          <SavedSearchesView
            selectedCountry={selectedCountry}
            searches={savedSearches}
            onApplySearch={handleApplySavedSearch}
            onUpdateSearch={handleUpdateSavedSearch}
            onDeleteSearch={handleDeleteSearch}
            onOpenCreateModal={() => setIsSaveModalOpen(true)}
          />
        )}

        {/* TAB 4: HISTORY ARCHIVE */}
        {currentTab === 'history' && (
          <HistoryView selectedCountry={selectedCountry} jobs={historyJobs} />
        )}

        {/* TAB 5: SETTINGS */}
        {currentTab === 'settings' && (
          <SettingsView
            settings={settings}
            selectedCountry={selectedCountry}
            onChangeCountry={handleChangeCountry}
            onSaveSettings={handleSaveSettings}
            onTestTelegram={handleTestTelegram}
            onTestEndpoint={handleTestEndpoint}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onOpenGuide={() => setCurrentTab('guide')}
          />
        )}

        {/* TAB 6: DEVTOOLS API GUIDE */}
        {currentTab === 'guide' && (
          <DevToolsGuideModal onGoToSettings={() => setCurrentTab('settings')} />
        )}
      </main>

      {/* Save Search Modal */}
      <SavedSearchesModal
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        selectedCountry={selectedCountry}
        currentFilters={filters}
        onSave={handleSaveSearch}
      />

      {/* Floating In-App Alert Banner */}
      {activeAlert && (
        <AlertBanner
          message={activeAlert.message}
          jobs={activeAlert.jobs}
          onDismiss={() => setActiveAlert(null)}
          onViewJobs={() => {
            setCurrentTab('dashboard');
            setFilters(prev => ({ ...prev, onlyNew: true }));
            setActiveAlert(null);
          }}
        />
      )}

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-400">WarehouseWatch</span>
            <span>•</span>
            <span>
              Monitoring {countryCfg.flag} {countryCfg.name} ({countryCfg.currency})
            </span>
          </div>
          <div>
            Polite rate-limiting enforced (min 5 min interval) • Exponential backoff • Server-side CORS bypass
          </div>
        </div>
      </footer>
    </div>
  );
}
