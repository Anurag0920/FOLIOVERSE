import React, { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { FONT_OPTIONS } from '../data/templates';
import { getStorageStats } from '../db/database';
import { formatBytes } from '../utils/documentUtils';
import { PaperSize } from '../types/document';
import { BackButton } from '../components/BackButton';

export const SettingsPage: React.FC = () => {
  const { preferences, updatePreferences, resetAllData, createDocument } = useAppStore();
  const [stats, setStats] = useState<{ count: number; approxBytes: number }>({ count: 0, approxBytes: 0 });
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    void getStorageStats()
      .then(setStats)
      .catch(() => setStats({ count: 0, approxBytes: 0 }));
  }, [preferences]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-12 space-y-5 sm:space-y-8">
      <div>
        <BackButton fallback={{ page: 'home' }} />
      </div>
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-900">
          Design & Page Settings
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          Configure defaults applied whenever you create a new resume, CV, or cover letter.
        </p>
      </div>

      <section className="bg-white border border-zinc-200 rounded-lg p-4 sm:p-6 space-y-4 sm:space-y-5">
        <h2 className="text-sm font-semibold text-zinc-900">Default Page Setup</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pref-size" className="block text-xs font-medium text-zinc-700 mb-1.5">
              Default Paper Size
            </label>
            <select
              id="pref-size"
              value={preferences.defaultPaperSize}
              onChange={(e) => void updatePreferences({ defaultPaperSize: e.target.value as PaperSize })}
              className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-md bg-white outline-none"
            >
              <option value="A4">A4 (210 × 297 mm)</option>
              <option value="LETTER">US Letter (8.5 × 11 in)</option>
              <option value="LEGAL">Legal (8.5 × 14 in)</option>
            </select>
          </div>
          <div>
            <label htmlFor="pref-margin" className="block text-xs font-medium text-zinc-700 mb-1.5">
              Default Margin ({preferences.defaultMarginMm} mm)
            </label>
            <input
              id="pref-margin"
              type="range"
              min={8}
              max={28}
              step={1}
              value={preferences.defaultMarginMm}
              onChange={(e) => void updatePreferences({ defaultMarginMm: Number(e.target.value) })}
              className="w-full accent-[#1E40AF] mt-2"
            />
          </div>
        </div>
      </section>

      <section className="bg-white border border-zinc-200 rounded-lg p-4 sm:p-6 space-y-4 sm:space-y-5">
        <h2 className="text-sm font-semibold text-zinc-900">Default Typography & Accent</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pref-font" className="block text-xs font-medium text-zinc-700 mb-1.5">
              Preferred Font Family
            </label>
            <select
              id="pref-font"
              value={preferences.defaultFontFamily}
              onChange={(e) => void updatePreferences({ defaultFontFamily: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-md bg-white outline-none"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f.label} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pref-accent" className="block text-xs font-medium text-zinc-700 mb-1.5">
              Default Accent Color
            </label>
            <div className="flex items-center gap-3">
              <input
                id="pref-accent"
                type="color"
                value={preferences.defaultAccentColor}
                onChange={(e) => void updatePreferences({ defaultAccentColor: e.target.value })}
                className="w-10 h-9 border border-zinc-200 rounded cursor-pointer"
              />
              <span className="font-mono text-xs text-zinc-600 uppercase">
                {preferences.defaultAccentColor}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white border border-zinc-200 rounded-lg p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">Saved Documents &amp; Storage</h2>
            <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
              {stats.count} saved document{stats.count === 1 ? '' : 's'} · {formatBytes(stats.approxBytes)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void createDocument('resume', undefined, { useSampleData: true, title: 'Sample Resume' })}
            className="px-3.5 py-2 text-xs font-medium text-zinc-700 border border-zinc-300 rounded-md hover:bg-zinc-50 cursor-pointer"
          >
            Load Sample Resume
          </button>
        </div>

        <div className="pt-4 border-t border-zinc-100">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3.5 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 cursor-pointer"
            >
              Clear All Data
            </button>
          ) : (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-md flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-red-900 font-medium">
                This will delete all saved documents and preferences from this browser.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1 text-xs bg-white border border-zinc-300 rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await resetAllData();
                    setStats({ count: 0, approxBytes: 0 });
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1 text-xs font-semibold text-white bg-red-600 rounded cursor-pointer"
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
