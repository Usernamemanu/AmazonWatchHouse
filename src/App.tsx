/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Header } from './components/Header';
import { JobCard } from './components/JobCard';
import { FiltersBar } from './components/FiltersBar';
import { SavedSearchesModal } from './components/SavedSearchesModal';
import { SavedSearchesView } from './components/SavedSearchesView';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { DevToolsGuideModal } from './components/DevToolsGuideModal';
import { AlertBanner } from './components/AlertBanner';
import { Job, FilterOptions, SavedSearch, AppSettings } from './types/job';
import { filterJobs } from './utils/filterJobs';
import { playAlertSound } from './utils/audioAlert';
import { showBrowserNotification } from './utils/browserNotifications';
import {
  PackageSearch,
  RotateCcw,
  Sparkles,
  CheckCircle,
  Eye,
  FilterX,
} from 'lucide-react';

export default function App() {
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'saved' | 'history' | 'settings' | 'guide'>('dashboard');

  // Core Data States
  const [jobs, setJobs] = useState<Job[]>([]);
  const [historyJobs, setHistoryJobs] = useState<Job[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    mockMode: true,
    sourceUrl: 'https://hiring.amazon.com/api/jobs/search?locale=en-US',
    customHeaders: {},
    checkIntervalMinutes: 10,
    telegramBotToken: '',
    telegramChatId: '',
    telegramAlertsEnabled: false,
    browserPushEnabled: true,
    soundEnabled: true,
    lastCheckedAt: null,
    lastCheckStatus: 'idle',
    autoCheckEnabled: true,
  });

  // UI States
  const [isChecking, setIsChecking] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [activeAlert, setActiveAlert] = useState<{ message: string; jobs: Job[] } | null>(null);
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  // Filter States
  const [filters, setFilters] = useState<FilterOptions>({
    keyword: '',
    location: '',
    shiftType: 'all',
    minPay: 0,
    onlyNew: false,
  });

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

  // Initial Fetch of Data
  const fetchData = useCallback(async () => {
    try {
      const [jobsRes, historyRes, searchesRes, settingsRes] = await Promise.all([
        fetch('/api/jobs').then(r => r.json()),
        fetch('/api/history').then(r => r.json()),
        fetch('/api/saved-searches').then(r => r.json()),
        fetch('/api/settings').then(r => r.json()),
      ]);

      if (jobsRes.success) setJobs(jobsRes.jobs);
      if (historyRes.success) setHistoryJobs(historyRes.jobs);
      if (searchesRes.success) setSavedSearches(searchesRes.searches);
      if (settingsRes.success) setSettings(settingsRes.settings);
    } catch (err) {
      console.error('Failed to load initial data', err);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Periodic polling for frontend view sync (every 30 seconds)
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/jobs');
        const data = await res.json();
        if (data.success) {
          setJobs(data.jobs);
          if (data.lastCheckedAt) {
            setSettings(prev => ({
              ...prev,
              lastCheckedAt: data.lastCheckedAt,
              lastCheckStatus: data.lastCheckStatus,
              lastCheckError: data.lastCheckError,
            }));
          }
        }
      } catch (e) {
        // Silent background sync
      }
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // Filtered active jobs on Dashboard
  const filteredJobs = useMemo(() => {
    return filterJobs(jobs, filters);
  }, [jobs, filters]);

  const newJobsCount = useMemo(() => {
    return jobs.filter(j => j.isNew).length;
  }, [jobs]);

  const newFilteredCount = useMemo(() => {
    return filteredJobs.filter(j => j.isNew).length;
  }, [filteredJobs]);

  // Manual Check Now trigger
  const handleCheckNow = async () => {
    try {
      setIsChecking(true);
      const res = await fetch('/api/check', { method: 'POST' });
      const data = await res.json();

      if (data.success && data.result) {
        const newCount = data.result.newJobsCount;
        await fetchData();

        if (newCount > 0) {
          if (settings.soundEnabled) playAlertSound();
          if (settings.browserPushEnabled && data.result.newJobs?.[0]) {
            showBrowserNotification(data.result.newJobs[0]);
          }
          setActiveAlert({
            message: `Found ${newCount} new Amazon warehouse job listing${newCount === 1 ? '' : 's'}!`,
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

  // Simulate New Job listing (Interactive test)
  const handleSimulateJob = async () => {
    try {
      setIsSimulating(true);
      const res = await fetch('/api/simulate-job', { method: 'POST' });
      const data = await res.json();

      if (data.success && data.job) {
        await fetchData();
        if (settings.soundEnabled) playAlertSound();
        if (settings.browserPushEnabled) {
          showBrowserNotification(data.job);
        }
        setActiveAlert({
          message: `Simulated Job Alert: ${data.job.title}`,
          jobs: [data.job],
        });
      }
    } catch (err) {
      console.error('Simulate failed', err);
    } finally {
      setIsSimulating(false);
    }
  };

  // Sound toggle
  const handleToggleSound = async () => {
    const updatedSound = !settings.soundEnabled;
    setSettings(prev => ({ ...prev, soundEnabled: updatedSound }));
    if (updatedSound) {
      playAlertSound(); // provide audible confirmation
    }
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ soundEnabled: updatedSound }),
    });
  };

  // Save Search handler
  const handleSaveSearch = async (name: string, alertEnabled: boolean) => {
    const res = await fetch('/api/saved-searches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, filters, alertEnabled }),
    });
    const data = await res.json();
    if (data.success) {
      setSavedSearches(data.searches);
    } else {
      throw new Error(data.error);
    }
  };

  // Delete Search handler
  const handleDeleteSearch = async (id: string) => {
    const res = await fetch(`/api/saved-searches/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      setSavedSearches(data.searches);
    }
  };

  // Apply a Saved Search to Dashboard filters
  const handleApplySavedSearch = (search: SavedSearch) => {
    setFilters(search.filters);
    setCurrentTab('dashboard');
  };

  // Mark all new jobs as viewed
  const handleMarkAllViewed = async () => {
    try {
      await fetch('/api/mark-viewed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      setJobs(prev => prev.map(j => ({ ...j, isNew: false })));
      setActiveAlert(null);
    } catch (e) {
      console.error('Failed to mark jobs viewed', e);
    }
  };

  // Save Settings handler
  const handleSaveSettings = async (updated: AppSettings) => {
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

  // Test Telegram connection
  const handleTestTelegram = async (botToken: string, chatId: string) => {
    const res = await fetch('/api/test-telegram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ botToken, chatId }),
    });
    return res.json();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      
      {/* Sticky Header */}
      <Header
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        activeCount={jobs.length}
        totalHistoryCount={historyJobs.length}
        savedSearchesCount={savedSearches.length}
        lastCheckedAt={settings.lastCheckedAt}
        lastCheckStatus={settings.lastCheckStatus}
        lastCheckError={settings.lastCheckError}
        isChecking={isChecking}
        onCheckNow={handleCheckNow}
        onSimulateJob={handleSimulateJob}
        isSimulating={isSimulating}
        soundEnabled={settings.soundEnabled}
        onToggleSound={handleToggleSound}
        mockMode={settings.mockMode}
        installPrompt={installPrompt}
        onInstallApp={handleInstallApp}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* TAB 1: DASHBOARD */}
        {currentTab === 'dashboard' && (
          <div className="space-y-6">
            
            {/* Top Alert / New Badge Summary Bar */}
            {newJobsCount > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-transparent border border-amber-500/40 shadow-lg shadow-amber-500/10">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-amber-500 text-slate-950 font-black">
                    <Sparkles className="w-5 h-5 fill-slate-950" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {newJobsCount} New Amazon Warehouse Listing{newJobsCount === 1 ? '' : 's'} Detected!
                    </h3>
                    <p className="text-xs text-amber-300/90">
                      These jobs appeared since your last review session.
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
              filters={filters}
              setFilters={setFilters}
              savedSearches={savedSearches}
              onSelectSavedSearch={handleApplySavedSearch}
              onOpenSaveModal={() => setIsSaveModalOpen(true)}
              totalMatches={filteredJobs.length}
              newMatchesCount={newFilteredCount}
            />

            {/* Job Listings List / Cards Grid */}
            {filteredJobs.length === 0 ? (
              <div className="text-center py-20 bg-slate-900/40 rounded-2xl border border-slate-800 p-8 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto text-slate-500">
                  <FilterX className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-white">No jobs match your active filters</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Try broadening your search keyword, lowering minimum pay, or resetting the shift type filter.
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
                  <span>Reset All Filters</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredJobs.map(job => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            )}

          </div>
        )}

        {/* TAB 2: SAVED SEARCHES */}
        {currentTab === 'saved' && (
          <SavedSearchesView
            searches={savedSearches}
            onApplySearch={handleApplySavedSearch}
            onDeleteSearch={handleDeleteSearch}
            onOpenCreateModal={() => setIsSaveModalOpen(true)}
          />
        )}

        {/* TAB 3: HISTORY */}
        {currentTab === 'history' && (
          <HistoryView jobs={historyJobs} />
        )}

        {/* TAB 4: SETTINGS */}
        {currentTab === 'settings' && (
          <SettingsView
            settings={settings}
            onSaveSettings={handleSaveSettings}
            onTestTelegram={handleTestTelegram}
            onOpenGuide={() => setCurrentTab('guide')}
          />
        )}

        {/* TAB 5: DEVTOOLS API GUIDE */}
        {currentTab === 'guide' && (
          <DevToolsGuideModal onGoToSettings={() => setCurrentTab('settings')} />
        )}

      </main>

      {/* Save Search Modal */}
      <SavedSearchesModal
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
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

      {/* Clean Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-600">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-400">WarehouseWatch</span>
            <span>•</span>
            <span>Amazon Fulfillment Job Radar &amp; Alert Engine</span>
          </div>
          <div>
            Polite rate-limiting enforced (min 5 min interval) • Server-side CORS bypass
          </div>
        </div>
      </footer>

    </div>
  );
}
