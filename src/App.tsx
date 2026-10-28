/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertCircle,
  ArrowUp,
  BellRing,
  Bookmark,
  Briefcase,
  Compass,
  ExternalLink,
  Plus,
  Settings as SettingsIcon,
  Sparkles,
} from 'lucide-react';
import {
  AppSettings,
  BulkManualImportInput,
  CheckResult,
  FilterOptions,
  Job,
  JobSegment,
  JobUserStatus,
  ManualImportInput,
  SavedSearch,
  SearchPlaceholderContext,
  SortOption,
  TrackedJobStatusMap,
} from './types/job';
import {
  DEFAULT_UK_SAVED_SEARCHES,
  INITIAL_UK_JOBS,
  OFFICIAL_UK_ALERTS_URL,
} from './config/ukData';
import {
  PAGE_SIZE,
  attachJobDistances,
  calculateVirtualWindow,
  computeSegmentCounts,
  filterJobs,
  filterJobsBySegment,
  filterJobsWithNearestFallback,
  filterUnalertedJobs,
  getJobTrackedStatus,
  isWithinQuietHours,
  paginateJobs,
  resolveUkLocationCoordinates,
  sortJobs,
  updateTrackedStatusMap,
} from './utils/filterJobs';
import { DEFAULT_SEARCH_CONTEXT } from './utils/jobMapper';
import { playAlertSound } from './utils/audioAlert';
import { Header } from './components/Header';
import { FiltersBar } from './components/FiltersBar';
import { JobCard } from './components/JobCard';

// Lazy-load non-essential screens (Settings & Manual Import modal)
const LazySettingsView = lazy(() => import('./components/SettingsView'));
const LazyManualImportModal = lazy(
  () => import('./components/ManualImportModal')
);

const CACHE_JOBS_KEY = 'ww_uk_cached_jobs_v4';
const CACHE_STATUSES_KEY = 'ww_uk_tracked_statuses_v4';
const CACHE_SAVED_SEARCHES_KEY = 'ww_uk_saved_searches_v4';
const LAST_FILTERS_KEY = 'ww_uk_last_filters_v4';
const ALERTED_IDS_KEY = 'ww_uk_alerted_ids_v4';

const DEFAULT_FILTERS: FilterOptions = {
  keyword: '',
  locationQuery: '',
  userLat: undefined,
  userLng: undefined,
  userLocationLabel: undefined,
  radiusMiles: 15,
  shiftType: 'all',
  minPay: 0,
  onlyNew: false,
};

function readLocalCache<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Instant startup from cached state
  const [visibleJobs, setVisibleJobs] = useState<Job[]>(() =>
    readLocalCache<Job[]>(CACHE_JOBS_KEY, INITIAL_UK_JOBS)
  );
  const [queuedNewJobs, setQueuedNewJobs] = useState<Job[]>([]);
  // Store ONLY IDs and status flags for tracked jobs
  const [trackedStatuses, setTrackedStatuses] = useState<TrackedJobStatusMap>(
    () => readLocalCache<TrackedJobStatusMap>(CACHE_STATUSES_KEY, {})
  );
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>(() =>
    readLocalCache<SavedSearch[]>(
      CACHE_SAVED_SEARCHES_KEY,
      DEFAULT_UK_SAVED_SEARCHES
    )
  );
  const [filters, setFilters] = useState<FilterOptions>(() => ({
    ...DEFAULT_FILTERS,
    ...readLocalCache<Partial<FilterOptions>>(LAST_FILTERS_KEY, {}),
  }));
  const [sortBy, setSortBy] = useState<SortOption>('nearest');
  const [activeSegment, setActiveSegment] = useState<JobSegment>('all');

  const [settings, setSettings] = useState<AppSettings>({
    defaultPostcode: 'RM18',
    mockMode: true,
    autoRefreshEnabled: true,
    refreshIntervalSeconds: 10,
    soundEnabled: true,
    browserPushEnabled: true,
    telegramAlertsEnabled: false,
    telegramChatId: '',
    quietHours: {
      enabled: false,
      startTime: '22:00',
      endTime: '07:00',
    },
    lastCheckedAt: new Date().toISOString(),
  });

  // UI view state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isManualImportOpen, setIsManualImportOpen] = useState(false);
  const [isSavedDropdownOpen, setIsSavedDropdownOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Pagination (20 per page) + Virtualisation state
  const [pagesLoaded, setPagesLoaded] = useState(1);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(
    typeof window !== 'undefined' ? window.innerHeight : 900
  );

  // Tab visibility & scroll activity flags for pausing the 10-second background check
  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [isScrolling, setIsScrolling] = useState(false);

  const visibleJobIdsRef = useRef<Set<string>>(
    new Set(visibleJobs.map((j) => j.id))
  );
  const queuedJobIdsRef = useRef<Set<string>>(new Set());
  const scrollTimeoutRef = useRef<number | null>(null);
  const infiniteScrollSentinelRef = useRef<HTMLDivElement>(null);

  // Persist lightweight caches so the app opens instantly on next visit
  useEffect(() => {
    try {
      localStorage.setItem(CACHE_JOBS_KEY, JSON.stringify(visibleJobs));
    } catch {
      // ignore storage quota errors
    }
  }, [visibleJobs]);

  useEffect(() => {
    try {
      localStorage.setItem(CACHE_STATUSES_KEY, JSON.stringify(trackedStatuses));
    } catch {
      // ignore storage quota errors
    }
  }, [trackedStatuses]);

  useEffect(() => {
    try {
      localStorage.setItem(
        CACHE_SAVED_SEARCHES_KEY,
        JSON.stringify(savedSearches)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [savedSearches]);

  useEffect(() => {
    try {
      localStorage.setItem(LAST_FILTERS_KEY, JSON.stringify(filters));
    } catch {
      // ignore storage quota errors
    }
  }, [filters]);

  // Reset pagination to page 1 when filters, segment, or sort order changes
  useEffect(() => {
    setPagesLoaded(1);
  }, [filters, activeSegment, sortBy]);

  // Monitor browser tab visibility (pause 10s check when tab is hidden)
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Monitor scroll activity (pause 10s check while scrolling + update virtual window)
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolling(true);
      setScrollTop(window.scrollY);
      if (scrollTimeoutRef.current) {
        window.clearTimeout(scrollTimeoutRef.current);
      }
      scrollTimeoutRef.current = window.setTimeout(() => {
        setIsScrolling(false);
      }, 800);
    };

    const handleResize = () => {
      setViewportHeight(window.innerHeight);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Initial sync with server
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/jobs');
        if (!res.ok) throw new Error('Unable to load jobs from server.');
        const data = await res.json();
        if (cancelled) return;

        if (Array.isArray(data.jobs) && data.jobs.length > 0) {
          setVisibleJobs(data.jobs);
          visibleJobIdsRef.current = new Set(data.jobs.map((j: Job) => j.id));
        }
        if (data.trackedStatuses && typeof data.trackedStatuses === 'object') {
          setTrackedStatuses(data.trackedStatuses);
        }
        if (Array.isArray(data.savedSearches)) {
          setSavedSearches(data.savedSearches);
        }
        if (data.settings) {
          setSettings(data.settings);
        }
        setErrorMessage(null);
      } catch {
        // Keep cached jobs on screen if offline
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Compute current search coordinates ({{lat}}, {{lng}}) from filters or default postcode
  const currentSearchContext = useMemo<SearchPlaceholderContext>(() => {
    if (
      typeof filters.userLat === 'number' &&
      typeof filters.userLng === 'number'
    ) {
      return {
        lat: filters.userLat,
        lng: filters.userLng,
        radiusMiles: filters.radiusMiles || 15,
        keyword: filters.keyword || '',
        locationQuery:
          filters.userLocationLabel || filters.locationQuery || 'My Location',
      };
    }

    const queryToResolve =
      filters.locationQuery.trim() || settings.defaultPostcode || 'RM18';
    const resolved = resolveUkLocationCoordinates(queryToResolve);

    return {
      lat: resolved?.lat ?? DEFAULT_SEARCH_CONTEXT.lat,
      lng: resolved?.lng ?? DEFAULT_SEARCH_CONTEXT.lng,
      radiusMiles: filters.radiusMiles || 15,
      keyword: filters.keyword || '',
      locationQuery: resolved?.town || queryToResolve,
    };
  }, [
    filters.userLat,
    filters.userLng,
    filters.userLocationLabel,
    filters.locationQuery,
    filters.radiusMiles,
    filters.keyword,
    settings.defaultPostcode,
  ]);

  // Trigger sound + browser push notification when new jobs match saved searches
  const triggerNewJobsAlert = useCallback(
    (
      freshJobs: Job[],
      currentSearches: SavedSearch[],
      currentSettings: AppSettings
    ) => {
      if (freshJobs.length === 0) return;

      const alreadyAlerted = readLocalCache<string[]>(ALERTED_IDS_KEY, []);
      const unalertedJobs = filterUnalertedJobs(freshJobs, alreadyAlerted);
      if (unalertedJobs.length === 0) return;

      const nextAlerted = Array.from(
        new Set([...alreadyAlerted, ...unalertedJobs.map((j) => j.id)])
      );
      try {
        localStorage.setItem(ALERTED_IDS_KEY, JSON.stringify(nextAlerted));
      } catch {
        // ignore
      }

      if (isWithinQuietHours(currentSettings.quietHours)) return;

      const activeAlertSearches = currentSearches.filter((s) => s.alertEnabled);
      let matchedJobs = unalertedJobs;

      if (activeAlertSearches.length > 0) {
        const matchedMap = new Map<string, Job>();
        for (const search of activeAlertSearches) {
          if (isWithinQuietHours(search.quietHours)) continue;
          const matches = filterJobs(unalertedJobs, search.filters);
          matches.forEach((m) => matchedMap.set(m.id, m));
        }
        if (matchedMap.size > 0) {
          matchedJobs = Array.from(matchedMap.values());
        }
      }

      if (currentSettings.soundEnabled) {
        playAlertSound();
      }

      if (
        currentSettings.browserPushEnabled &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        const first = matchedJobs[0];
        new Notification(`WarehouseWatch: ${matchedJobs.length} new UK job(s)`, {
          body: `${first.title} — ${first.location} (${first.site}) · ${first.pay}`,
        });
      }
    },
    []
  );

  // Enqueue discovered jobs into the staging banner without moving the visible list
  const enqueueDiscoveredJobs = useCallback(
    (
      incomingJobs: Job[],
      currentSearches: SavedSearch[],
      currentSettings: AppSettings
    ) => {
      const brandNew: Job[] = [];
      for (const job of incomingJobs) {
        if (
          !visibleJobIdsRef.current.has(job.id) &&
          !queuedJobIdsRef.current.has(job.id)
        ) {
          queuedJobIdsRef.current.add(job.id);
          brandNew.push({ ...job, isNew: true });
        }
      }

      if (brandNew.length > 0) {
        setQueuedNewJobs((prev) => [...brandNew, ...prev]);
        triggerNewJobsAlert(brandNew, currentSearches, currentSettings);
      }
    },
    [triggerNewJobsAlert]
  );

  // Reveal staged jobs only when the user taps the "X new, tap to show" banner
  const handleRevealQueuedJobs = () => {
    if (queuedNewJobs.length === 0) return;

    setVisibleJobs((prev) => {
      const existingIds = new Set(prev.map((j) => j.id));
      const uniqueQueued = queuedNewJobs.filter((j) => !existingIds.has(j.id));
      const merged = [...uniqueQueued, ...prev];
      visibleJobIdsRef.current = new Set(merged.map((j) => j.id));
      return merged;
    });

    queuedJobIdsRef.current.clear();
    setQueuedNewJobs([]);
  };

  // 10-second background check (pauses when browser tab is hidden or user is scrolling)
  useEffect(() => {
    if (!settings.autoRefreshEnabled || isTabHidden || isScrolling) {
      return;
    }

    const timer = window.setTimeout(async () => {
      if (document.hidden || isScrolling) return;
      try {
        const res = await fetch('/api/jobs');
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.jobs)) {
          enqueueDiscoveredJobs(
            data.jobs,
            savedSearches,
            data.settings || settings
          );
        }
      } catch {
        // Silent background poll failure
      }
    }, 10000);

    return () => window.clearTimeout(timer);
  }, [
    settings,
    savedSearches,
    isTabHidden,
    isScrolling,
    enqueueDiscoveredJobs,
  ]);

  // Simulate new job (stages into "X new, tap to show" banner so user can test without list jumping)
  const handleSimulateNewJob = async () => {
    try {
      setErrorMessage(null);
      const res = await fetch('/api/simulate-job', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error('Could not simulate a new UK job.');
      const data: { result: CheckResult; settings: AppSettings } =
        await res.json();
      if (data.settings) setSettings(data.settings);
      if (data.result?.allActiveJobs) {
        enqueueDiscoveredJobs(
          data.result.allActiveJobs,
          savedSearches,
          data.settings || settings
        );
      }
    } catch {
      setErrorMessage('Could not simulate a new job. Please try again.');
    }
  };

  // Update lightweight tracked status map (Opened, Applied, Skip, Favourite)
  const handleJobStatusChange = useCallback(
    async (jobId: string, nextStatus: JobUserStatus) => {
      setTrackedStatuses((prev) =>
        updateTrackedStatusMap(prev, jobId, nextStatus)
      );
      try {
        await fetch(`/api/jobs/${encodeURIComponent(jobId)}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userStatus: nextStatus }),
        });
      } catch {
        // Local cache already updated
      }
    },
    []
  );

  // Quick Add single job
  const handleManualImportJob = async (input: ManualImportInput) => {
    try {
      setErrorMessage(null);
      const res = await fetch('/api/manual-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error('Failed to add job.');
      const data = await res.json();
      if (data.job) {
        setVisibleJobs((prev) => {
          const filtered = prev.filter((j) => j.id !== data.job.id);
          const next = [data.job, ...filtered];
          visibleJobIdsRef.current = new Set(next.map((j) => j.id));
          return next;
        });
      }
      if (data.trackedStatuses) {
        setTrackedStatuses(data.trackedStatuses);
      }
    } catch {
      setErrorMessage('Failed to add job. Please check your input and try again.');
    }
  };

  // Bulk Add multiple job links
  const handleBulkManualImportJobs = async (input: BulkManualImportInput) => {
    try {
      setErrorMessage(null);
      const res = await fetch('/api/manual-import-bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error('Failed to import jobs.');
      const data = await res.json();
      if (Array.isArray(data.addedJobs) && data.addedJobs.length > 0) {
        setVisibleJobs((prev) => {
          const newIds = new Set(data.addedJobs.map((j: Job) => j.id));
          const filtered = prev.filter((j) => !newIds.has(j.id));
          const next = [...data.addedJobs, ...filtered];
          visibleJobIdsRef.current = new Set(next.map((j) => j.id));
          return next;
        });
      }
      if (data.trackedStatuses) {
        setTrackedStatuses(data.trackedStatuses);
      }
    } catch {
      setErrorMessage('Failed to bulk import job links.');
    }
  };

  // Saved Searches handlers
  const handleSaveCurrentSearch = async (name: string) => {
    const resolved =
      filters.userLat !== undefined
        ? null
        : resolveUkLocationCoordinates(filters.locationQuery);

    const savedFilters: FilterOptions = {
      ...filters,
      userLat: filters.userLat ?? resolved?.lat,
      userLng: filters.userLng ?? resolved?.lng,
      userLocationLabel: filters.userLocationLabel ?? resolved?.label,
    };

    try {
      const res = await fetch('/api/saved-searches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          filters: savedFilters,
          alertEnabled: true,
          channels: ['in_app', 'browser_push', 'telegram'],
          quietHours: settings.quietHours,
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setSavedSearches(updated);
      }
    } catch {
      setErrorMessage('Could not save search.');
    }
  };

  const handleDeleteSavedSearch = async (id: string) => {
    try {
      const res = await fetch(`/api/saved-searches/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const updated = await res.json();
        setSavedSearches(updated);
      }
    } catch {
      setErrorMessage('Could not delete saved search.');
    }
  };

  const handleApplySavedSearch = (search: SavedSearch) => {
    setFilters(search.filters);
    setIsSettingsOpen(false);
  };

  // Settings handlers
  const handleSaveSettings = async (updated: Partial<AppSettings>) => {
    try {
      setErrorMessage(null);
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        const nextSettings = await res.json();
        setSettings(nextSettings);
      }
    } catch {
      setErrorMessage('Could not save settings.');
    }
  };

  const handleExportBackup = async () => {
    try {
      const res = await fetch('/api/backup');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `warehousewatch-uk-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setErrorMessage('Could not export backup.');
    }
  };

  const handleImportBackup = async (file: File) => {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const res = await fetch('/api/backup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed),
    });
    if (!res.ok) throw new Error('Invalid backup');
    const data = await res.json();
    if (Array.isArray(data.jobs)) {
      setVisibleJobs(data.jobs);
      visibleJobIdsRef.current = new Set(data.jobs.map((j: Job) => j.id));
    }
    if (data.trackedStatuses) setTrackedStatuses(data.trackedStatuses);
    if (Array.isArray(data.savedSearches)) setSavedSearches(data.savedSearches);
    if (data.settings) setSettings(data.settings);
  };

  const handleClearData = async () => {
    try {
      const res = await fetch('/api/clear-data', { method: 'POST' });
      const data = await res.json();
      if (Array.isArray(data.jobs)) {
        setVisibleJobs(data.jobs);
        visibleJobIdsRef.current = new Set(data.jobs.map((j: Job) => j.id));
      }
      setTrackedStatuses({});
      if (Array.isArray(data.savedSearches))
        setSavedSearches(data.savedSearches);
      if (data.settings) setSettings(data.settings);
      queuedJobIdsRef.current.clear();
      setQueuedNewJobs([]);
      setFilters(DEFAULT_FILTERS);
    } catch {
      setErrorMessage('Could not clear data.');
    }
  };

  // Step 1: Evaluate location search + Nearest-Warehouse Fallback + base filters
  const fallbackEvaluation = useMemo(() => {
    const hasExplicitLocation =
      filters.locationQuery.trim() !== '' || filters.userLat !== undefined;
    if (hasExplicitLocation) {
      return filterJobsWithNearestFallback(visibleJobs, {
        ...filters,
        userLat: filters.userLat ?? currentSearchContext.lat,
        userLng: filters.userLng ?? currentSearchContext.lng,
      });
    }

    const withDist = attachJobDistances(
      visibleJobs,
      currentSearchContext.lat,
      currentSearchContext.lng
    );
    return {
      jobs: filterJobs(withDist, filters),
      isFallbackActive: false,
    };
  }, [
    visibleJobs,
    filters,
    currentSearchContext.lat,
    currentSearchContext.lng,
  ]);

  // Step 2: Compute segment counts on the filtered jobs
  const segmentCounts = useMemo(
    () => computeSegmentCounts(fallbackEvaluation.jobs, trackedStatuses),
    [fallbackEvaluation.jobs, trackedStatuses]
  );

  // Step 3: Filter by active segmented control (All, New, Favourites, Applied, Skipped) and Sort
  const segmentedAndSortedJobs = useMemo(() => {
    const segmented = filterJobsBySegment(
      fallbackEvaluation.jobs,
      activeSegment,
      trackedStatuses
    );
    return sortJobs(segmented, sortBy);
  }, [fallbackEvaluation.jobs, activeSegment, trackedStatuses, sortBy]);

  // Step 4: Paginate in pages of 20 for infinite scroll
  const paginatedResult = useMemo(
    () => paginateJobs(segmentedAndSortedJobs, pagesLoaded, PAGE_SIZE),
    [segmentedAndSortedJobs, pagesLoaded]
  );

  // Step 5: Virtualise when list exceeds 30 items
  const virtualWindow = useMemo(
    () =>
      calculateVirtualWindow(
        paginatedResult.visibleItems.length,
        scrollTop,
        viewportHeight,
        104,
        10
      ),
    [paginatedResult.visibleItems.length, scrollTop, viewportHeight]
  );

  const renderedSlice = useMemo(
    () =>
      paginatedResult.visibleItems.slice(
        virtualWindow.startIndex,
        virtualWindow.endIndex
      ),
    [
      paginatedResult.visibleItems,
      virtualWindow.startIndex,
      virtualWindow.endIndex,
    ]
  );

  // IntersectionObserver for Infinite Scroll (loads next 20 jobs automatically)
  useEffect(() => {
    if (!paginatedResult.hasMore) return;
    const node = infiniteScrollSentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setPagesLoaded((prev) => prev + 1);
        }
      },
      { rootMargin: '240px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [paginatedResult.hasMore, paginatedResult.visibleItems.length]);

  const segments: Array<{ id: JobSegment; label: string; count: number }> = [
    { id: 'all', label: 'All', count: segmentCounts.all },
    { id: 'new', label: 'New', count: segmentCounts.new },
    { id: 'favourites', label: 'Favourites', count: segmentCounts.favourites },
    { id: 'applied', label: 'Applied', count: segmentCounts.applied },
    { id: 'skipped', label: 'Skipped', count: segmentCounts.skipped },
  ];

  return (
    <div
      id="top"
      className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col selection:bg-orange-500 selection:text-zinc-950 pb-20 lg:pb-8"
    >
      {/* 1. Top Bar: App Name, Single Search Box + Location Button, Saved Searches Dropdown, Settings Icon */}
      <Header
        filters={filters}
        setFilters={setFilters}
        savedSearches={savedSearches}
        onApplySavedSearch={handleApplySavedSearch}
        onSaveCurrentSearch={handleSaveCurrentSearch}
        onDeleteSavedSearch={handleDeleteSavedSearch}
        isSettingsOpen={isSettingsOpen}
        onToggleSettings={() => setIsSettingsOpen((prev) => !prev)}
        isSavedDropdownOpen={isSavedDropdownOpen}
        setIsSavedDropdownOpen={setIsSavedDropdownOpen}
        onUseMyLocationSuccess={() => setSortBy('nearest')}
      />

      {/* 2. One Row of Filters below Top Bar */}
      {!isSettingsOpen && (
        <FiltersBar
          filters={filters}
          setFilters={setFilters}
          sortBy={sortBy}
          setSortBy={setSortBy}
          onResetFilters={() => setFilters(DEFAULT_FILTERS)}
        />
      )}

      {/* Single Clear Error Message if Something Fails */}
      {errorMessage && (
        <div
          role="alert"
          className="bg-red-500/15 border-b border-red-500/30 px-4 py-2.5"
        >
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 text-xs font-semibold text-red-200">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMessage}</span>
            </span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="px-2.5 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {isSettingsOpen ? (
          <Suspense
            fallback={
              <div className="py-12 text-center text-xs text-zinc-400">
                Loading settings...
              </div>
            }
          >
            <LazySettingsView
              settings={settings}
              onSaveSettings={handleSaveSettings}
              onApplyDefaultPostcode={(code) =>
                setFilters((prev) => ({
                  ...prev,
                  locationQuery: code,
                  userLat: undefined,
                  userLng: undefined,
                }))
              }
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onClearData={handleClearData}
              onSimulateJob={handleSimulateNewJob}
              onClose={() => setIsSettingsOpen(false)}
            />
          </Suspense>
        ) : (
          <div className="space-y-4">
            {/* NEW-JOBS BANNER ("3 new, tap to show") — never moves the list on its own */}
            {queuedNewJobs.length > 0 && (
              <div className="sticky top-16 z-30 flex justify-center">
                <button
                  type="button"
                  onClick={handleRevealQueuedJobs}
                  aria-label={`${queuedNewJobs.length} new, tap to show`}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 shadow-xl shadow-orange-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer transition-transform active:scale-95 tabular-nums"
                >
                  <ArrowUp className="w-4 h-4 stroke-[2.8]" />
                  <span>{queuedNewJobs.length} new, tap to show</span>
                </button>
              </div>
            )}

            {/* Nearest-Warehouse Fallback Banner */}
            {fallbackEvaluation.isFallbackActive &&
              fallbackEvaluation.fallbackMessage && (
                <div
                  role="status"
                  className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2 text-amber-200 font-semibold">
                    <Compass className="w-4 h-4 text-orange-400 shrink-0" />
                    <span>{fallbackEvaluation.fallbackMessage}</span>
                  </div>
                  {fallbackEvaluation.suggestedRadiusMiles && (
                    <button
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          radiusMiles: fallbackEvaluation.suggestedRadiusMiles!,
                        }))
                      }
                      className="min-h-[38px] px-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs cursor-pointer shrink-0"
                    >
                      Widen radius to {fallbackEvaluation.suggestedRadiusMiles}{' '}
                      miles
                    </button>
                  )}
                </div>
              )}

            {/* 3. Segmented Control: All, New, Favourites, Applied, Skipped + Desktop Add Button */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Filter jobs by status"
                className="flex items-center gap-1 p-1 bg-zinc-900 border border-zinc-800 rounded-2xl overflow-x-auto max-w-full"
              >
                {segments.map((seg) => {
                  const active = activeSegment === seg.id;
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveSegment(seg.id)}
                      className={`min-h-[40px] px-2.5 sm:px-3.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-orange-500 text-zinc-950'
                          : 'text-zinc-300 hover:text-white hover:bg-zinc-800/70'
                      }`}
                    >
                      <span>{seg.label}</span>
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          active ? 'text-zinc-950/80' : 'text-zinc-400'
                        }`}
                      >
                        {seg.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden lg:flex items-center gap-2">
                {settings.mockMode && (
                  <button
                    type="button"
                    onClick={handleSimulateNewJob}
                    className="min-h-[42px] px-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-orange-300 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-orange-400" />
                    <span>Simulate new job</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsManualImportOpen(true)}
                  className="min-h-[42px] px-4 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Add job</span>
                </button>
              </div>
            </div>

            {/* 5. Job Cards List (Paginated 20 per page + Infinite Scroll + Virtualised) */}
            {segmentedAndSortedJobs.length === 0 ? (
              <div className="bg-zinc-900/60 border border-zinc-800/90 rounded-2xl p-8 text-center space-y-3">
                <p className="text-sm font-bold text-zinc-200">
                  {activeSegment === 'favourites'
                    ? 'No favourite jobs saved yet.'
                    : activeSegment === 'applied'
                    ? 'No opened or applied jobs yet.'
                    : activeSegment === 'skipped'
                    ? 'No skipped jobs.'
                    : activeSegment === 'new'
                    ? 'No new jobs match your current filters.'
                    : 'No UK warehouse jobs match your current filters.'}
                </p>
                <p className="text-xs text-zinc-400 max-w-md mx-auto">
                  {activeSegment !== 'all'
                    ? 'Use the menu (...) on any job card to mark jobs as Favourite, Applied, or Skip.'
                    : 'Try widening your search radius, clearing filters, or adding a job link manually.'}
                </p>
                <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
                  {activeSegment !== 'all' ? (
                    <button
                      type="button"
                      onClick={() => setActiveSegment('all')}
                      className="min-h-[44px] px-4 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs cursor-pointer"
                    >
                      Show all jobs
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                      className="min-h-[44px] px-4 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs cursor-pointer"
                    >
                      Reset filters
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div
                style={{
                  paddingTop: virtualWindow.topPaddingPx,
                  paddingBottom: virtualWindow.bottomPaddingPx,
                }}
                className="space-y-2.5"
              >
                {renderedSlice.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    trackedStatus={getJobTrackedStatus(trackedStatuses, job.id)}
                    onStatusChange={handleJobStatusChange}
                  />
                ))}
              </div>
            )}

            {/* Infinite Scroll Sentinel + Manual Load More Fallback */}
            {paginatedResult.hasMore && (
              <div
                ref={infiniteScrollSentinelRef}
                className="py-4 flex justify-center"
              >
                <button
                  type="button"
                  onClick={() => setPagesLoaded((prev) => prev + 1)}
                  className="min-h-[44px] px-5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer tabular-nums"
                >
                  Load more jobs ({paginatedResult.visibleItems.length} of{' '}
                  {paginatedResult.totalCount})
                </button>
              </div>
            )}

            {/* 7. Short "How to get alerts" Card pointing to Amazon's official UK job alerts */}
            <aside
              aria-label="How to get official Amazon UK job alerts"
              className="bg-zinc-900/75 border border-zinc-800/90 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 shrink-0">
                  <BellRing className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs sm:text-sm font-bold text-white">
                    How to get alerts
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Turn on email or SMS alerts on Amazon&rsquo;s official UK
                    jobs page for your postcode, then paste any new link with{' '}
                    <strong className="text-zinc-200">Add</strong> to track distance and shifts.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={OFFICIAL_UK_ALERTS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-orange-400 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 whitespace-nowrap"
                >
                  <span>Amazon UK job alerts</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Lazy-Loaded Manual Import Modal (Quick Add, Paste Link, Bulk Add) */}
      {isManualImportOpen && (
        <Suspense fallback={null}>
          <LazyManualImportModal
            isOpen={isManualImportOpen}
            onClose={() => setIsManualImportOpen(false)}
            onImportJob={handleManualImportJob}
            onBulkImportJobs={handleBulkManualImportJobs}
            userSearchContext={currentSearchContext}
          />
        </Suspense>
      )}

      {/* 8. Mobile-First Bottom Navigation: Jobs, Saved, Add, Settings */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800 grid grid-cols-4 items-center h-14 px-2"
      >
        <button
          type="button"
          onClick={() => {
            setIsSettingsOpen(false);
            setIsSavedDropdownOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          aria-label="Jobs"
          className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer ${
            !isSettingsOpen && !isSavedDropdownOpen && !isManualImportOpen
              ? 'text-orange-500'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Briefcase className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">Jobs</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsSettingsOpen(false);
            setIsSavedDropdownOpen((prev) => !prev);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          aria-label="Saved searches"
          className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer ${
            isSavedDropdownOpen
              ? 'text-orange-500'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Bookmark className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">Saved</span>
        </button>

        <button
          type="button"
          onClick={() => setIsManualImportOpen(true)}
          aria-label="Add job"
          className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer ${
            isManualImportOpen
              ? 'text-orange-500'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Plus className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">Add</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsSavedDropdownOpen(false);
            setIsSettingsOpen(true);
          }}
          aria-label="Settings"
          className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer ${
            isSettingsOpen
              ? 'text-orange-500'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <SettingsIcon className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">Settings</span>
        </button>
      </nav>
    </div>
  );
}
