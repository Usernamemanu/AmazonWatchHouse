/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Code2,
  Copy,
  Check,
  Search,
  ExternalLink,
  HelpCircle,
  FileCode,
  ShieldCheck,
  ArrowRight,
  Layers,
} from 'lucide-react';

interface DevToolsGuideModalProps {
  onClose?: () => void;
  onGoToSettings?: () => void;
}

export const DevToolsGuideModal: React.FC<DevToolsGuideModalProps> = ({
  onClose,
  onGoToSettings,
}) => {
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null);

  const sampleEndpoint = 'https://hiring.amazon.com/api/jobs/search?locale=en-US';
  const sampleSearchJson = 'https://www.amazon.jobs/en/search.json?category[]=fulfillment-operations&radius=24km';

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Code2 className="w-6 h-6 text-amber-500" />
          How to Find the Real Amazon Jobs JSON Endpoint
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Follow this 4-step browser DevTools guide to locate live warehouse job listings directly from Amazon's
          internal search API.
        </p>
      </div>

      {/* Step by Step Cards */}
      <div className="space-y-4">
        
        {/* Step 1 */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-black text-sm">
              1
            </div>
            <h3 className="text-base font-bold text-white">
              Open Amazon's Fulfillment Hiring Portal
            </h3>
          </div>
          <p className="text-xs text-slate-300 pl-11">
            In Chrome, Firefox, or Edge, visit either the hourly warehouse portal or the broader fulfillment
            jobs site:
          </p>
          <div className="pl-11 flex flex-wrap gap-2 pt-1">
            <a
              href="https://hiring.amazon.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 transition-colors"
            >
              <span>hiring.amazon.com</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://www.amazon.jobs/en/job_categories/fulfillment-operations"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 transition-colors"
            >
              <span>amazon.jobs (Fulfillment Operations)</span>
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
              Open Developer Tools & Filter for Fetch/XHR
            </h3>
          </div>
          <p className="text-xs text-slate-300 pl-11">
            Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-400 font-mono text-[11px] border border-slate-700">F12</kbd> (or right-click anywhere and click <strong className="text-white">Inspect</strong>).
            Select the <strong className="text-amber-400">Network</strong> tab, and click the <strong className="text-amber-400">Fetch/XHR</strong> filter pill.
          </p>
          <div className="pl-11">
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-400 space-y-1 font-mono">
              <div>Network Tab &gt; Filter: [ Fetch/XHR ]</div>
              <div className="text-slate-500">// This isolates pure JSON API data calls from images and scripts</div>
            </div>
          </div>
        </div>

        {/* Step 3 */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-black text-sm">
              3
            </div>
            <h3 className="text-base font-bold text-white">
              Perform a Location Search and Inspect the Request
            </h3>
          </div>
          <p className="text-xs text-slate-300 pl-11">
            Enter your zip code or warehouse location on Amazon's site and press search. Look in the Network
            panel list for requests named:
          </p>
          <div className="pl-11 space-y-2">
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-3 text-xs">
              <div className="font-mono text-amber-300 truncate">
                search?locale=en-US or search.json
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard(sampleSearchJson, 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs shrink-0"
              >
                {copiedIndex === 1 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedIndex === 1 ? 'Copied' : 'Copy Sample'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Click the request and open the <strong className="text-white">Response</strong> or <strong className="text-white">Preview</strong> tab to verify you see items with job titles, wages, and shift schedules.
            </p>
          </div>
        </div>

        {/* Step 4 */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-black text-sm">
              4
            </div>
            <h3 className="text-base font-bold text-white">
              Copy URL &amp; Paste into WarehouseWatch Settings
            </h3>
          </div>
          <p className="text-xs text-slate-300 pl-11">
            Right-click the network request row &gt; <strong className="text-white">Copy &gt; Copy URL</strong>.
            Then open <strong className="text-amber-400">Settings</strong> in WarehouseWatch, switch off Mock
            Mode, paste your copied endpoint, and hit <strong className="text-white">Save Settings</strong>.
          </p>
          {onGoToSettings && (
            <div className="pl-11 pt-2">
              <button
                type="button"
                onClick={onGoToSettings}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 shadow-md shadow-orange-500/20"
              >
                <span>Go to Settings to Paste Endpoint</span>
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
          The Built-In Mapping Layer
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          WarehouseWatch includes a dedicated JSON mapping layer located at{' '}
          <code className="text-amber-400 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">
            src/utils/jobMapper.ts
          </code>
          . It automatically converts diverse field keys from Amazon's APIs into standard jobs:
        </p>

        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono text-slate-400 space-y-1">
          <div><span className="text-slate-500">// Standard output object schema:</span></div>
          <div>{'{'}</div>
          <div className="pl-4"><span className="text-amber-400">id</span>: string, <span className="text-slate-500">// from requisitionId, job_id, or id</span></div>
          <div className="pl-4"><span className="text-amber-400">title</span>: string, <span className="text-slate-500">// from title or job_title</span></div>
          <div className="pl-4"><span className="text-amber-400">location</span>: string, <span className="text-slate-500">// normalized city, state &amp; warehouse code</span></div>
          <div className="pl-4"><span className="text-amber-400">shiftType</span>: 'full-time' | 'part-time' | 'seasonal' | 'flexible',</div>
          <div className="pl-4"><span className="text-amber-400">pay</span>: string, <span className="text-slate-500">// formatted rate e.g. "$21.75/hr"</span></div>
          <div className="pl-4"><span className="text-amber-400">payPerHour</span>: number, <span className="text-slate-500">// floating point for filtering</span></div>
          <div className="pl-4"><span className="text-amber-400">url</span>: string <span className="text-slate-500">// direct apply URL link</span></div>
          <div>{'}'}</div>
        </div>
      </div>
    </div>
  );
};
