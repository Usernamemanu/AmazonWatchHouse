/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ClipboardPaste,
  Layers,
  Link2,
  Loader2,
  MapPin,
  Plus,
  PlusCircle,
  PoundSterling,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BulkManualImportInput,
  JobUserStatus,
  ManualImportInput,
  SearchPlaceholderContext,
  ShiftType,
  UkLocationSuggestion,
} from '../types/job';
import {
  analyzePastedJobUrl,
  parseBulkManualJobs,
  parseManualJobInput,
} from '../utils/jobMapper';
import {
  calculateDistanceMiles,
  getUkLocationSuggestions,
  resolveUkLocationCoordinates,
} from '../utils/filterJobs';
import { UK_WAREHOUSE_SITES } from '../config/ukData';

interface ManualImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportJob: (input: ManualImportInput) => Promise<void>;
  onBulkImportJobs: (input: BulkManualImportInput) => Promise<void>;
  userSearchContext: SearchPlaceholderContext;
}

export const ManualImportModal: React.FC<ManualImportModalProps> = ({
  isOpen,
  onClose,
  onImportJob,
  onBulkImportJobs,
  userSearchContext,
}) => {
  const [activeMode, setActiveMode] = useState<'quick' | 'bulk'>('quick');

  // Quick Add state (only link and location are required)
  const [url, setUrl] = useState('');
  const [location, setLocation] = useState('');
  const [site, setSite] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [lat, setLat] = useState<number | undefined>(undefined);
  const [lng, setLng] = useState<number | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [pay, setPay] = useState('');
  const [type, setType] = useState<ShiftType>('full-time');
  const [userStatus, setUserStatus] = useState<JobUserStatus>('none');

  const [autoFilledNotice, setAutoFilledNotice] = useState<{
    filled: string[];
    missingLocation: boolean;
  } | null>(null);

  const [locationSuggestions, setLocationSuggestions] = useState<
    UkLocationSuggestion[]
  >([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const locationBoxRef = useRef<HTMLDivElement>(null);
  const locationInputRef = useRef<HTMLInputElement>(null);

  // Bulk Add state
  const [bulkLinksText, setBulkLinksText] = useState('');
  const [bulkDefaultLocation, setBulkDefaultLocation] = useState(
    userSearchContext.locationQuery || 'Tilbury, Essex'
  );
  const [bulkDefaultLat, setBulkDefaultLat] = useState<number | undefined>(
    userSearchContext.lat
  );
  const [bulkDefaultLng, setBulkDefaultLng] = useState<number | undefined>(
    userSearchContext.lng
  );
  const [bulkDefaultType, setBulkDefaultType] =
    useState<ShiftType>('full-time');
  const [bulkDefaultPay, setBulkDefaultPay] = useState('');

  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        locationBoxRef.current &&
        !locationBoxRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const q = location.trim();
    const localMatches = getUkLocationSuggestions(q);
    setLocationSuggestions(localMatches);

    if (!q) {
      setIsGeocoding(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsGeocoding(true);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data.suggestions)) {
          setLocationSuggestions(data.suggestions);
          if (data.resolved && typeof data.resolved.lat === 'number') {
            setLat(data.resolved.lat);
            setLng(data.resolved.lng);
            setPostalCode(data.resolved.postcodeOrArea);
          }
        }
      } catch {
        const local = resolveUkLocationCoordinates(q);
        if (!cancelled && local) {
          setLat(local.lat);
          setLng(local.lng);
          setPostalCode(local.postcodeOrArea);
        }
      } finally {
        if (!cancelled) setIsGeocoding(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [location]);

  const handleUrlInputChange = (newUrlVal: string) => {
    setUrl(newUrlVal);
    setValidationError(null);

    if (!newUrlVal.trim()) {
      setAutoFilledNotice(null);
      return;
    }

    const analysis = analyzePastedJobUrl(newUrlVal);
    if (analysis.autoFilledFields.length > 0) {
      if (analysis.site && !site) setSite(analysis.site);
      if (analysis.location && !location) {
        setLocation(analysis.location);
        if (analysis.lat !== undefined) setLat(analysis.lat);
        if (analysis.lng !== undefined) setLng(analysis.lng);
        if (analysis.postalCode) setPostalCode(analysis.postalCode);
      }
      if (analysis.title && !title) setTitle(analysis.title);
      if (analysis.pay && !pay) setPay(analysis.pay);
      if (analysis.type) setType(analysis.type);

      const stillMissingLocation = !location && !analysis.location;
      setAutoFilledNotice({
        filled: analysis.autoFilledFields,
        missingLocation: stillMissingLocation,
      });
    } else {
      setAutoFilledNotice({
        filled: [],
        missingLocation: !location.trim(),
      });
    }
  };

  const handleSelectSuggestion = (item: UkLocationSuggestion) => {
    const formattedLoc = item.county
      ? `${item.town}, ${item.county}`
      : item.town;
    setLocation(formattedLoc);
    setPostalCode(item.postcodeOrArea);
    setLat(item.lat);
    setLng(item.lng);

    const matchedWarehouse = UK_WAREHOUSE_SITES.find(
      (s) => s.town.toLowerCase() === item.town.toLowerCase()
    );
    if (matchedWarehouse) {
      setSite(matchedWarehouse.site);
      if (!pay) setPay(`£${matchedWarehouse.basePay.toFixed(2)}`);
    }

    setShowSuggestions(false);
    setValidationError(null);
    if (autoFilledNotice) {
      setAutoFilledNotice({
        ...autoFilledNotice,
        missingLocation: false,
      });
    }
  };

  const handleSelectWarehouseChip = (siteCode: string) => {
    const matched = UK_WAREHOUSE_SITES.find((s) => s.site === siteCode);
    if (!matched) return;
    setSite(matched.site);
    setLocation(`${matched.town}, ${matched.county}`);
    setPostalCode(matched.postalCode);
    setLat(matched.lat);
    setLng(matched.lng);
    if (!pay) setPay(`£${matched.basePay.toFixed(2)}`);
    if (!title)
      setTitle(`Fulfilment Warehouse Operative - ${matched.site}`);
    setValidationError(null);
    if (autoFilledNotice) {
      setAutoFilledNotice({
        ...autoFilledNotice,
        missingLocation: false,
      });
    }
  };

  const previewJob = useMemo(() => {
    const job = parseManualJobInput({
      url: url.trim(),
      rawTextOrUrl: url.trim(),
      title: title.trim() || undefined,
      site: site.trim() || undefined,
      location: location.trim() || undefined,
      postalCode: postalCode || undefined,
      lat,
      lng,
      type,
      pay: pay.trim() || undefined,
      userStatus,
    });
    const dist = calculateDistanceMiles(
      userSearchContext.lat,
      userSearchContext.lng,
      job.lat,
      job.lng
    );
    return { ...job, distanceMiles: dist };
  }, [
    url,
    title,
    site,
    location,
    postalCode,
    lat,
    lng,
    type,
    pay,
    userStatus,
    userSearchContext,
  ]);

  const bulkPreviewJobs = useMemo(() => {
    const parsed = parseBulkManualJobs({
      linksText: bulkLinksText,
      defaultLocation: bulkDefaultLocation || 'Tilbury, Essex',
      defaultLat: bulkDefaultLat,
      defaultLng: bulkDefaultLng,
      defaultType: bulkDefaultType,
      defaultPay: bulkDefaultPay || undefined,
      userStatus: 'none',
    });
    return parsed.map((j) => ({
      ...j,
      distanceMiles: calculateDistanceMiles(
        userSearchContext.lat,
        userSearchContext.lng,
        j.lat,
        j.lng
      ),
    }));
  }, [
    bulkLinksText,
    bulkDefaultLocation,
    bulkDefaultLat,
    bulkDefaultLng,
    bulkDefaultType,
    bulkDefaultPay,
    userSearchContext,
  ]);

  if (!isOpen) return null;

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!url.trim()) {
      setValidationError('Please paste the Amazon UK job link.');
      return;
    }
    if (!location.trim()) {
      setValidationError('Please enter or select a UK site or location.');
      locationInputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      await onImportJob({
        url: url.trim(),
        rawTextOrUrl: url.trim(),
        title: title.trim() || undefined,
        site: site.trim() || undefined,
        location: location.trim(),
        postalCode: postalCode || undefined,
        lat,
        lng,
        type,
        pay: pay.trim() || undefined,
        userStatus,
      });
      setUrl('');
      setLocation('');
      setSite('');
      setPostalCode('');
      setLat(undefined);
      setLng(undefined);
      setTitle('');
      setPay('');
      setAutoFilledNotice(null);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (bulkPreviewJobs.length === 0) {
      setValidationError('Paste at least one job link (one per line).');
      return;
    }
    if (!bulkDefaultLocation.trim()) {
      setValidationError('Enter a fallback UK location.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onBulkImportJobs({
        linksText: bulkLinksText,
        defaultLocation: bulkDefaultLocation.trim(),
        defaultLat: bulkDefaultLat,
        defaultLng: bulkDefaultLng,
        defaultType: bulkDefaultType,
        defaultPay: bulkDefaultPay.trim() || undefined,
        userStatus: 'none',
      });
      setBulkLinksText('');
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-import-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
    >
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl my-8">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3.5 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400">
              <Plus className="w-4 h-4 stroke-[2.5]" />
            </div>
            <h2
              id="manual-import-title"
              className="text-base font-bold text-white"
            >
              Add UK Job
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher: Quick Add vs Bulk Add */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-950 border border-zinc-800 rounded-xl mb-4">
          <button
            type="button"
            onClick={() => {
              setActiveMode('quick');
              setValidationError(null);
            }}
            className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer ${
              activeMode === 'quick'
                ? 'bg-orange-500 text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span>Quick Add / Paste Link</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveMode('bulk');
              setValidationError(null);
            }}
            className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer ${
              activeMode === 'bulk'
                ? 'bg-orange-500 text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Bulk Add</span>
          </button>
        </div>

        {validationError && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center gap-2 text-xs text-red-200 font-semibold"
          >
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {activeMode === 'quick' ? (
          <form onSubmit={handleQuickSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="quick-add-url"
                className="block text-xs font-bold text-zinc-200 mb-1"
              >
                Job Link (Required — paste to auto-fill)
              </label>
              <div className="relative">
                <Link2 className="w-3.5 h-3.5 text-orange-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="quick-add-url"
                  type="text"
                  value={url}
                  onChange={(e) => handleUrlInputChange(e.target.value)}
                  placeholder="https://www.jobsatamazon.co.uk/app#/jobDetail?jobId=..."
                  autoFocus
                  className="w-full min-h-[44px] bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl pl-8 pr-3 text-xs text-white font-mono placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                />
              </div>

              {autoFilledNotice && autoFilledNotice.filled.length > 0 && (
                <div className="mt-1.5 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                  <span>
                    Auto-filled: {autoFilledNotice.filled.join(', ')}
                  </span>
                </div>
              )}
            </div>

            <div ref={locationBoxRef} className="relative">
              <label
                htmlFor="quick-add-location"
                className="block text-xs font-bold text-zinc-200 mb-1"
              >
                Site or UK Location (Required)
              </label>
              <div className="relative flex items-center">
                <MapPin className="w-3.5 h-3.5 text-orange-400 absolute left-3" />
                <input
                  id="quick-add-location"
                  ref={locationInputRef}
                  type="text"
                  value={location}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLocation(val);
                    setShowSuggestions(true);
                    setValidationError(null);
                    const local = resolveUkLocationCoordinates(val);
                    if (local) {
                      setLat(local.lat);
                      setLng(local.lng);
                      setPostalCode(local.postcodeOrArea);
                    }
                  }}
                  placeholder="Tilbury, RM18, Southampton, SOU1..."
                  className="w-full min-h-[44px] bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl pl-8 pr-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                />
                {isGeocoding && (
                  <Loader2 className="w-3.5 h-3.5 text-orange-400 animate-spin absolute right-3" />
                )}
              </div>

              {showSuggestions && locationSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 z-50 bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden max-h-44 overflow-y-auto">
                  {locationSuggestions.map((s) => (
                    <button
                      key={`${s.postcodeOrArea}-${s.town}`}
                      type="button"
                      onClick={() => handleSelectSuggestion(s)}
                      className="w-full min-h-[40px] px-3.5 py-2 text-left text-xs hover:bg-zinc-900 flex items-center justify-between border-b border-zinc-900 last:border-0 cursor-pointer"
                    >
                      <span className="font-semibold text-zinc-100">
                        {s.town}
                        {s.county ? `, ${s.county}` : ''}
                      </span>
                      <span className="font-mono text-[10px] text-orange-400">
                        {s.postcodeOrArea}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 mt-2">
                {UK_WAREHOUSE_SITES.slice(0, 5).map((s) => (
                  <button
                    key={s.site}
                    type="button"
                    onClick={() => handleSelectWarehouseChip(s.site)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                      site.toUpperCase() === s.site
                        ? 'bg-orange-500 text-zinc-950 border-orange-500'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {s.site} ({s.town})
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-3">
                <label
                  htmlFor="quick-add-title"
                  className="block text-xs font-semibold text-zinc-400 mb-1"
                >
                  Job Title (Optional)
                </label>
                <input
                  id="quick-add-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={previewJob.title}
                  className="w-full min-h-[40px] bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl px-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                />
              </div>

              <div>
                <label
                  htmlFor="quick-add-pay"
                  className="block text-xs font-semibold text-zinc-400 mb-1"
                >
                  Pay (£/hr)
                </label>
                <div className="relative">
                  <PoundSterling className="w-3.5 h-3.5 text-orange-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="quick-add-pay"
                    type="text"
                    value={pay}
                    onChange={(e) => setPay(e.target.value)}
                    placeholder="14.80"
                    className="w-full min-h-[40px] bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl pl-7 pr-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="quick-add-shift"
                  className="block text-xs font-semibold text-zinc-400 mb-1"
                >
                  Shift Type
                </label>
                <select
                  id="quick-add-shift"
                  value={type}
                  onChange={(e) => setType(e.target.value as ShiftType)}
                  className="w-full min-h-[40px] bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl px-2.5 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
                >
                  <option value="full-time">Full-Time</option>
                  <option value="part-time">Part-Time</option>
                  <option value="seasonal">Seasonal</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="quick-add-status"
                  className="block text-xs font-semibold text-zinc-400 mb-1"
                >
                  Status
                </label>
                <select
                  id="quick-add-status"
                  value={userStatus}
                  onChange={(e) =>
                    setUserStatus(e.target.value as JobUserStatus)
                  }
                  className="w-full min-h-[40px] bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl px-2.5 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
                >
                  <option value="none">All / New</option>
                  <option value="favourite">Favourite</option>
                  <option value="opened">Opened</option>
                  <option value="applied">Applied</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[44px] px-5 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 stroke-[2.5]" />
                <span>{isSubmitting ? 'Adding...' : 'Add Job'}</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleBulkSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="bulk-links-textarea"
                className="block text-xs font-bold text-zinc-200 mb-1"
              >
                Paste Job Links (One per line)
              </label>
              <textarea
                id="bulk-links-textarea"
                rows={4}
                value={bulkLinksText}
                onChange={(e) => {
                  setBulkLinksText(e.target.value);
                  setValidationError(null);
                }}
                placeholder={`https://www.jobsatamazon.co.uk/app#/jobDetail?jobId=JOB-UK-LCY2-101\nhttps://www.jobsatamazon.co.uk/app#/jobDetail?jobId=JOB-UK-SOU1-202`}
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl p-3 text-xs text-white font-mono placeholder-zinc-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="bulk-default-location"
                  className="block text-xs font-semibold text-zinc-300 mb-1"
                >
                  Default UK Location
                </label>
                <input
                  id="bulk-default-location"
                  type="text"
                  value={bulkDefaultLocation}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBulkDefaultLocation(val);
                    const resolved = resolveUkLocationCoordinates(val);
                    if (resolved) {
                      setBulkDefaultLat(resolved.lat);
                      setBulkDefaultLng(resolved.lng);
                    }
                  }}
                  placeholder="Tilbury, Essex"
                  className="w-full min-h-[40px] bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl px-3 text-xs text-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="bulk-default-shift"
                  className="block text-xs font-semibold text-zinc-300 mb-1"
                >
                  Default Shift
                </label>
                <select
                  id="bulk-default-shift"
                  value={bulkDefaultType}
                  onChange={(e) =>
                    setBulkDefaultType(e.target.value as ShiftType)
                  }
                  className="w-full min-h-[40px] bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl px-2.5 text-xs text-white focus:outline-none cursor-pointer"
                >
                  <option value="full-time">Full-Time</option>
                  <option value="part-time">Part-Time</option>
                  <option value="seasonal">Seasonal</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="bulk-default-pay"
                  className="block text-xs font-semibold text-zinc-300 mb-1"
                >
                  Default Pay (£/hr)
                </label>
                <input
                  id="bulk-default-pay"
                  type="text"
                  value={bulkDefaultPay}
                  onChange={(e) => setBulkDefaultPay(e.target.value)}
                  placeholder="14.50"
                  className="w-full min-h-[40px] bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-xl px-3 text-xs text-white focus:outline-none tabular-nums"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[44px] px-5 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Layers className="w-4 h-4 stroke-[2.5]" />
                <span>
                  {isSubmitting
                    ? 'Importing...'
                    : `Import ${bulkPreviewJobs.length || ''} Job(s)`}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ManualImportModal;
