/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  RefreshCw,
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
  Heart,
  Sun,
  Moon,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { CountryCode } from '../types/job';
import { COUNTRIES_CONFIG, getCountryConfig } from '../config/countries';

export type NavTab = 'dashboard' | 'favourites' | 'saved' | 'history' | 'settings' | 'guide';

interface HeaderProps {
  currentTab: NavTab;
  setCurrentTab: (tab: NavTab) => void;
  selectedCountry: CountryCode;
  onChangeCountry: (country: CountryCode) => void;
  activeCount: number;
  favouritesCount: number;
  totalHistoryCount: number;
  savedSearchesCount: number;
  lastCheckedAt: string | null;
  lastCheckStatus: 'success' | 'error' | 'idle' | 'checking';
  lastCheckError?: string;
  isChecking: boolean;
  onCheckNow: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  mockMode: boolean;
  onToggleMockMode: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  installPrompt: any;
  onInstallApp: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setCurrentTab,
  selectedCountry,
  onChangeCountry,
  activeCount,
  favouritesCount,
  totalHistoryCount,
  savedSearchesCount,
  lastCheckedAt,
  lastCheckStatus,
  lastCheckError,
  isChecking,
  onCheckNow,
  soundEnabled,
  onToggleSound,
  mockMode,
  onToggleMockMode,
  theme,
  onToggleTheme,
  installPrompt,
  onInstallApp,
}) => {
  const countryCfg = getCountryConfig(selectedCountry);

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
    <>
      <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/80 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between py-3 gap-3">
            {/* Logo & Selected Country Badge */}
            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setCurrentTab('dashboard')}
                className="flex items-center space-x-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-xl"
              >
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
                    <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-slate-800 text-amber-400 border border-slate-700">
                      {countryCfg.flag} {countryCfg.code}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 hidden sm:block">
                    Amazon {countryCfg.name} Fulfilment Radar
                  </p>
                </div>
              </button>
            </div>

            {/* Center: Country Selector Dropdown + Status Pill + Demo/Live Switch */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Country Selector Dropdown */}
              <div className="relative flex items-center">
                <label htmlFor="header-country-select" className="sr-only">
                  Select Country
                </label>
                <select
                  id="header-country-select"
                  aria-label="Select Country"
                  value={selectedCountry}
                  onChange={e => onChangeCountry(e.target.value as CountryCode)}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-full px-3.5 py-1.5 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer transition-colors"
                >
                  {COUNTRIES_CONFIG.map(c => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name} ({c.currencySymbol})
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Pill */}
              <div className="flex items-center space-x-2 text-xs bg-slate-900/90 border border-slate-800 rounded-full px-3 py-1.5 shadow-inner">
                <Radio
                  className={`w-3.5 h-3.5 ${
                    isChecking
                      ? 'text-amber-400 animate-spin'
                      : lastCheckStatus === 'error'
                      ? 'text-rose-500'
                      : 'text-emerald-400 animate-pulse'
                  }`}
                />
                <span className="font-medium text-slate-200 hidden sm:inline">
                  {isChecking
                    ? 'Checking...'
                    : lastCheckStatus === 'error'
                    ? 'Source Error'
                    : 'Active'}
                </span>
                <span className="text-slate-600 hidden sm:inline">|</span>
                <span className="text-slate-300">
                  Last checked: <strong className="text-white font-semibold">{formatRelativeTime(lastCheckedAt)}</strong>
                </span>
                {lastCheckError && (
                  <span title={lastCheckError} className="text-rose-400 flex items-center gap-1 cursor-help">
                    <AlertCircle className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>

              {/* One-click Demo Mode vs Live Mode switch */}
              <button
                type="button"
                onClick={onToggleMockMode}
                title={
                  mockMode
                    ? 'Currently in Demo Mode using sample jobs. Click to switch to Live Mode.'
                    : 'Currently in Live Mode polling your configured endpoint. Click to switch to Demo Mode.'
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  mockMode
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/40 hover:bg-amber-500/25'
                    : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/25'
                }`}
              >
                {mockMode ? (
                  <>
                    <ToggleLeft className="w-4 h-4" />
                    <span>Demo Mode</span>
                  </>
                ) : (
                  <>
                    <ToggleRight className="w-4 h-4" />
                    <span>Live Mode</span>
                  </>
                )}
              </button>
            </div>

            {/* Tidy Right Action Area: Theme Toggle, Sound Toggle, Check Now */}
            <div className="flex items-center space-x-2">
              {installPrompt && (
                <button
                  type="button"
                  onClick={onInstallApp}
                  className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-amber-400 hover:bg-slate-700 border border-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <Download className="w-3.5 h-3.5" />
                  Install App
                </button>
              )}

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
                title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
                className="p-2 rounded-lg border bg-slate-900 border-slate-800 text-slate-300 hover:text-amber-400 hover:border-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Mute alert chime' : 'Enable alert chime'}
                title={soundEnabled ? 'Sound alerts ON (click to mute)' : 'Sound alerts MUTED'}
                className={`p-2 rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  soundEnabled
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={onCheckNow}
                disabled={isChecking}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-md shadow-orange-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
                <span>{isChecking ? 'Checking...' : 'Check Now'}</span>
              </button>
            </div>
          </div>

          {/* Desktop Tab Navigation */}
          <nav
            aria-label="Main Navigation"
            className="hidden md:flex space-x-1 border-t border-slate-800/60 pt-2 pb-1 overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={() => setCurrentTab('dashboard')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                currentTab === 'dashboard'
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard ({countryCfg.code})</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  currentTab === 'dashboard'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {activeCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab('favourites')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                currentTab === 'favourites'
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Heart className="w-4 h-4" />
              <span>Favourites & Applied</span>
              {favouritesCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    currentTab === 'favourites'
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {favouritesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab('saved')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                currentTab === 'saved'
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <BookmarkCheck className="w-4 h-4" />
              <span>Saved Searches</span>
              {savedSearchesCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    currentTab === 'saved'
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {savedSearchesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab('history')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                currentTab === 'history'
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <History className="w-4 h-4" />
              <span>History Archive</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  currentTab === 'history'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {totalHistoryCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab('settings')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                currentTab === 'settings'
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>Settings & Telegram</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab('guide')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                currentTab === 'guide'
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Code2 className="w-4 h-4" />
              <span>DevTools API Guide</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-5 px-1 py-1"
      >
        <button
          type="button"
          onClick={() => setCurrentTab('dashboard')}
          className={`flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[11px] font-semibold transition-colors ${
            currentTab === 'dashboard' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'
          }`}
        >
          <LayoutDashboard className="w-4 h-4 mb-0.5" />
          <span>Jobs ({activeCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab('favourites')}
          className={`flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[11px] font-semibold transition-colors ${
            currentTab === 'favourites' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'
          }`}
        >
          <Heart className="w-4 h-4 mb-0.5" />
          <span>Saved ({favouritesCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab('saved')}
          className={`flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[11px] font-semibold transition-colors ${
            currentTab === 'saved' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'
          }`}
        >
          <BookmarkCheck className="w-4 h-4 mb-0.5" />
          <span>Alerts</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab('history')}
          className={`flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[11px] font-semibold transition-colors ${
            currentTab === 'history' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'
          }`}
        >
          <History className="w-4 h-4 mb-0.5" />
          <span>History</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab('settings')}
          className={`flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[11px] font-semibold transition-colors ${
            currentTab === 'settings' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400'
          }`}
        >
          <Sliders className="w-4 h-4 mb-0.5" />
          <span>Settings</span>
        </button>
      </nav>
    </>
  );
};
