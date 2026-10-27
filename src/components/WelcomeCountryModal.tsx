/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Globe, CheckCircle2, ArrowRight } from 'lucide-react';
import { COUNTRIES_CONFIG } from '../config/countries';
import { CountryCode } from '../types/job';

interface WelcomeCountryModalProps {
  isOpen: boolean;
  selectedCountry: CountryCode;
  onSelectCountry: (code: CountryCode) => void;
  onConfirm: () => void;
}

export const WelcomeCountryModal: React.FC<WelcomeCountryModalProps> = ({
  isOpen,
  selectedCountry,
  onSelectCountry,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <h2 id="welcome-modal-title" className="text-lg font-bold text-white">
              Welcome to WarehouseWatch
            </h2>
            <p className="text-xs text-slate-400">
              Select your region to load localized Amazon warehouse shifts, currency, and facility codes.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {COUNTRIES_CONFIG.map(country => {
            const isSelected = country.code === selectedCountry;
            return (
              <button
                key={country.code}
                type="button"
                onClick={() => onSelectCountry(country.code)}
                className={`w-full flex items-center justify-between p-4 rounded-xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  isSelected
                    ? 'bg-amber-500/15 border-amber-500 text-white shadow-md shadow-amber-500/10'
                    : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-950'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span className="text-3xl" aria-hidden="true">
                    {country.flag}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-white flex items-center gap-2">
                      <span>{country.name}</span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-amber-400">
                        {country.currencySymbol} / {country.payUnit === 'hour' ? 'hr' : 'month'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {country.locationLabel} • e.g. {country.locationExample}
                    </p>
                  </div>
                </div>
                {isSelected && <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          <span className="text-[11px] text-slate-400">
            You can switch countries anytime from the top bar or Settings.
          </span>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 shadow-lg shadow-orange-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <span>Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
