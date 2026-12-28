import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Italic,
  RotateCcw,
  Underline,
} from 'lucide-react';
import {
  BorderStyle,
  DatePlacement,
  DesignSettings,
  DividerStyle,
  FolioDocument,
  HeaderStyle,
  HeadingTransform,
  PhotoPlacement,
  SectionBorderStyle,
  SkillDisplay,
  TextAlignMode,
} from '../../types/document';
import { FONT_OPTIONS } from '../../data/templates';
import {
  applyDesignPreset,
  COLOR_PALETTE_PRESETS,
  CURATED_FONT_PAIRINGS,
  DESIGN_PRESETS,
} from '../../data/designPresets';
import {
  hexToRgbParts,
  normalizeHexColor,
  rgbPartsToHex,
} from '../../utils/documentUtils';

interface DesignPanelProps {
  doc: FolioDocument;
  onUpdate: (updater: (d: FolioDocument) => FolioDocument, recordHistory?: boolean, historyGroup?: string) => void;
  onResetDefaults?: () => void;
  recentColors?: string[];
  onRecordRecentColor?: (hex: string) => void;
}

type StudioSectionId = 'typography' | 'colors' | 'layout' | 'spacing' | 'borders';

export const DesignPanel: React.FC<DesignPanelProps> = ({
  doc,
  onUpdate,
  onResetDefaults,
  recentColors = [],
  onRecordRecentColor,
}) => {
  const d = doc.design;
  const [openSections, setOpenSections] = useState<Record<StudioSectionId, boolean>>({
    typography: true,
    colors: true,
    layout: false,
    spacing: false,
    borders: false,
  });
  const [expandedColorKey, setExpandedColorKey] = useState<string | null>(null);

  const toggleSection = (id: StudioSectionId) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const set = <K extends keyof DesignSettings>(
    key: K,
    value: DesignSettings[K],
    group?: string
  ) => {
    onUpdate(
      (curr) => ({ ...curr, design: { ...curr.design, [key]: value } }),
      true,
      group
    );
  };

  const setColor = (key: keyof DesignSettings, hex: string, record = false) => {
    const normalized = normalizeHexColor(hex);
    if (!normalized) return;
    onUpdate(
      (curr) => ({ ...curr, design: { ...curr.design, [key]: normalized } }),
      true,
      `color-${String(key)}`
    );
    if (record) onRecordRecentColor?.(normalized);
  };

  const effectiveHeadingColor = d.headingColor || d.accentColor;
  const effectiveLinkColor = d.linkColor || d.accentColor;
  const effectiveBorderColor = d.borderColor || '#CBD5E1';
  const effectiveDividerColor = d.dividerColor || d.accentColor;
  const effectiveNameSize = d.nameFontSize ?? Math.round(21 * d.headingScale);
  const effectiveHeadingSize = d.headingFontSize ?? Number(Math.max(9, d.fontSize * d.headingScale * 0.94).toFixed(1));
  const effectiveTransform: HeadingTransform =
    d.headingTransform ?? (d.uppercaseHeadings ? 'uppercase' : 'none');
  const effectiveSidebarSide =
    d.sidebarSide ??
    (d.headerStyle === 'stacked' || d.headerStyle === 'asymmetric' || d.photoPlacement === 'sidebar'
      ? 'left'
      : 'right');

  const colorRows: {
    key: keyof DesignSettings;
    label: string;
    value: string;
  }[] = [
    { key: 'textColor', label: 'Primary Text', value: d.textColor },
    { key: 'mutedColor', label: 'Secondary Text', value: d.mutedColor },
    { key: 'accentColor', label: 'Accent Color', value: d.accentColor },
    { key: 'headingColor', label: 'Section Heading', value: effectiveHeadingColor },
    { key: 'linkColor', label: 'Link Color', value: effectiveLinkColor },
    { key: 'backgroundColor', label: 'Page Background', value: d.backgroundColor },
    { key: 'sidebarBgColor', label: 'Sidebar Background', value: d.sidebarBgColor },
    { key: 'borderColor', label: 'Border Color', value: effectiveBorderColor },
    { key: 'dividerColor', label: 'Divider Color', value: effectiveDividerColor },
  ];

  return (
    <div className="space-y-3">
      {/* Reset bar */}
      {onResetDefaults && (
        <div className="flex items-center justify-between gap-2 bg-white border border-zinc-200 rounded-md px-3 py-2">
          <span className="text-[11px] text-zinc-600 truncate">Design Studio</span>
          <button
            type="button"
            onClick={onResetDefaults}
            title="Reset to template defaults without losing content"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1E40AF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset to Defaults
          </button>
        </div>
      )}

      {/* Design Presets Strip */}
      <section className="bg-white border border-zinc-200 rounded-md p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-[11px] font-semibold text-zinc-900">Design Presets</h4>
          <span className="text-[10px] text-zinc-500">Keeps all content</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {DESIGN_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              title={preset.description}
              onClick={() => onUpdate((curr) => applyDesignPreset(curr, preset), true)}
              className="flex flex-col items-center gap-1 px-0.5 py-1.5 rounded border border-zinc-200 hover:border-[#1E40AF] hover:bg-blue-50/40 transition-colors cursor-pointer min-w-0"
            >
              <span
                className="w-4 h-4 rounded-sm border border-black/15"
                style={{ backgroundColor: preset.swatch }}
              />
              <span className="text-[9.5px] font-medium text-zinc-800 leading-tight truncate w-full text-center">
                {preset.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 1. TYPOGRAPHY */}
      <AccordionSection
        title="1. Typography"
        open={openSections.typography}
        onToggle={() => toggleSection('typography')}
      >
        {/* Curated Pairings */}
        <div>
          <span className="block text-[11px] text-zinc-600 mb-1.5">Font Pairings</span>
          <div className="grid grid-cols-2 gap-1.5">
            {CURATED_FONT_PAIRINGS.map((pair) => {
              const active =
                d.headingFontFamily.includes(pair.heading.split(',')[0].replace(/"/g, '')) &&
                d.fontFamily.includes(pair.body.split(',')[0].replace(/"/g, ''));
              return (
                <button
                  key={pair.id}
                  type="button"
                  title={pair.note}
                  onClick={() =>
                    onUpdate(
                      (curr) => ({
                        ...curr,
                        design: {
                          ...curr.design,
                          headingFontFamily: pair.heading,
                          fontFamily: pair.body,
                        },
                      }),
                      true
                    )
                  }
                  className={`px-2 py-1.5 text-left rounded border text-[11px] cursor-pointer transition-colors ${
                    active
                      ? 'border-[#1E40AF] bg-blue-50/60 text-[#1E40AF] font-medium'
                      : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  <div className="truncate">{pair.label}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="ds-body-font" className="block text-[11px] text-zinc-600 mb-1">
            Body Font Family
          </label>
          <select
            id="ds-body-font"
            value={d.fontFamily}
            onChange={(e) => set('fontFamily', e.target.value)}
            className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded bg-white outline-none"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f.label} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ds-head-font" className="block text-[11px] text-zinc-600 mb-1">
            Heading Font Family
          </label>
          <select
            id="ds-head-font"
            value={d.headingFontFamily}
            onChange={(e) => set('headingFontFamily', e.target.value)}
            className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded bg-white outline-none"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f.label} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        <SliderNumberControl
          label="Body Size"
          value={d.fontSize}
          min={8}
          max={13}
          step={0.25}
          unit="pt"
          onChange={(v) => set('fontSize', v, 'type-body-size')}
        />
        <SliderNumberControl
          label="Name Size"
          value={effectiveNameSize}
          min={16}
          max={36}
          step={0.5}
          unit="pt"
          onChange={(v) => set('nameFontSize', v, 'type-name-size')}
        />
        <SliderNumberControl
          label="Section Heading Size"
          value={effectiveHeadingSize}
          min={8.5}
          max={16}
          step={0.5}
          unit="pt"
          onChange={(v) => set('headingFontSize', v, 'type-head-size')}
        />

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="ds-body-weight" className="block text-[11px] text-zinc-600 mb-1">
              Body Weight
            </label>
            <select
              id="ds-body-weight"
              value={d.bodyFontWeight ?? 400}
              onChange={(e) => set('bodyFontWeight', Number(e.target.value) as 400 | 500 | 600)}
              className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded bg-white outline-none"
            >
              <option value={400}>Regular (400)</option>
              <option value={500}>Medium (500)</option>
              <option value={600}>Semibold (600)</option>
            </select>
          </div>
          <div>
            <label htmlFor="ds-head-weight" className="block text-[11px] text-zinc-600 mb-1">
              Heading Weight
            </label>
            <select
              id="ds-head-weight"
              value={d.headingFontWeight ?? 700}
              onChange={(e) => set('headingFontWeight', Number(e.target.value) as 500 | 600 | 700 | 800)}
              className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded bg-white outline-none"
            >
              <option value={500}>Medium (500)</option>
              <option value={600}>Semibold (600)</option>
              <option value={700}>Bold (700)</option>
              <option value={800}>Extrabold (800)</option>
            </select>
          </div>
        </div>

        {/* Heading style toggles + text transform */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Italic section headings"
              aria-pressed={Boolean(d.headingItalic)}
              onClick={() => set('headingItalic', !d.headingItalic)}
              className={`p-1.5 rounded border cursor-pointer ${
                d.headingItalic
                  ? 'border-[#1E40AF] bg-blue-50 text-[#1E40AF]'
                  : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
              }`}
              title="Italic headings"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Underline section headings"
              aria-pressed={Boolean(d.headingUnderline)}
              onClick={() => set('headingUnderline', !d.headingUnderline)}
              className={`p-1.5 rounded border cursor-pointer ${
                d.headingUnderline
                  ? 'border-[#1E40AF] bg-blue-50 text-[#1E40AF]'
                  : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
              }`}
              title="Underline headings"
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-0.5 p-0.5 bg-zinc-100 rounded">
            {([
              { id: 'none', label: 'Aa' },
              { id: 'capitalize', label: 'Title' },
              { id: 'uppercase', label: 'AA' },
            ] as { id: HeadingTransform; label: string }[]).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  onUpdate(
                    (curr) => ({
                      ...curr,
                      design: {
                        ...curr.design,
                        headingTransform: t.id,
                        uppercaseHeadings: t.id === 'uppercase',
                      },
                    }),
                    true
                  )
                }
                className={`px-2 py-0.5 text-[11px] rounded cursor-pointer ${
                  effectiveTransform === t.id
                    ? 'bg-white text-zinc-900 shadow-xs font-medium'
                    : 'text-zinc-500'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <SliderNumberControl
          label="Line Height"
          value={d.lineHeight}
          min={1.15}
          max={1.9}
          step={0.05}
          unit="×"
          onChange={(v) => set('lineHeight', v, 'type-lh')}
        />
        <SliderNumberControl
          label="Letter Spacing"
          value={d.letterSpacing}
          min={-0.02}
          max={0.1}
          step={0.01}
          unit="em"
          onChange={(v) => set('letterSpacing', v, 'type-ls')}
        />
        <SliderNumberControl
          label="Word Spacing"
          value={d.wordSpacing ?? 0}
          min={-0.04}
          max={0.2}
          step={0.01}
          unit="em"
          onChange={(v) => set('wordSpacing', v, 'type-ws')}
        />

        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-zinc-600">Body Align</span>
          <div className="flex items-center gap-0.5 p-0.5 bg-zinc-100 rounded">
            {(['left', 'center', 'right', 'justify'] as TextAlignMode[]).map((al) => (
              <button
                key={al}
                type="button"
                onClick={() => set('textAlign', al)}
                className={`px-1.5 py-0.5 text-[10px] capitalize rounded cursor-pointer ${
                  d.textAlign === al ? 'bg-white text-zinc-900 shadow-xs font-medium' : 'text-zinc-500'
                }`}
              >
                {al}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer pt-0.5">
          <input
            type="checkbox"
            checked={d.showIcons}
            onChange={(e) => set('showIcons', e.target.checked)}
            className="accent-[#1E40AF]"
          />
          Show contact icons
        </label>
      </AccordionSection>

      {/* 2. COLORS */}
      <AccordionSection
        title="2. Colors"
        open={openSections.colors}
        onToggle={() => toggleSection('colors')}
      >
        {/* Preset Combinations */}
        <div>
          <span className="block text-[11px] text-zinc-600 mb-1.5">Preset Combinations</span>
          <div className="grid grid-cols-4 gap-1.5">
            {COLOR_PALETTE_PRESETS.map((pal) => (
              <button
                key={pal.id}
                type="button"
                onClick={() => {
                  onUpdate(
                    (curr) => ({
                      ...curr,
                      design: {
                        ...curr.design,
                        ...pal.colors,
                      },
                    }),
                    true
                  );
                  onRecordRecentColor?.(pal.swatch);
                }}
                className="flex flex-col items-center gap-1 py-1 px-1 rounded border border-zinc-200 hover:border-[#1E40AF] cursor-pointer"
                title={`Apply ${pal.name} palette`}
              >
                <span
                  className="w-full h-3 rounded-xs border border-black/10"
                  style={{ backgroundColor: pal.swatch }}
                />
                <span className="text-[10px] text-zinc-700 truncate w-full text-center">
                  {pal.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Recently Used Colors */}
        {recentColors.length > 0 && (
          <div>
            <span className="block text-[11px] text-zinc-600 mb-1">Recently Used</span>
            <div className="flex flex-wrap gap-1.5">
              {recentColors.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  title={`Apply ${hex} to Accent`}
                  aria-label={`Recent color ${hex}`}
                  onClick={() => setColor('accentColor', hex, false)}
                  className="w-5 h-5 rounded-xs border border-black/20 cursor-pointer hover:scale-110 transition-transform"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Independent Color Controls with HEX + optional RGB */}
        <div className="space-y-1.5 pt-1">
          {colorRows.map((row) => (
            <ColorHexRgbRow
              key={String(row.key)}
              label={row.label}
              value={row.value}
              rgbOpen={expandedColorKey === String(row.key)}
              onToggleRgb={() =>
                setExpandedColorKey((curr) =>
                  curr === String(row.key) ? null : String(row.key)
                )
              }
              onChange={(hex) => setColor(row.key, hex, false)}
              onCommit={(hex) => setColor(row.key, hex, true)}
            />
          ))}
        </div>
        <p className="text-[10px] text-zinc-500">
          Each color updates independently. Click RGB on any row for fine channel tuning.
        </p>
      </AccordionSection>

      {/* 3. LAYOUT */}
      <AccordionSection
        title="3. Layout"
        open={openSections.layout}
        onToggle={() => toggleSection('layout')}
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-zinc-600">Column Layout</span>
          <div className="flex items-center gap-1 p-0.5 bg-zinc-100 rounded">
            {([1, 2] as const).map((cols) => (
              <button
                key={cols}
                type="button"
                onClick={() => set('columns', cols)}
                className={`px-3 py-1 text-[11px] rounded cursor-pointer ${
                  d.columns === cols ? 'bg-white text-zinc-900 shadow-xs font-medium' : 'text-zinc-500'
                }`}
              >
                {cols} Column
              </button>
            ))}
          </div>
        </div>

        {d.columns === 2 && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-zinc-600">Sidebar Position</span>
              <div className="flex items-center gap-1 p-0.5 bg-zinc-100 rounded">
                {(['left', 'right'] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => set('sidebarSide', side)}
                    className={`px-3 py-1 text-[11px] capitalize rounded cursor-pointer ${
                      effectiveSidebarSide === side
                        ? 'bg-white text-zinc-900 shadow-xs font-medium'
                        : 'text-zinc-500'
                    }`}
                  >
                    {side}
                  </button>
                ))}
              </div>
            </div>
            <SliderNumberControl
              label="Sidebar Width"
              value={d.sidebarWidth}
              min={24}
              max={42}
              step={1}
              unit="%"
              onChange={(v) => set('sidebarWidth', v, 'layout-sw')}
            />
          </>
        )}

        <div>
          <label htmlFor="ds-header" className="block text-[11px] text-zinc-600 mb-1">
            Header Variation
          </label>
          <select
            id="ds-header"
            value={d.headerStyle}
            onChange={(e) => set('headerStyle', e.target.value as HeaderStyle)}
            className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded bg-white outline-none"
          >
            <option value="left">Left Aligned</option>
            <option value="centered">Centered</option>
            <option value="split">Split Contact Right</option>
            <option value="banner">Full-Width Contrast Banner</option>
            <option value="stacked">Full-Height Sidebar Split</option>
            <option value="framed">Framed Executive Box</option>
            <option value="minimal">Minimal Hairline</option>
            <option value="editorial-rule">Editorial Rule</option>
            <option value="inline-meta">Inline Meta</option>
            <option value="asymmetric">Asymmetric</option>
          </select>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[11px] text-zinc-600">Section Heading Align</span>
          <div className="flex items-center gap-0.5 p-0.5 bg-zinc-100 rounded">
            {(['left', 'center', 'right'] as const).map((al) => (
              <button
                key={al}
                type="button"
                onClick={() => set('sectionAlign', al)}
                className={`px-2 py-0.5 text-[11px] capitalize rounded cursor-pointer ${
                  (d.sectionAlign ?? 'left') === al
                    ? 'bg-white text-zinc-900 shadow-xs font-medium'
                    : 'text-zinc-500'
                }`}
              >
                {al}
              </button>
            ))}
          </div>
        </div>

        {doc.type !== 'cover-letter' && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="ds-dates" className="block text-[11px] text-zinc-600 mb-1">
                Date Placement
              </label>
              <select
                id="ds-dates"
                value={d.datePlacement}
                onChange={(e) => set('datePlacement', e.target.value as DatePlacement)}
                className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded bg-white outline-none"
              >
                <option value="right">Right Aligned</option>
                <option value="left-column">Left Column</option>
                <option value="below">Below Subtitle</option>
                <option value="inline">Inline</option>
              </select>
            </div>
            <div>
              <label htmlFor="ds-skills" className="block text-[11px] text-zinc-600 mb-1">
                Skill Style
              </label>
              <select
                id="ds-skills"
                value={d.skillDisplay}
                onChange={(e) => set('skillDisplay', e.target.value as SkillDisplay)}
                className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded bg-white outline-none"
              >
                <option value="list">Clean List</option>
                <option value="tags">Compact Tags</option>
                <option value="grid">Grid</option>
                <option value="bars">Progress Bars</option>
                <option value="dots">Level Dots</option>
                <option value="grouped">Grouped Lines</option>
              </select>
            </div>
            {(d.skillDisplay === 'bars' || d.skillDisplay === 'dots') && (
              <label className="col-span-2 flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={d.showSkillLevels !== false}
                  onChange={(e) => set('showSkillLevels', e.target.checked)}
                  className="accent-[#1E40AF]"
                />
                Show skill proficiency indicators
              </label>
            )}
          </div>
        )}

        <div>
          <label htmlFor="ds-photo-pos" className="block text-[11px] text-zinc-600 mb-1">
            Photo Placement
          </label>
          <select
            id="ds-photo-pos"
            value={d.photoPlacement}
            onChange={(e) => set('photoPlacement', e.target.value as PhotoPlacement)}
            className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded bg-white outline-none"
          >
            <option value="none">Hidden</option>
            <option value="top-left">Header Left</option>
            <option value="top-right">Header Right</option>
            <option value="center">Header Centered</option>
            <option value="sidebar">Sidebar Top</option>
          </select>
        </div>
      </AccordionSection>

      {/* 4. SPACING */}
      <AccordionSection
        title="4. Spacing"
        open={openSections.spacing}
        onToggle={() => toggleSection('spacing')}
      >
        <SliderNumberControl
          label="Section Spacing"
          value={d.sectionSpacing}
          min={6}
          max={36}
          step={1}
          unit="px"
          onChange={(v) => set('sectionSpacing', v, 'sp-section')}
        />
        <SliderNumberControl
          label="Paragraph Spacing"
          value={d.paragraphSpacing}
          min={2}
          max={18}
          step={1}
          unit="px"
          onChange={(v) => set('paragraphSpacing', v, 'sp-para')}
        />
        <SliderNumberControl
          label="Heading Spacing"
          value={d.headingSpacing ?? 6}
          min={0}
          max={18}
          step={1}
          unit="px"
          onChange={(v) => set('headingSpacing', v, 'sp-head')}
        />
        {d.columns === 2 && (
          <SliderNumberControl
            label="Column Gap"
            value={d.columnGap ?? 20}
            min={8}
            max={40}
            step={1}
            unit="px"
            onChange={(v) => set('columnGap', v, 'sp-colgap')}
          />
        )}
        <SliderNumberControl
          label="Page Padding Scale"
          value={d.pagePaddingScale ?? 1}
          min={0.7}
          max={1.4}
          step={0.05}
          unit="×"
          onChange={(v) => set('pagePaddingScale', v, 'sp-padscale')}
        />
      </AccordionSection>

      {/* 5. BORDERS & DIVIDERS */}
      <AccordionSection
        title="5. Borders & Dividers"
        open={openSections.borders}
        onToggle={() => toggleSection('borders')}
      >
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="ds-border" className="block text-[11px] text-zinc-600 mb-1">
              Page Border
            </label>
            <select
              id="ds-border"
              value={d.borderStyle}
              onChange={(e) => set('borderStyle', e.target.value as BorderStyle)}
              className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded bg-white outline-none"
            >
              <option value="none">None</option>
              <option value="top-bar">Top Accent Bar</option>
              <option value="subtle">Subtle Hairline</option>
              <option value="frame">Accent Frame</option>
              <option value="double">Double Classic</option>
            </select>
          </div>
          <div>
            <label htmlFor="ds-sec-border" className="block text-[11px] text-zinc-600 mb-1">
              Section Border
            </label>
            <select
              id="ds-sec-border"
              value={d.sectionBorderStyle ?? 'none'}
              onChange={(e) => set('sectionBorderStyle', e.target.value as SectionBorderStyle)}
              className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded bg-white outline-none"
            >
              <option value="none">None</option>
              <option value="subtle">Subtle Box</option>
              <option value="solid">Solid Outline</option>
              <option value="dashed">Dashed Box</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="ds-divider" className="block text-[11px] text-zinc-600 mb-1">
            Section Divider Style
          </label>
          <select
            id="ds-divider"
            value={d.dividerStyle}
            onChange={(e) => set('dividerStyle', e.target.value as DividerStyle)}
            className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded bg-white outline-none"
          >
            <option value="line">Hairline</option>
            <option value="thick">Thick Rule</option>
            <option value="double">Double Line</option>
            <option value="dotted">Dotted</option>
            <option value="accent-bar">Accent Bar</option>
            <option value="underline-short">Short Underline</option>
            <option value="tinted-band">Tinted Band</option>
            <option value="none">None</option>
          </select>
        </div>

        {d.columns === 2 && (
          <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(d.verticalDivider)}
              onChange={(e) => set('verticalDivider', e.target.checked)}
              className="accent-[#1E40AF]"
            />
            Show vertical column divider
          </label>
        )}

        <SliderNumberControl
          label="Border Thickness"
          value={d.borderThickness ?? 1}
          min={0.5}
          max={4}
          step={0.25}
          unit="px"
          onChange={(v) => set('borderThickness', v, 'bd-thick')}
        />
        <SliderNumberControl
          label="Divider Spacing"
          value={d.dividerSpacing ?? 5}
          min={0}
          max={16}
          step={1}
          unit="px"
          onChange={(v) => set('dividerSpacing', v, 'bd-divspace')}
        />
      </AccordionSection>
    </div>
  );
};

function AccordionSection({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white border border-zinc-200 rounded-md overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-zinc-50 cursor-pointer"
      >
        <span className="text-[12px] font-semibold text-zinc-900">{title}</span>
        {open ? (
          <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
        )}
      </button>
      {open && <div className="px-3 pb-3 pt-1 border-t border-zinc-100 space-y-2.5">{children}</div>}
    </section>
  );
}

function SliderNumberControl({
  label,
  value,
  min,
  max,
  step,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (val: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
        <span className="text-zinc-600 truncate">{label}</span>
        <div className="flex items-center gap-1 shrink-0">
          <input
            type="number"
            aria-label={`${label} numeric`}
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => {
              const num = parseFloat(e.target.value);
              if (!Number.isNaN(num)) {
                onChange(Math.max(min, Math.min(max, num)));
              }
            }}
            className="w-14 px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-right border border-zinc-200 rounded bg-white outline-none focus:border-[#1E40AF]"
          />
          {unit && <span className="text-[10px] text-zinc-400 w-4">{unit}</span>}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-[#1E40AF] h-1.5 bg-zinc-200 rounded-lg cursor-pointer"
      />
    </div>
  );
}

function ColorHexRgbRow({
  label,
  value,
  rgbOpen,
  onToggleRgb,
  onChange,
  onCommit,
}: {
  label: string;
  value: string;
  rgbOpen: boolean;
  onToggleRgb: () => void;
  onChange: (hex: string) => void;
  onCommit: (hex: string) => void;
}) {
  const safeHex = normalizeHexColor(value) ?? '#18181B';
  const [hexDraft, setHexDraft] = useState(safeHex);
  const rgb = hexToRgbParts(safeHex);

  useEffect(() => {
    setHexDraft(safeHex);
  }, [safeHex]);

  return (
    <div className="border border-zinc-200 rounded px-2 py-1.5 bg-zinc-50/40 space-y-1.5">
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={safeHex}
          onChange={(e) => onChange(e.target.value)}
          onBlur={(e) => onCommit(e.target.value)}
          className="w-5 h-5 border-0 p-0 bg-transparent cursor-pointer shrink-0"
        />
        <span className="text-[11px] text-zinc-700 flex-1 truncate">{label}</span>
        <input
          type="text"
          aria-label={`${label} hex`}
          value={hexDraft}
          onChange={(e) => {
            const v = e.target.value;
            setHexDraft(v);
            const norm = normalizeHexColor(v);
            if (norm) onChange(norm);
          }}
          onBlur={() => {
            const norm = normalizeHexColor(hexDraft);
            if (norm) {
              setHexDraft(norm);
              onCommit(norm);
            } else {
              setHexDraft(safeHex);
            }
          }}
          className="w-[68px] px-1.5 py-0.5 text-[10px] font-mono uppercase border border-zinc-200 rounded bg-white outline-none focus:border-[#1E40AF]"
        />
        <button
          type="button"
          onClick={onToggleRgb}
          aria-label={`Toggle RGB for ${label}`}
          className={`text-[10px] font-medium px-1 py-0.5 rounded cursor-pointer ${
            rgbOpen ? 'bg-[#1E40AF] text-white' : 'text-zinc-500 hover:bg-zinc-200'
          }`}
        >
          RGB
        </button>
      </div>
      {rgbOpen && (
        <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-zinc-200/70">
          {([
            ['R', rgb.r],
            ['G', rgb.g],
            ['B', rgb.b],
          ] as const).map(([channel, val]) => (
            <label key={channel} className="flex items-center gap-1 text-[10px] text-zinc-500">
              <span>{channel}</span>
              <input
                type="number"
                aria-label={`${label} ${channel}`}
                min={0}
                max={255}
                value={val}
                onChange={(e) => {
                  const n = Math.max(0, Math.min(255, Number(e.target.value) || 0));
                  const nextHex =
                    channel === 'R'
                      ? rgbPartsToHex(n, rgb.g, rgb.b)
                      : channel === 'G'
                      ? rgbPartsToHex(rgb.r, n, rgb.b)
                      : rgbPartsToHex(rgb.r, rgb.g, n);
                  onCommit(nextHex);
                }}
                className="w-full px-1 py-0.5 text-[10px] font-mono tabular-nums border border-zinc-200 rounded bg-white text-zinc-800 outline-none"
              />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
