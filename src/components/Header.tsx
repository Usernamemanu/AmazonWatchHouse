/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  RefreshCw,
  Zap,
  Volume2,
  VolumeX,
  Sliders,
  History,
  BookmarkCheck,
  LayoutDashboard,
  Code2,
  Package,
  Radio,
  AlertCircle,
  Download,
} from 'lucide-react';

interface HeaderProps {
  currentTab: 'dashboard' | 'saved' | 'history' | 'settings' | 'guide';
  setCurrentTab: (tab: 'dashboard' | 'saved' | 'history' | 'settings' | 'guide') => void;
  activeCount: number;
  totalHistoryCount: number;
  savedSearchesCount: number;
  lastCheckedAt: string | null;
  lastCheckStatus: 'success' | 'error' | 'idle' | 'checking';
  lastCheckError?: string;
  isChecking: boolean;
  onCheckNow: () => void;
  onSimulateJob: () => void;
  isSimulating: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  mockMode: boolean;
  installPrompt: any;
  onInstallApp: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setCurrentTab,
  activeCount,
  totalHistoryCount,
  savedSearchesCount,
  lastCheckedAt,
  lastCheckStatus,
  lastCheckError,
  isChecking,
  onCheckNow,
  onSimulateJob,
  isSimulating,
  soundEnabled,
  onToggleSound,
  mockMode,
  installPrompt,
  onInstallApp,
}) => {
  // Format relative time
  const formatRelativeTime = (isoString: string | null) => {
    if (!isoString) return 'Never checked';
    const diffMs = Date.now() - new Date(isoString).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins === 1) return '1 min ago';
    if (diffMins < 60) return `${diffMins} min ago`;
    const diffHours = Math.floor(diffMins / 60);
    return `${diffHours} hr ago`;
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 shadow-lg">
      {/* Top Banner / Status Strip */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between py-3 gap-3">
          
          {/* Logo & Branding */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setCurrentTab('dashboard')}>
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 shadow-md shadow-orange-500/20 text-slate-950 font-bold">
              <Package className="w-5 h-5 text-slate-950" />
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
              </span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-black tracking-tight text-white">
                  Warehouse<span className="text-amber-500">Watch</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  {mockMode ? 'Demo Mode' : 'Live Poller'}
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Amazon Warehouse & Fulfillment Radar
              </p>
            </div>
          </div>

          {/* Center Status Pill */}
          <div className="flex items-center space-x-2 text-xs bg-slate-900/90 border border-slate-800 rounded-full px-3 py-1.5 shadow-inner">
            <Radio className={`w-3.5 h-3.5 ${isChecking ? 'text-amber-400 animate-spin' : lastCheckStatus === 'error' ? 'text-rose-500' : 'text-emerald-400 animate-pulse'}`} />
            <span className="text-slate-400 hidden md:inline">Status:</span>
            <span className="font-medium text-slate-200">
              {isChecking ? 'Checking Amazon...' : lastCheckStatus === 'error' ? 'Error checking source' : 'Monitoring Active'}
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-400">
              Last checked: <strong className="text-slate-300 font-semibold">{formatRelativeTime(lastCheckedAt)}</strong>
            </span>
            {lastCheckError && (
              <span title={lastCheckError} className="text-rose-400 flex items-center gap-1 cursor-help">
                <AlertCircle className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          {/* Top Actions: Check Now, Simulate Test Job, Sound Toggle */}
          <div className="flex items-center space-x-2">
            {installPrompt && (
              <button
                type="button"
                onClick={onInstallApp}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-amber-400 hover:bg-slate-700 border border-slate-700 transition-colors"
                title="Install as Progressive Web App"
              >
                <Download className="w-3.5 h-3.5" />
                Install App
              </button>
            )}

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute alert chime' : 'Enable alert chime'}
              title={soundEnabled ? 'Sound alerts ON (click to mute)' : 'Sound alerts MUTED (click to enable)'}
              className={`p-2 rounded-lg border transition-colors ${
                soundEnabled
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                  : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Simulate Job Test Button */}
            <button
              type="button"
              onClick={onSimulateJob}
              disabled={isSimulating}
              title="Simulate a new job posting instantly to test audio chimes and in-app alert banners"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 hover:text-white transition-colors disabled:opacity-50"
            >
              <Zap className={`w-3.5 h-3.5 text-amber-400 ${isSimulating ? 'animate-bounce' : ''}`} />
              <span className="hidden sm:inline">Simulate New Job</span>
              <span className="sm:hidden">Test</span>
            </button>

            {/* Check Now Button */}
            <button
              type="button"
              onClick={onCheckNow}
              disabled={isChecking}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-md shadow-orange-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
              <span>{isChecking ? 'Checking...' : 'Check Now'}</span>
            </button>
          </div>

        </div>

        {/* Tab Navigation */}
        <nav className="flex space-x-1 border-t border-slate-800/60 pt-2 pb-1 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setCurrentTab('dashboard')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              currentTab === 'dashboard'
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
              currentTab === 'dashboard' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'
            }`}>
              {activeCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentTab('saved')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              currentTab === 'saved'
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <BookmarkCheck className="w-4 h-4" />
            <span>Saved Searches</span>
            {savedSearchesCount > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                currentTab === 'saved' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'
              }`}>
                {savedSearchesCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCurrentTab('history')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              currentTab === 'history'
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <History className="w-4 h-4" />
            <span>History Archive</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
              currentTab === 'history' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'
            }`}>
              {totalHistoryCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentTab('settings')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              currentTab === 'settings'
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Settings & Telegram</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentTab('guide')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              currentTab === 'guide'
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Code2 className="w-4 h-4" />
            <span>DevTools API Guide</span>
          </button>
        </nav>
      </div>
    </header>
  );
};
