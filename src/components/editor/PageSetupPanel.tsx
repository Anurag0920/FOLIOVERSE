import React from 'react';
import { FolioDocument, Orientation, PageSettings, PaperSize } from '../../types/document';
import { getPageDimensionsMm, normalizeHexColor } from '../../utils/documentUtils';

interface PageSetupPanelProps {
  doc: FolioDocument;
  onUpdate: (updater: (d: FolioDocument) => FolioDocument, recordHistory?: boolean, historyGroup?: string) => void;
  onRecordRecentColor?: (hex: string) => void;
}

export const PageSetupPanel: React.FC<PageSetupPanelProps> = ({
  doc,
  onUpdate,
  onRecordRecentColor,
}) => {
  const p = doc.page;
  const dims = getPageDimensionsMm(p);
  const set = <K extends keyof PageSettings>(
    key: K,
    value: PageSettings[K],
    group?: string
  ) => {
    onUpdate((curr) => ({ ...curr, page: { ...curr.page, [key]: value } }), true, group);
  };

  return (
    <div className="space-y-3">
      {/* 7. PAGE SETTINGS */}
      <section className="bg-white border border-zinc-200 rounded-md p-3 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-[12px] font-semibold text-zinc-900">7. Page Settings</h4>
          <span className="text-[11px] font-mono tabular-nums text-zinc-500">
            {dims.widthMm} × {dims.heightMm} mm
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {([
            { id: 'A4', label: 'A4 (210×297)' },
            { id: 'LETTER', label: 'US Letter' },
            { id: 'LEGAL', label: 'Legal' },
            { id: 'CUSTOM', label: 'Custom' },
          ] as { id: PaperSize; label: string }[]).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => set('size', opt.id)}
              className={`py-1.5 px-2 text-xs rounded border cursor-pointer ${
                p.size === opt.id
                  ? 'border-[#1E40AF] bg-blue-50 text-[#1E40AF] font-medium'
                  : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {p.size === 'CUSTOM' && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="pg-w" className="block text-[11px] text-zinc-600 mb-1">
                Width (mm)
              </label>
              <input
                id="pg-w"
                type="number"
                min={100}
                max={500}
                value={p.customWidthMm}
                onChange={(e) => set('customWidthMm', Number(e.target.value) || 210, 'pg-cw')}
                className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded tabular-nums outline-none"
              />
            </div>
            <div>
              <label htmlFor="pg-h" className="block text-[11px] text-zinc-600 mb-1">
                Height (mm)
              </label>
              <input
                id="pg-h"
                type="number"
                min={100}
                max={600}
                value={p.customHeightMm}
                onChange={(e) => set('customHeightMm', Number(e.target.value) || 297, 'pg-ch')}
                className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded tabular-nums outline-none"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-0.5">
          <span className="text-[11px] text-zinc-600">Orientation</span>
          <div className="flex items-center gap-1 p-0.5 bg-zinc-100 rounded">
            {(['portrait', 'landscape'] as Orientation[]).map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => set('orientation', o)}
                className={`px-3 py-1 text-[11px] capitalize rounded cursor-pointer ${
                  p.orientation === o ? 'bg-white text-zinc-900 shadow-xs font-medium' : 'text-zinc-500'
                }`}
              >
                {o}
              </button>
            ))}
          </div>
        </div>

        {/* Independent Margins with Sliders + Numeric Inputs */}
        <div className="pt-2 border-t border-zinc-100 space-y-2.5">
          <span className="block text-[11px] font-medium text-zinc-700">Margins (mm)</span>
          <div className="grid grid-cols-2 gap-2.5">
            {([
              ['marginTopMm', 'Top'],
              ['marginBottomMm', 'Bottom'],
              ['marginLeftMm', 'Left'],
              ['marginRightMm', 'Right'],
            ] as [keyof PageSettings, string][]).map(([key, label]) => (
              <div key={key}>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-zinc-600">{label}</span>
                  <input
                    type="number"
                    min={6}
                    max={40}
                    aria-label={`${label} margin mm`}
                    value={p[key] as number}
                    onChange={(e) => {
                      const v = Math.max(6, Math.min(40, Number(e.target.value) || 6));
                      set(key, v, `pg-${String(key)}`);
                    }}
                    className="w-12 px-1 py-0.5 text-[11px] font-mono tabular-nums text-right border border-zinc-200 rounded bg-white outline-none"
                  />
                </div>
                <input
                  type="range"
                  min={6}
                  max={40}
                  step={1}
                  value={p[key] as number}
                  aria-label={`${label} margin`}
                  onChange={(e) => set(key, Number(e.target.value), `pg-${String(key)}`)}
                  className="w-full accent-[#1E40AF] h-1.5 bg-zinc-200 rounded-lg cursor-pointer"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Page Background shortcut */}
        <div className="pt-2 border-t border-zinc-100 flex items-center justify-between gap-2">
          <span className="text-[11px] text-zinc-600">Page Background</span>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              aria-label="Page background color"
              value={normalizeHexColor(doc.design.backgroundColor) ?? '#FFFFFF'}
              onChange={(e) =>
                onUpdate(
                  (curr) => ({ ...curr, design: { ...curr.design, backgroundColor: e.target.value.toUpperCase() } }),
                  true,
                  'color-backgroundColor'
                )
              }
              onBlur={(e) => onRecordRecentColor?.(e.target.value)}
              className="w-5 h-5 border-0 p-0 bg-transparent cursor-pointer"
            />
            <span className="text-[11px] font-mono uppercase text-zinc-700">
              {normalizeHexColor(doc.design.backgroundColor) ?? '#FFFFFF'}
            </span>
          </div>
        </div>
      </section>

      {/* 8. HEADER & FOOTER */}
      <section className="bg-white border border-zinc-200 rounded-md p-3 space-y-3">
        <h4 className="text-[12px] font-semibold text-zinc-900">8. Header & Footer</h4>

        {/* Header Controls */}
        <div className="space-y-2 pb-2.5 border-b border-zinc-100">
          <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(p.showHeader)}
              onChange={(e) => set('showHeader', e.target.checked)}
              className="accent-[#1E40AF]"
            />
            Show running page header
          </label>
          {p.showHeader && (
            <>
              <label className="flex items-center gap-2 text-xs text-zinc-600 cursor-pointer pl-5">
                <input
                  type="checkbox"
                  checked={p.showTitleInHeader !== false}
                  onChange={(e) => set('showTitleInHeader', e.target.checked)}
                  className="accent-[#1E40AF]"
                />
                Include document title in header
              </label>
              <div>
                <label htmlFor="pg-header-txt" className="block text-[11px] text-zinc-600 mb-1">
                  Custom Header Text
                </label>
                <input
                  id="pg-header-txt"
                  type="text"
                  value={p.headerText ?? ''}
                  onChange={(e) => set('headerText', e.target.value, 'pg-hdr-txt')}
                  placeholder="e.g. Confidential Application"
                  className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded outline-none"
                />
              </div>
            </>
          )}
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-zinc-600">Header Spacing (mm)</span>
              <input
                type="number"
                min={0}
                max={24}
                aria-label="Header spacing mm"
                value={p.headerSpacingMm}
                onChange={(e) => set('headerSpacingMm', Math.max(0, Math.min(24, Number(e.target.value) || 0)), 'pg-hg')}
                className="w-12 px-1 py-0.5 text-[11px] font-mono tabular-nums text-right border border-zinc-200 rounded bg-white outline-none"
              />
            </div>
            <input
              type="range"
              min={0}
              max={24}
              step={1}
              value={p.headerSpacingMm}
              aria-label="Header spacing"
              onChange={(e) => set('headerSpacingMm', Number(e.target.value), 'pg-hg')}
              className="w-full accent-[#1E40AF] h-1.5 bg-zinc-200 rounded-lg cursor-pointer"
            />
          </div>
        </div>

        {/* Footer Controls */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
            <input
              type="checkbox"
              checked={p.showFooter !== false}
              onChange={(e) => set('showFooter', e.target.checked)}
              className="accent-[#1E40AF]"
            />
            Show page footer
          </label>

          {p.showFooter !== false && (
            <>
              <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.showPageNumbers}
                  onChange={(e) => set('showPageNumbers', e.target.checked)}
                  className="accent-[#1E40AF]"
                />
                Show page numbers
              </label>
              {p.showPageNumbers && (
                <div>
                  <label htmlFor="pg-num-fmt" className="block text-[11px] text-zinc-600 mb-1">
                    Page Number Format
                  </label>
                  <select
                    id="pg-num-fmt"
                    value={p.pageNumberFormat}
                    onChange={(e) => set('pageNumberFormat', e.target.value as PageSettings['pageNumberFormat'])}
                    className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded bg-white outline-none"
                  >
                    <option value="page-of-total">Page 1 of 2</option>
                    <option value="numeric">1</option>
                    <option value="dash">— 1 —</option>
                  </select>
                </div>
              )}
              <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(p.showContactInFooter)}
                  onChange={(e) => set('showContactInFooter', e.target.checked)}
                  className="accent-[#1E40AF]"
                />
                Include contact email / phone in footer
              </label>
              <div>
                <label htmlFor="pg-footer-txt" className="block text-[11px] text-zinc-600 mb-1">
                  Footer Text (Optional)
                </label>
                <input
                  id="pg-footer-txt"
                  type="text"
                  value={p.footerText}
                  onChange={(e) => set('footerText', e.target.value, 'pg-ftr-txt')}
                  placeholder="e.g. Curriculum Vitae — Jane Doe"
                  className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded outline-none"
                />
              </div>
            </>
          )}

          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-zinc-600">Footer Spacing (mm)</span>
              <input
                type="number"
                min={4}
                max={28}
                aria-label="Footer spacing mm"
                value={p.footerSpacingMm}
                onChange={(e) => set('footerSpacingMm', Math.max(4, Math.min(28, Number(e.target.value) || 4)), 'pg-fg')}
                className="w-12 px-1 py-0.5 text-[11px] font-mono tabular-nums text-right border border-zinc-200 rounded bg-white outline-none"
              />
            </div>
            <input
              type="range"
              min={4}
              max={28}
              step={1}
              value={p.footerSpacingMm}
              aria-label="Footer spacing"
              onChange={(e) => set('footerSpacingMm', Number(e.target.value), 'pg-fg')}
              className="w-full accent-[#1E40AF] h-1.5 bg-zinc-200 rounded-lg cursor-pointer"
            />
          </div>
        </div>

        <p className="text-[11px] text-zinc-500 leading-relaxed pt-1 border-t border-zinc-100">
          For manual page breaks, open Content and click the scissors icon on any section.
        </p>
      </section>
    </div>
  );
};
