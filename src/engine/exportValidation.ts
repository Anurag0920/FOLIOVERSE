import { FolioDocument, Orientation, PaperSize } from '../types/document';
import { stripHtml } from '../utils/documentUtils';

export interface PdfExportOptions {
  pageSize: PaperSize;
  orientation: Orientation;
  customWidthMm: number;
  customHeightMm: number;
  pageRange: string; // "all" or e.g. "1-2, 4"
  includePageNumbers: boolean;
  includeHeadersFooters: boolean;
  includeBackgroundGraphics: boolean;
}

export interface FontMappingInfo {
  role: 'Body' | 'Heading';
  requestedFamily: string;
  pdfStandardFont: string;
  embeddedCustomFont: false;
  note: string;
}

export interface ExportValidationIssue {
  level: 'error' | 'warning';
  code: string;
  message: string;
}

export interface ExportValidationReport {
  valid: boolean;
  errors: ExportValidationIssue[];
  warnings: ExportValidationIssue[];
  fonts: FontMappingInfo[];
  unsupportedChars: string[];
  estimatedEmpty: boolean;
}

export function createDefaultExportOptions(doc: FolioDocument): PdfExportOptions {
  return {
    pageSize: doc.page.size,
    orientation: doc.page.orientation,
    customWidthMm: doc.page.customWidthMm || 210,
    customHeightMm: doc.page.customHeightMm || 297,
    pageRange: 'all',
    includePageNumbers: Boolean(doc.page.showPageNumbers),
    includeHeadersFooters: Boolean(doc.page.showHeader || doc.page.showFooter !== false),
    includeBackgroundGraphics: true,
  };
}

export function isSerifFontFamily(family: string): boolean {
  const withoutSansSerif = (family || '').replace(/\bsans[- ]serif\b/gi, '');
  return /\b(serif|lora|merriweather|playfair|georgia|times|garamond|cambria|baskerville|crimson|libre baskerville|ibm plex serif|source serif|noto serif|pt serif)\b/i.test(
    withoutSansSerif
  );
}

export function isMonoFontFamily(family: string): boolean {
  return /\b(mono|monospace|courier|jetbrains|consolas|fira code|menlo|inconsolata|roboto mono)\b/i.test(
    family || ''
  );
}

function cleanFontLabel(family: string): string {
  const first = (family || 'System Sans').split(',')[0].replace(/['"]/g, '').trim();
  return first || 'System Sans';
}

/**
 * Honestly describes how the selected CSS font maps to PDF Standard Type 1 fonts.
 * Custom TTF/WOFF fonts are NOT embedded inside pdf-lib output; Browser Print uses exact rendered fonts.
 */
export function resolvePdfFontInfo(doc: FolioDocument): FontMappingInfo[] {
  const describe = (role: 'Body' | 'Heading', raw: string): FontMappingInfo => {
    const label = cleanFontLabel(raw);
    const mono = isMonoFontFamily(raw);
    const serif = isSerifFontFamily(raw);
    const pdfStandardFont = mono
      ? 'Courier (Standard PDF Font)'
      : serif
      ? 'Times-Roman (Standard PDF Font)'
      : 'Helvetica (Standard PDF Font)';
    const exactMatch =
      (mono && /courier/i.test(label)) ||
      (serif && /^times/i.test(label)) ||
      (!mono && !serif && /^helvetica/i.test(label));
    return {
      role,
      requestedFamily: label,
      pdfStandardFont,
      embeddedCustomFont: false,
      note: exactMatch
        ? 'Matches standard PDF font metrics directly.'
        : `Mapped to ${pdfStandardFont.split(' (')[0]} for selectable text. Use Print / Save as PDF for exact "${label}" rendering.`,
    };
  };

  return [
    describe('Heading', doc.design.headingFontFamily),
    describe('Body', doc.design.fontFamily),
  ];
}

/**
 * Transliterates common typographic Unicode characters into WinAnsi-safe equivalents
 * and records any remaining characters outside Latin-1 / WinAnsi that cannot be drawn.
 */
export function toWinAnsiSafeWithStats(text: string): { safe: string; unsupported: string[] } {
  const normalized = (text || '')
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2012\u2013\u2212]/g, '-')
    .replace(/[\u2014\u2015]/g, '--')
    .replace(/\u2026/g, '...')
    .replace(/[\u2022\u2023\u25E6\u25AA\u25CF]/g, '•')
    .replace(/\u00B7/g, '·')
    .replace(/\u20AC/g, 'EUR')
    .replace(/\u2122/g, 'TM')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u200B\u200C\u200D\uFEFF]/g, '')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=');

  const unsupportedSet = new Set<string>();
  let safe = '';
  for (const ch of normalized) {
    const code = ch.codePointAt(0) ?? 0;
    if (
      ch === '\n' ||
      ch === '\r' ||
      ch === '\t' ||
      (code >= 0x20 && code <= 0x7e) ||
      (code >= 0xa0 && code <= 0xff)
    ) {
      safe += ch;
    } else if (code === 0x2022) {
      safe += '•';
    } else {
      unsupportedSet.add(ch);
    }
  }
  return { safe, unsupported: Array.from(unsupportedSet) };
}

export function collectAllDocumentText(doc: FolioDocument): string {
  const parts: string[] = [
    doc.title,
    doc.personal.fullName,
    doc.personal.professionalTitle,
    doc.personal.email,
    doc.personal.phone,
    doc.personal.address,
    doc.personal.website,
    doc.personal.linkedin,
    doc.personal.github,
    doc.personal.portfolio || '',
    doc.page.headerText || '',
    doc.page.footerText || '',
  ];

  if (doc.type === 'cover-letter') {
    parts.push(
      doc.coverLetter.date,
      doc.coverLetter.recipientName,
      doc.coverLetter.recipientTitle,
      doc.coverLetter.companyName,
      doc.coverLetter.companyAddress,
      doc.coverLetter.subject,
      doc.coverLetter.greeting,
      stripHtml(doc.coverLetter.body),
      doc.coverLetter.closing,
      doc.coverLetter.signatureText
    );
  } else {
    for (const sec of doc.sections.filter((s) => s.visible)) {
      parts.push(sec.title);
      if (sec.body) parts.push(stripHtml(sec.body));
      for (const e of sec.entries) {
        parts.push(e.title, e.subtitle, e.location, e.fieldOfStudy || '', e.grade || '', stripHtml(e.description || ''));
      }
    }
  }

  return parts.filter(Boolean).join(' ');
}

export function isSupportedPdfImageDataUrl(dataUrl?: string | null): boolean {
  if (!dataUrl) return true;
  return /^data:image\/(png|jpeg|jpg);base64,/i.test(dataUrl.trim());
}

/**
 * Parses a human page range string such as "all", "", "1-2", or "1, 3-4".
 * Returns sorted unique 1-based page indices or an error message.
 */
export function parsePageRange(
  rangeInput: string,
  totalPages: number
): { ok: true; pages: number[] } | { ok: false; error: string } {
  const cleaned = (rangeInput || '').trim().toLowerCase();
  if (!cleaned || cleaned === 'all') {
    return {
      ok: true,
      pages: Array.from({ length: Math.max(1, totalPages) }, (_, i) => i + 1),
    };
  }

  const parts = cleaned.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) {
    return { ok: false, error: 'Enter "all" or a valid page range such as "1-2" or "1, 3".' };
  }

  const set = new Set<number>();
  for (const part of parts) {
    const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match) {
      return { ok: false, error: `Invalid page range token "${part}". Use numbers like "1-2" or "1, 3".` };
    }
    const start = parseInt(match[1], 10);
    const end = match[2] ? parseInt(match[2], 10) : start;
    if (start < 1 || end < 1 || end < start) {
      return { ok: false, error: `Invalid page range "${part}". Start page must be <= end page and >= 1.` };
    }
    if (totalPages > 0 && (start > totalPages || end > totalPages)) {
      return { ok: false, error: `Page range "${part}" exceeds document length (${totalPages} page${totalPages === 1 ? '' : 's'}).` };
    }
    for (let p = start; p <= end; p++) set.add(p);
  }

  return { ok: true, pages: Array.from(set).sort((a, b) => a - b) };
}

export function validateColorHex(hex?: string): boolean {
  if (!hex) return true;
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex.trim());
}

export function validateDocumentForExport(
  doc: FolioDocument,
  options: PdfExportOptions,
  estimatedTotalPages = 0
): ExportValidationReport {
  const errors: ExportValidationIssue[] = [];
  const warnings: ExportValidationIssue[] = [];

  if (!doc || !doc.type) {
    errors.push({ level: 'error', code: 'invalid-doc', message: 'Document data is missing or corrupted.' });
  }

  // Page dimensions check (check raw custom inputs before getPageDimensionsMm clamps them)
  if (options.pageSize === 'CUSTOM') {
    if (
      !Number.isFinite(options.customWidthMm) ||
      !Number.isFinite(options.customHeightMm) ||
      options.customWidthMm < 100 ||
      options.customWidthMm > 500 ||
      options.customHeightMm < 100 ||
      options.customHeightMm > 600
    ) {
      errors.push({
        level: 'error',
        code: 'invalid-page-size',
        message: `Custom page dimensions (${options.customWidthMm} × ${options.customHeightMm} mm) must be 100–500 mm wide and 100–600 mm tall.`,
      });
    }
  }

  // Page range syntax check (bounds validated after exact pagination if estimatedTotalPages === 0)
  const rangeCheck = parsePageRange(options.pageRange, estimatedTotalPages);
  if (!rangeCheck.ok) {
    errors.push({ level: 'error', code: 'invalid-page-range', message: rangeCheck.error });
  }

  // Content completeness check
  const allText = collectAllDocumentText(doc);
  const meaningfulContent =
    doc.type === 'cover-letter'
      ? `${doc.personal.fullName}${stripHtml(doc.coverLetter.body)}`.trim()
      : `${doc.personal.fullName}${doc.sections
          .filter((s) => s.visible)
          .map((s) => `${s.body ? stripHtml(s.body) : ''}${s.entries.map((e) => e.title + e.description).join('')}`)
          .join('')}`.trim();

  const estimatedEmpty = meaningfulContent.length === 0;
  if (estimatedEmpty) {
    warnings.push({
      level: 'warning',
      code: 'empty-content',
      message: 'This document appears empty. Add your name or content before sharing the exported PDF.',
    });
  } else if (!doc.personal.fullName.trim()) {
    warnings.push({
      level: 'warning',
      code: 'missing-name',
      message: 'Your full name is blank; the PDF header will use "Your Name" as a placeholder.',
    });
  }

  // Image asset format validation
  if (doc.personal.photo?.dataUrl && !isSupportedPdfImageDataUrl(doc.personal.photo.dataUrl)) {
    warnings.push({
      level: 'warning',
      code: 'unsupported-photo',
      message: 'Profile photo is not PNG/JPEG. Re-upload as PNG or JPEG for PDF export, or use browser Print.',
    });
  }
  if (doc.signature?.dataUrl && !isSupportedPdfImageDataUrl(doc.signature.dataUrl)) {
    warnings.push({
      level: 'warning',
      code: 'unsupported-signature',
      message: 'Signature image is not PNG/JPEG. Re-upload/redraw as PNG for PDF export.',
    });
  }
  for (const media of doc.extraMedia ?? []) {
    if (media.asset?.dataUrl && !isSupportedPdfImageDataUrl(media.asset.dataUrl)) {
      warnings.push({
        level: 'warning',
        code: 'unsupported-extra-media',
        message: `Extra image "${media.label}" is not PNG/JPEG and will be skipped in vector PDF export.`,
      });
    }
  }

  // Color validation
  const colorFields: [string, string | undefined][] = [
    ['accent', doc.design.accentColor],
    ['text', doc.design.textColor],
    ['muted', doc.design.mutedColor],
    ['background', doc.design.backgroundColor],
  ];
  for (const [label, val] of colorFields) {
    if (val && !validateColorHex(val)) {
      warnings.push({
        level: 'warning',
        code: `invalid-color-${label}`,
        message: `Invalid ${label} color "${val}". A safe fallback color will be used during PDF export.`,
      });
    }
  }

  // International / non-WinAnsi glyph check
  const { unsupported } = toWinAnsiSafeWithStats(allText);
  if (unsupported.length > 0) {
    const sample = unsupported.slice(0, 6).join(' ');
    warnings.push({
      level: 'warning',
      code: 'unsupported-glyphs',
      message: `${unsupported.length} character(s) (${sample}) are not supported by standard PDF fonts and will be omitted in vector PDF export. Use Print / Save as PDF to preserve all scripts and symbols.`,
    });
  }

  const fonts = resolvePdfFontInfo(doc);

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    fonts,
    unsupportedChars: unsupported,
    estimatedEmpty,
  };
}

/**
 * Returns a non-mutating copy of the document reflecting chosen export options.
 */
export function applyExportOptionsToDocument(
  doc: FolioDocument,
  options: PdfExportOptions
): FolioDocument {
  return {
    ...doc,
    page: {
      ...doc.page,
      size: options.pageSize,
      orientation: options.orientation,
      customWidthMm: options.customWidthMm,
      customHeightMm: options.customHeightMm,
      showPageNumbers: options.includePageNumbers,
      showHeader: options.includeHeadersFooters ? doc.page.showHeader : false,
      showFooter: options.includeHeadersFooters ? doc.page.showFooter !== false : false,
    },
    design: options.includeBackgroundGraphics
      ? { ...doc.design }
      : {
          ...doc.design,
          backgroundColor: '#FFFFFF',
          headerBgColor: '#FFFFFF',
          headerTextColor: doc.design.textColor,
          sidebarBgColor: '#FFFFFF',
          sidebarTextColor: doc.design.textColor,
        },
  };
}
