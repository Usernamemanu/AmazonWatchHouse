/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Code2,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
  Layers,
  Scale,
} from 'lucide-react';
import { COUNTRIES_CONFIG } from '../config/countries';

interface DevToolsGuideModalProps {
  onClose?: () => void;
  onGoToSettings?: () => void;
}

export const DevToolsGuideModal: React.FC<DevToolsGuideModalProps> = ({
  onGoToSettings,
}) => {
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null);

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Code2 className="w-6 h-6 text-amber-500" />
          How to Find the Real Amazon Jobs JSON Endpoint
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Follow this 4-step browser DevTools guide to locate live warehouse job listings for United Kingdom,
          United States, or India.
        </p>
      </div>

      {/* Legal & Polite Polling Terms of Use Notice */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5 flex items-start gap-3.5">
        <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
          <Scale className="w-5 h-5" />
        </div>
        <div className="space-y-1 text-xs">
          <h3 className="font-bold text-amber-300 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Legal &amp; Terms of Use Compliance Notice
          </h3>
          <p className="text-slate-300 leading-relaxed">
            Users must follow the target job site&apos;s Terms of Use and robots.txt policies and must never poll
            aggressively. WarehouseWatch enforces a strict polite minimum interval of <strong>5 minutes</strong>{' '}
            between checks, identifies requests clearly, and applies exponential backoff if rate limits or errors
            occur. Use this tool strictly for personal job search assistance.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {/* Step 1 */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-black text-sm">
              1
            </div>
            <h3 className="text-base font-bold text-white">
              Open Amazon&apos;s Regional Fulfilment Hiring Portal
            </h3>
          </div>
          <p className="text-xs text-slate-300 pl-11">
            In Chrome, Firefox, or Edge, open the portal for your country:
          </p>
          <div className="pl-11 flex flex-wrap gap-2 pt-1">
            <a
              href="https://www.jobsatamazon.co.uk"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700"
            >
              <span>🇬🇧 jobsatamazon.co.uk (UK)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://hiring.amazon.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700"
            >
              <span>🇺🇸 hiring.amazon.com (US)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://www.amazon.jobs/en/locations/india"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700"
            >
              <span>🇮🇳 amazon.jobs India (IN)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Step 2 */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-black text-sm">
              2
            </div>
            <h3 className="text-base font-bold text-white">
              Open Developer Tools &amp; Filter for Fetch/XHR
            </h3>
          </div>
          <p className="text-xs text-slate-300 pl-11">
            Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-400 font-mono text-[11px] border border-slate-700">F12</kbd> (or right-click and select <strong className="text-white">Inspect</strong>).
            Select the <strong className="text-amber-400">Network</strong> tab and click <strong className="text-amber-400">Fetch/XHR</strong>.
          </p>
        </div>

        {/* Step 3 */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-black text-sm">
              3
            </div>
            <h3 className="text-base font-bold text-white">
              Copy Country Endpoint URL
            </h3>
          </div>
          <p className="text-xs text-slate-300 pl-11">
            Sample regional JSON endpoints pre-configured in WarehouseWatch:
          </p>
          <div className="pl-11 space-y-2">
            {COUNTRIES_CONFIG.map((c, idx) => (
              <div
                key={c.code}
                className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-3 text-xs"
              >
                <div className="font-mono text-amber-300 truncate">
                  {c.flag} {c.code}: {c.jobsSourceUrl}
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(c.jobsSourceUrl, idx)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs shrink-0"
                >
                  {copiedIndex === idx ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedIndex === idx ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Step 4 */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-black text-sm">
              4
            </div>
            <h3 className="text-base font-bold text-white">
              Paste &amp; Test in WarehouseWatch Settings
            </h3>
          </div>
          <p className="text-xs text-slate-300 pl-11">
            Open <strong className="text-amber-400">Settings</strong>, select the country, paste the URL, and
            click <strong className="text-white">Test Connection &amp; Mapping</strong> to inspect the raw response and verify field mapping.
          </p>
          {onGoToSettings && (
            <div className="pl-11 pt-2">
              <button
                type="button"
                onClick={onGoToSettings}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 shadow-md shadow-orange-500/20"
              >
                <span>Go to Settings &amp; Endpoint Tester</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mapping Layer Explanation */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-3">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Layers className="w-4 h-4 text-amber-500" />
          The Built-In Mapping Layer (src/utils/jobMapper.ts)
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          Automatically normalizes currency symbols (<code>£</code>, <code>$</code>, <code>₹</code>), pay units
          (hour vs month), and facility codes (e.g. <code>LCY2</code>, <code>DSA6</code>, <code>ONT8</code>,{' '}
          <code>BLR5</code>) for each country defined in <code>src/config/countries.ts</code>.
        </p>
      </div>
    </div>
  );
};
