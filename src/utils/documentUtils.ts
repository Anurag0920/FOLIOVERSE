import {
  AppRoute,
  CoverLetterBlock,
  CoverLetterData,
  DocumentSection,
  DocumentType,
  FolioDocument,
  MediaAsset,
  PageSettings,
  PaperSize,
  PersonalInfo,
  SectionEntry,
  SectionType,
} from '../types/document';
import {
  BLANK_COVER_LETTER,
  BLANK_PERSONAL_INFO,
  BLANK_RESUME_SECTIONS,
  DEFAULT_PAGE_SETTINGS,
  SAMPLE_COVER_LETTER,
  SAMPLE_CV_SECTIONS,
  SAMPLE_PERSONAL_INFO,
  SAMPLE_RESUME_SECTIONS,
} from '../data/sampleData';
import { findCoverLetterTemplate, findResumeTemplate } from '../data/templates';

export const MM_TO_PX = 96 / 25.4; // 3.7795275591 px per mm at 96 dpi
export const MM_TO_PT = 72 / 25.4; // 2.8346456693 pt per mm in PDF

export function makeId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

export function getPageDimensionsMm(page: PageSettings): { widthMm: number; heightMm: number } {
  let baseW = 210;
  let baseH = 297;
  if (page.size === 'LETTER') {
    baseW = 215.9;
    baseH = 279.4;
  } else if (page.size === 'LEGAL') {
    baseW = 215.9;
    baseH = 355.6;
  } else if (page.size === 'CUSTOM') {
    baseW = Math.max(100, Math.min(500, page.customWidthMm || 210));
    baseH = Math.max(100, Math.min(600, page.customHeightMm || 297));
  }
  if (page.orientation === 'landscape') {
    return { widthMm: Math.max(baseW, baseH), heightMm: Math.min(baseW, baseH) };
  }
  return { widthMm: Math.min(baseW, baseH), heightMm: Math.max(baseW, baseH) };
}

export function mmToPx(mm: number): number {
  return mm * MM_TO_PX;
}

export function mmToPt(mm: number): number {
  return mm * MM_TO_PT;
}

export function isValidHexColor(value: string): boolean {
  return /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test((value || '').trim());
}

export function normalizeHexColor(value: string): string | null {
  const cleaned = (value || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${cleaned
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
}

export function hexToRgbParts(hex: string): { r: number; g: number; b: number } {
  const normalized = normalizeHexColor(hex) ?? '#18181B';
  const raw = normalized.slice(1);
  return {
    r: parseInt(raw.slice(0, 2), 16),
    g: parseInt(raw.slice(2, 4), 16),
    b: parseInt(raw.slice(4, 6), 16),
  };
}

export function rgbPartsToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(Number.isFinite(n) ? n : 0)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToRgbString(hex: string): string {
  const { r, g, b } = hexToRgbParts(hex);
  return `${r}, ${g}, ${b}`;
}

export const SECTION_LABELS: Record<SectionType, string> = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  awards: 'Awards & Honors',
  languages: 'Languages',
  publications: 'Publications',
  volunteer: 'Volunteer Experience',
  internships: 'Internships',
  courses: 'Courses & Training',
  references: 'References',
  custom: 'Custom Section',
};

export function createEmptyEntry(): SectionEntry {
  return {
    id: makeId('entry'),
    title: '',
    subtitle: '',
    location: '',
    startDate: '',
    endDate: '',
    current: false,
    description: '',
    link: '',
    level: 4,
    group: '',
    fieldOfStudy: '',
    grade: '',
  };
}

export function createEmptySection(type: SectionType, customTitle?: string): DocumentSection {
  const isProse = type === 'summary' || type === 'custom';
  return {
    id: makeId('sec'),
    type,
    title: customTitle?.trim() || SECTION_LABELS[type],
    visible: true,
    column: type === 'skills' || type === 'languages' || type === 'certifications' ? 'sidebar' : 'main',
    body: isProse ? '<p></p>' : undefined,
    entries: isProse ? [] : [createEmptyEntry()],
  };
}

export function reorderArray<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function duplicateSection(section: DocumentSection): DocumentSection {
  const cloned = deepClone(section);
  return {
    ...cloned,
    id: makeId('sec'),
    title: `${section.title} (Copy)`,
    entries: cloned.entries.map((entry) => ({
      ...entry,
      id: makeId('entry'),
    })),
  };
}

export function duplicateEntry(entry: SectionEntry): SectionEntry {
  return {
    ...deepClone(entry),
    id: makeId('entry'),
  };
}

export function clearDocumentContent(doc: FolioDocument): FolioDocument {
  if (doc.type === 'cover-letter') {
    return {
      ...doc,
      personal: deepClone(BLANK_PERSONAL_INFO),
      coverLetter: deepClone(BLANK_COVER_LETTER),
      signature: null,
      updatedAt: Date.now(),
    };
  }
  return {
    ...doc,
    personal: deepClone(BLANK_PERSONAL_INFO),
    sections: doc.sections.map((sec) => ({
      ...sec,
      body: sec.type === 'summary' || sec.type === 'custom' ? '<p></p>' : undefined,
      entries: sec.type === 'summary' || sec.type === 'custom' ? [] : [createEmptyEntry()],
    })),
    signature: null,
    updatedAt: Date.now(),
  };
}

export function restoreDefaultSectionStructure(doc: FolioDocument): FolioDocument {
  if (doc.type === 'cover-letter') return doc;
  const tpl = findResumeTemplate(doc.templateId);
  const templateBase = doc.type === 'cv' ? SAMPLE_CV_SECTIONS : BLANK_RESUME_SECTIONS;
  const freshSections: DocumentSection[] =
    doc.type === 'cv'
      ? templateBase.map((s) => ({
          id: makeId('sec'),
          type: s.type,
          title: s.title,
          visible: true,
          column: tpl.design.columns === 2 && tpl.sidebarSectionTypes.includes(s.type) ? 'sidebar' : 'main',
          body: s.type === 'summary' || s.type === 'custom' ? '<p></p>' : undefined,
          entries: s.type === 'summary' || s.type === 'custom' ? [] : [createEmptyEntry()],
        }))
      : deepClone(BLANK_RESUME_SECTIONS).map((sec) => ({
          ...sec,
          id: makeId('sec'),
          column: tpl.design.columns === 2 && tpl.sidebarSectionTypes.includes(sec.type) ? 'sidebar' : 'main',
        }));

  return {
    ...doc,
    sections: freshSections,
    updatedAt: Date.now(),
  };
}

export function computePageCountFromHeight(contentHeightPx: number, pageHeightPx: number): number {
  if (!pageHeightPx || pageHeightPx <= 0) return 1;
  // Allow tiny rounding tolerance (6px) so borderline 1-page docs don't falsely report 2 pages
  return Math.max(1, Math.ceil(Math.max(0, contentHeightPx - 6) / pageHeightPx));
}

export function createDocumentFromTemplate(
  type: DocumentType,
  templateId: string,
  options?: {
    useSampleData?: boolean;
    title?: string;
    defaultPaperSize?: PaperSize;
    defaultMarginMm?: number;
  }
): FolioDocument {
  const useSample = options?.useSampleData ?? true;
  const now = Date.now();
  const basePage: PageSettings = {
    ...DEFAULT_PAGE_SETTINGS,
    size: options?.defaultPaperSize ?? DEFAULT_PAGE_SETTINGS.size,
    marginTopMm: options?.defaultMarginMm ?? DEFAULT_PAGE_SETTINGS.marginTopMm,
    marginRightMm: options?.defaultMarginMm ?? DEFAULT_PAGE_SETTINGS.marginRightMm,
    marginBottomMm: options?.defaultMarginMm ?? DEFAULT_PAGE_SETTINGS.marginBottomMm,
    marginLeftMm: options?.defaultMarginMm ?? DEFAULT_PAGE_SETTINGS.marginLeftMm,
  };

  if (type === 'cover-letter') {
    const tpl = findCoverLetterTemplate(templateId);
    return {
      id: makeId('doc'),
      title: options?.title ?? `Untitled Cover Letter (${tpl.name})`,
      type: 'cover-letter',
      templateId: tpl.id,
      createdAt: now,
      updatedAt: now,
      personal: deepClone(useSample ? SAMPLE_PERSONAL_INFO : BLANK_PERSONAL_INFO),
      sections: [],
      coverLetter: deepClone(useSample ? SAMPLE_COVER_LETTER : BLANK_COVER_LETTER),
      signature: null,
      extraMedia: [],
      design: deepClone(tpl.design),
      page: { ...basePage, marginTopMm: 18, marginBottomMm: 18, marginLeftMm: 18, marginRightMm: 18 },
    };
  }

  const tpl = findResumeTemplate(templateId);
  const sampleSections = type === 'cv' ? SAMPLE_CV_SECTIONS : SAMPLE_RESUME_SECTIONS;
  const sections = deepClone(useSample ? sampleSections : BLANK_RESUME_SECTIONS).map((sec) => ({
    ...sec,
    column: tpl.design.columns === 2 && tpl.sidebarSectionTypes.includes(sec.type) ? 'sidebar' : 'main',
  })) as DocumentSection[];

  return {
    id: makeId('doc'),
    title: options?.title ?? `Untitled ${type === 'cv' ? 'CV' : 'Resume'} (${tpl.name})`,
    type,
    templateId: tpl.id,
    createdAt: now,
    updatedAt: now,
    personal: deepClone(useSample ? SAMPLE_PERSONAL_INFO : BLANK_PERSONAL_INFO),
    sections,
    coverLetter: deepClone(BLANK_COVER_LETTER),
    signature: null,
    extraMedia: [],
    design: deepClone(tpl.design),
    page: { ...basePage, ...(tpl.defaultPage ?? {}) },
  };
}

/**
 * Applies a new template's visual design and column layout to an existing document
 * while preserving 100% of user content, personal info, photo, signature, and custom sections.
 */
export function applyTemplateToDocument(doc: FolioDocument, templateId: string): FolioDocument {
  if (doc.type === 'cover-letter') {
    const tpl = findCoverLetterTemplate(templateId);
    return {
      ...doc,
      templateId: tpl.id,
      design: deepClone(tpl.design),
      updatedAt: Date.now(),
    };
  }

  const tpl = findResumeTemplate(templateId);
  const mappedSections: DocumentSection[] = doc.sections.map((sec) => ({
    ...sec,
    column:
      tpl.design.columns === 2 && tpl.sidebarSectionTypes.includes(sec.type)
        ? 'sidebar'
        : 'main',
  }));

  return {
    ...doc,
    templateId: tpl.id,
    design: deepClone(tpl.design),
    sections: mappedSections,
    updatedAt: Date.now(),
  };
}

export function duplicateDocument(doc: FolioDocument): FolioDocument {
  const now = Date.now();
  return {
    ...deepClone(doc),
    id: makeId('doc'),
    title: `${doc.title} (Copy)`,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Strict allowlist HTML sanitizer to keep rich text safe without external dependencies.
 * Strips script/style/iframe tags and all on* / javascript: attributes.
 */
export function sanitizeHtml(raw: string): string {
  if (!raw) return '';
  let clean = raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed|meta|link|svg|math|form|input|button|textarea)[\s\S]*?>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|meta|link|svg|math|form|input|button|textarea)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/gi, '')
    .replace(/(javascript|vbscript|data)\s*:/gi, '');

  const escapeAttr = (val: string) =>
    val.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const clampInlineFontSize = (rawSize: string): string | null => {
    const m = rawSize.match(/^([0-9.]+)(pt|px|em|%)$/i);
    if (!m) return null;
    const num = Number(m[1]);
    const unit = m[2].toLowerCase();
    if (!Number.isFinite(num) || num <= 0) return null;
    if (unit === 'pt') return `${Math.min(72, Math.max(6, num))}pt`;
    if (unit === 'px') return `${Math.min(96, Math.max(8, num))}px`;
    if (unit === 'em') return `${Math.min(6, Math.max(0.5, num))}em`;
    return `${Math.min(400, Math.max(50, num))}%`;
  };

  const allowedTags = new Set(['p', 'br', 'b', 'strong', 'i', 'em', 'u', 'ul', 'ol', 'li', 'div', 'span', 'a', 'h4']);
  clean = clean.replace(/<\/?([a-zA-Z0-9]+)([^>]*)>/g, (match, tagName: string, attrs: string) => {
    const tag = tagName.toLowerCase();
    if (!allowedTags.has(tag)) return '';
    if (match.startsWith('</')) return `</${tag}>`;
    if (tag === 'a') {
      const hrefMatch = attrs.match(/href\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]*))/i);
      const href = hrefMatch ? (hrefMatch[2] || hrefMatch[3] || hrefMatch[4] || '') : '';
      const trimmedHref = href.trim();
      const safeHref = /^(https?:|mailto:|tel:|#)/i.test(trimmedHref) ? trimmedHref : '#';
      return `<a href="${escapeAttr(safeHref)}" target="_blank" rel="noopener noreferrer">`;
    }
    if (tag === 'span') {
      const sizeMatch = attrs.match(/style\s*=\s*["'][^"']*font-size\s*:\s*([0-9.]+(?:pt|px|em|%))[^"']*["']/i);
      if (sizeMatch) {
        const clamped = clampInlineFontSize(sizeMatch[1]);
        if (clamped) return `<span style="font-size:${clamped}">`;
      }
      return '<span>';
    }
    const alignMatch = attrs.match(/style\s*=\s*["'][^"']*text-align\s*:\s*(left|center|right|justify)[^"']*["']/i);
    if (alignMatch) {
      return `<${tag} style="text-align:${alignMatch[1].toLowerCase()}">`;
    }
    return `<${tag}>`;
  });

  return clean;
}

/**
 * Splits a cover letter's combined HTML body into structured editable blocks
 * (Opening, Body, Closing) without losing formatting.
 */
export function ensureCoverLetterBlocks(cl: CoverLetterData): CoverLetterBlock[] {
  if (Array.isArray(cl.blocks) && cl.blocks.length > 0) {
    return cl.blocks;
  }
  const raw = (cl.body || '').trim();
  if (!raw || raw === '<p></p>') {
    return [
      { id: 'blk-open', kind: 'opening', label: 'Opening Paragraph', html: '<p></p>' },
      { id: 'blk-body-1', kind: 'body', label: 'Body Paragraph', html: '<p></p>' },
      { id: 'blk-close', kind: 'closing', label: 'Closing Paragraph', html: '<p></p>' },
    ];
  }
  const chunks = raw.match(/<(p|ul|ol|h4|div)[^>]*>[\s\S]*?<\/\1>/gi) ?? [raw];
  if (chunks.length === 1) {
    return [{ id: 'blk-open', kind: 'opening', label: 'Opening Paragraph', html: chunks[0] }];
  }
  if (chunks.length === 2) {
    return [
      { id: 'blk-open', kind: 'opening', label: 'Opening Paragraph', html: chunks[0] },
      { id: 'blk-close', kind: 'closing', label: 'Closing Paragraph', html: chunks[1] },
    ];
  }
  return chunks.map((html, idx) => {
    if (idx === 0) return { id: `blk-open-${idx}`, kind: 'opening' as const, label: 'Opening Paragraph', html };
    if (idx === chunks.length - 1) return { id: `blk-close-${idx}`, kind: 'closing' as const, label: 'Closing Paragraph', html };
    return { id: `blk-body-${idx}`, kind: 'body' as const, label: `Body Paragraph ${idx}`, html };
  });
}

export function combineCoverLetterBlocksToHtml(blocks: CoverLetterBlock[]): string {
  return blocks
    .map((b) => (b.html || '').trim())
    .filter((h) => Boolean(h))
    .join('\n');
}

/**
 * Applies visual styling tokens from a saved Resume/CV onto a Cover Letter
 * without touching sender contact details, recipient, or written letter content.
 */
export function applyResumeThemeToCoverLetter(
  letter: FolioDocument,
  resume: FolioDocument
): FolioDocument {
  return {
    ...letter,
    design: {
      ...letter.design,
      fontFamily: resume.design.fontFamily,
      headingFontFamily: resume.design.headingFontFamily,
      textColor: resume.design.textColor,
      mutedColor: resume.design.mutedColor,
      accentColor: resume.design.accentColor,
      headingColor: resume.design.headingColor ?? resume.design.accentColor,
      linkColor: resume.design.linkColor ?? resume.design.accentColor,
      backgroundColor: resume.design.backgroundColor,
      sidebarBgColor: resume.design.sidebarBgColor,
      sidebarTextColor: resume.design.sidebarTextColor,
      headerBgColor: resume.design.headerBgColor,
      headerTextColor: resume.design.headerTextColor,
      borderColor: resume.design.borderColor,
      dividerColor: resume.design.dividerColor,
      dividerStyle: resume.design.dividerStyle,
      borderStyle: resume.design.borderStyle,
    },
    coverLetter: {
      ...letter.coverLetter,
      linkedResumeId: resume.id,
    },
    updatedAt: Date.now(),
  };
}

/**
 * Explicitly copies sender contact fields from a saved Resume/CV onto a Cover Letter
 * while preserving 100% of recipient details, subject, greeting, and body content.
 */
export function copySenderInfoFromResume(
  letter: FolioDocument,
  resume: FolioDocument
): FolioDocument {
  return {
    ...letter,
    personal: {
      ...letter.personal,
      fullName: resume.personal.fullName,
      professionalTitle: resume.personal.professionalTitle,
      email: resume.personal.email,
      phone: resume.personal.phone,
      address: resume.personal.address,
      website: resume.personal.website,
      linkedin: resume.personal.linkedin,
      github: resume.personal.github,
      portfolio: resume.personal.portfolio,
    },
    coverLetter: {
      ...letter.coverLetter,
      linkedResumeId: resume.id,
      signatureText: letter.coverLetter.signatureText || resume.personal.fullName,
    },
    updatedAt: Date.now(),
  };
}

export interface TextLineBlock {
  kind: 'paragraph' | 'bullet' | 'numbered';
  text: string;
  index?: number;
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&middot;/g, '·')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–');
}

export function stripHtml(html: string): string {
  if (!html) return '';
  return decodeHtmlEntities(
    html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, '')
  )
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function htmlToTextBlocks(html: string): TextLineBlock[] {
  if (!html) return [];
  const blocks: TextLineBlock[] = [];
  const normalized = html.replace(/\r?\n/g, ' ');

  // Extract ordered / unordered lists and standalone paragraphs sequentially
  const tokenRegex = /<(ul|ol)[^>]*>([\s\S]*?)<\/\1>|<(p|div|h4)[^>]*>([\s\S]*?)<\/\3>/gi;
  let match: RegExpExecArray | null;
  let lastIndex = 0;

  while ((match = tokenRegex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      const stray = stripHtml(normalized.slice(lastIndex, match.index));
      if (stray) blocks.push({ kind: 'paragraph', text: stray });
    }
    if (match[1]) {
      const listType = match[1].toLowerCase();
      const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
      let liMatch: RegExpExecArray | null;
      let num = 1;
      while ((liMatch = liRegex.exec(match[2])) !== null) {
        const text = stripHtml(liMatch[1]).replace(/\s+/g, ' ').trim();
        if (text) {
          blocks.push(
            listType === 'ol'
              ? { kind: 'numbered', text, index: num++ }
              : { kind: 'bullet', text }
          );
        }
      }
    } else if (match[3]) {
      const text = stripHtml(match[4]).replace(/\s+/g, ' ').trim();
      if (text) blocks.push({ kind: 'paragraph', text });
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < normalized.length) {
    const tail = stripHtml(normalized.slice(lastIndex));
    if (tail) blocks.push({ kind: 'paragraph', text: tail });
  }

  if (blocks.length === 0) {
    const fallback = stripHtml(normalized);
    if (fallback) {
      fallback.split('\n').forEach((line) => {
        const t = line.trim();
        if (t) blocks.push({ kind: 'paragraph', text: t });
      });
    }
  }

  return blocks;
}

export function exportDocumentsJson(docs: FolioDocument[]): string {
  return JSON.stringify(
    {
      app: 'FOLIOVERSE',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      documents: docs,
    },
    null,
    2
  );
}

function sanitizeImportedUrl(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return /^(https?:|mailto:|tel:)/i.test(trimmed) ? trimmed : '';
  }
  return trimmed;
}

function stripUnsafeKeys<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const safe: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    safe[key] = value;
  }
  return safe as Partial<T>;
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function sanitizeImportedFontFamily(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val.replace(/[;{}<>\\]/g, '').trim();
  return cleaned.length > 0 && cleaned.length <= 160 ? cleaned : fallback;
}

function sanitizeImportedColor(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  return normalizeHexColor(val) ?? fallback;
}

function sanitizeImportedMediaAsset(val: unknown): MediaAsset | null {
  if (!val || typeof val !== 'object') return null;
  const obj = val as Partial<MediaAsset>;
  if (typeof obj.dataUrl !== 'string' || !/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(obj.dataUrl)) {
    return null;
  }
  return {
    ...obj,
    dataUrl: obj.dataUrl,
    width: typeof obj.width === 'number' && Number.isFinite(obj.width) ? Math.min(400, Math.max(20, obj.width)) : 72,
    offsetX: typeof obj.offsetX === 'number' && Number.isFinite(obj.offsetX) ? obj.offsetX : 0,
    offsetY: typeof obj.offsetY === 'number' && Number.isFinite(obj.offsetY) ? obj.offsetY : 0,
  };
}

export function parseImportedJson(rawJson: string): { ok: true; documents: FolioDocument[] } | { ok: false; error: string } {
  try {
    if (!rawJson || typeof rawJson !== 'string') {
      return { ok: false, error: 'The selected file is empty.' };
    }
    const parsed = JSON.parse(rawJson);
    const list: unknown[] = Array.isArray(parsed)
      ? parsed
      : parsed && Array.isArray(parsed.documents)
      ? parsed.documents
      : parsed && typeof parsed === 'object' && 'id' in parsed && 'type' in parsed
      ? [parsed]
      : [];

    if (list.length === 0) {
      return { ok: false, error: 'No valid FOLIOVERSE documents found in this JSON file.' };
    }

    const validDocs: FolioDocument[] = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<FolioDocument>;
      if (!obj.type || !['resume', 'cv', 'cover-letter'].includes(obj.type)) continue;

      const fallbackTemplate =
        obj.type === 'cover-letter'
          ? findCoverLetterTemplate('cl-02')
          : obj.type === 'cv'
          ? findResumeTemplate('cv-01')
          : findResumeTemplate('res-modern-02');

      const resolvedTemplate =
        typeof obj.templateId === 'string' && obj.templateId
          ? obj.type === 'cover-letter'
            ? findCoverLetterTemplate(obj.templateId)
            : findResumeTemplate(obj.templateId)
          : fallbackTemplate;

      const rawPersonal: Partial<PersonalInfo> =
        obj.personal && typeof obj.personal === 'object' ? obj.personal : {};
      const safePersonal: PersonalInfo = {
        ...BLANK_PERSONAL_INFO,
        ...rawPersonal,
        fullName: typeof rawPersonal.fullName === 'string' ? rawPersonal.fullName : '',
        professionalTitle: typeof rawPersonal.professionalTitle === 'string' ? rawPersonal.professionalTitle : '',
        email: typeof rawPersonal.email === 'string' ? rawPersonal.email : '',
        phone: typeof rawPersonal.phone === 'string' ? rawPersonal.phone : '',
        address: typeof rawPersonal.address === 'string' ? rawPersonal.address : '',
        website: sanitizeImportedUrl(rawPersonal.website),
        linkedin: sanitizeImportedUrl(rawPersonal.linkedin),
        github: sanitizeImportedUrl(rawPersonal.github),
        portfolio: sanitizeImportedUrl(rawPersonal.portfolio),
        photo: sanitizeImportedMediaAsset(rawPersonal.photo),
      };

      const safeSections: DocumentSection[] = Array.isArray(obj.sections)
        ? obj.sections
            .filter((s): s is DocumentSection => Boolean(s && typeof s === 'object' && typeof (s as DocumentSection).type === 'string'))
            .map((s) => ({
              ...s,
              id: typeof s.id === 'string' && s.id ? s.id : makeId('sec'),
              title: typeof s.title === 'string' ? s.title : 'Section',
              visible: s.visible !== false,
              column: s.column === 'sidebar' ? 'sidebar' : 'main',
              body: typeof s.body === 'string' ? sanitizeHtml(s.body) : undefined,
              entries: Array.isArray(s.entries)
                ? s.entries
                    .filter((e): e is SectionEntry => Boolean(e && typeof e === 'object'))
                    .map((e) => ({
                      ...e,
                      id: typeof e.id === 'string' && e.id ? e.id : makeId('ent'),
                      title: typeof e.title === 'string' ? e.title : '',
                      subtitle: typeof e.subtitle === 'string' ? e.subtitle : '',
                      link: sanitizeImportedUrl(e.link),
                      description: typeof e.description === 'string' ? sanitizeHtml(e.description) : '',
                    }))
                : [],
            }))
        : [];

      const rawCl: Partial<CoverLetterData> =
        obj.coverLetter && typeof obj.coverLetter === 'object' ? obj.coverLetter : {};
      const safeCl: CoverLetterData = {
        ...BLANK_COVER_LETTER,
        ...rawCl,
        body: typeof rawCl.body === 'string' ? sanitizeHtml(rawCl.body) : '',
        blocks: Array.isArray(rawCl.blocks)
          ? rawCl.blocks
              .filter((b): b is CoverLetterBlock => Boolean(b && typeof b === 'object'))
              .map((b) => ({
                ...b,
                id: typeof b.id === 'string' && b.id ? b.id : makeId('blk'),
                html: typeof b.html === 'string' ? sanitizeHtml(b.html) : '',
              }))
          : undefined,
      };

      const rawPage: Partial<PageSettings> =
        obj.page && typeof obj.page === 'object' ? obj.page : {};
      const safeSize: PaperSize =
        rawPage.size === 'A4' || rawPage.size === 'LETTER' || rawPage.size === 'LEGAL' || rawPage.size === 'CUSTOM'
          ? rawPage.size
          : DEFAULT_PAGE_SETTINGS.size;

      const rawDesign =
        obj.design && typeof obj.design === 'object'
          ? (stripUnsafeKeys(obj.design as unknown as Record<string, unknown>) as Partial<typeof resolvedTemplate.design>)
          : {};
      const safePageObj = stripUnsafeKeys(rawPage as unknown as Record<string, unknown>) as Partial<PageSettings>;
      const baseDesign = resolvedTemplate.design;

      const safeDesign = {
        ...baseDesign,
        ...rawDesign,
        fontFamily: sanitizeImportedFontFamily(rawDesign.fontFamily, baseDesign.fontFamily),
        headingFontFamily: sanitizeImportedFontFamily(rawDesign.headingFontFamily, baseDesign.headingFontFamily),
        fontSize: clampNum(rawDesign.fontSize, 6.5, 16, baseDesign.fontSize),
        headingScale: clampNum(rawDesign.headingScale, 0.7, 1.8, baseDesign.headingScale),
        textColor: sanitizeImportedColor(rawDesign.textColor, baseDesign.textColor),
        mutedColor: sanitizeImportedColor(rawDesign.mutedColor, baseDesign.mutedColor),
        accentColor: sanitizeImportedColor(rawDesign.accentColor, baseDesign.accentColor),
        headingColor: rawDesign.headingColor ? sanitizeImportedColor(rawDesign.headingColor, baseDesign.accentColor) : baseDesign.headingColor,
        linkColor: rawDesign.linkColor ? sanitizeImportedColor(rawDesign.linkColor, baseDesign.accentColor) : baseDesign.linkColor,
        backgroundColor: sanitizeImportedColor(rawDesign.backgroundColor, baseDesign.backgroundColor),
        sidebarBgColor: sanitizeImportedColor(rawDesign.sidebarBgColor, baseDesign.sidebarBgColor),
        sidebarTextColor: sanitizeImportedColor(rawDesign.sidebarTextColor, baseDesign.sidebarTextColor),
        headerBgColor: sanitizeImportedColor(rawDesign.headerBgColor, baseDesign.headerBgColor),
        headerTextColor: sanitizeImportedColor(rawDesign.headerTextColor, baseDesign.headerTextColor),
        borderColor: rawDesign.borderColor ? sanitizeImportedColor(rawDesign.borderColor, baseDesign.accentColor) : baseDesign.borderColor,
        dividerColor: rawDesign.dividerColor ? sanitizeImportedColor(rawDesign.dividerColor, baseDesign.accentColor) : baseDesign.dividerColor,
        lineHeight: clampNum(rawDesign.lineHeight, 1.0, 2.4, baseDesign.lineHeight),
        letterSpacing: clampNum(rawDesign.letterSpacing, -0.05, 0.2, baseDesign.letterSpacing),
        sectionSpacing: clampNum(rawDesign.sectionSpacing, 2, 48, baseDesign.sectionSpacing),
        paragraphSpacing: clampNum(rawDesign.paragraphSpacing, 0, 32, baseDesign.paragraphSpacing),
        columns: rawDesign.columns === 2 ? (2 as const) : (1 as const),
        sidebarWidth: clampNum(rawDesign.sidebarWidth, 20, 48, baseDesign.sidebarWidth),
      };

      const safePage: PageSettings = {
        ...DEFAULT_PAGE_SETTINGS,
        ...safePageObj,
        size: safeSize,
        orientation: safePageObj.orientation === 'landscape' ? 'landscape' : 'portrait',
        customWidthMm: clampNum(safePageObj.customWidthMm, 100, 500, DEFAULT_PAGE_SETTINGS.customWidthMm),
        customHeightMm: clampNum(safePageObj.customHeightMm, 100, 600, DEFAULT_PAGE_SETTINGS.customHeightMm),
        marginTopMm: clampNum(safePageObj.marginTopMm, 0, 60, DEFAULT_PAGE_SETTINGS.marginTopMm),
        marginRightMm: clampNum(safePageObj.marginRightMm, 0, 60, DEFAULT_PAGE_SETTINGS.marginRightMm),
        marginBottomMm: clampNum(safePageObj.marginBottomMm, 0, 60, DEFAULT_PAGE_SETTINGS.marginBottomMm),
        marginLeftMm: clampNum(safePageObj.marginLeftMm, 0, 60, DEFAULT_PAGE_SETTINGS.marginLeftMm),
        headerSpacingMm: clampNum(safePageObj.headerSpacingMm, 0, 40, DEFAULT_PAGE_SETTINGS.headerSpacingMm),
        footerSpacingMm: clampNum(safePageObj.footerSpacingMm, 0, 40, DEFAULT_PAGE_SETTINGS.footerSpacingMm),
      };

      validDocs.push({
        id: typeof obj.id === 'string' && obj.id ? obj.id : makeId('doc'),
        title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : 'Imported Document',
        type: obj.type,
        templateId: resolvedTemplate.id,
        createdAt: typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) ? obj.createdAt : Date.now(),
        updatedAt: Date.now(),
        personal: safePersonal,
        sections: safeSections,
        coverLetter: safeCl,
        signature: sanitizeImportedMediaAsset(obj.signature),
        extraMedia: Array.isArray(obj.extraMedia)
          ? obj.extraMedia
              .filter((m) => m && typeof m === 'object' && sanitizeImportedMediaAsset(m.asset))
              .map((m) => ({
                ...m,
                id: typeof m.id === 'string' && m.id ? m.id : makeId('med'),
                label: typeof m.label === 'string' ? m.label : 'Media',
                asset: sanitizeImportedMediaAsset(m.asset)!,
              }))
          : [],
        design: safeDesign,
        page: safePage,
      });
    }

    if (validDocs.length === 0) {
      return { ok: false, error: 'The JSON file did not contain any valid resume, CV, or cover letter records.' };
    }

    return { ok: true, documents: validDocs };
  } catch {
    return { ok: false, error: 'Could not parse JSON. Please upload a valid backup file.' };
  }
}

export function routeToHash(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'templates': {
      const params = new URLSearchParams();
      if (route.filterType && route.filterType !== 'all') params.set('type', route.filterType);
      if (route.filterCategory && route.filterCategory !== 'all') params.set('cat', route.filterCategory);
      const q = params.toString();
      return q ? `#/templates?${q}` : '#/templates';
    }
    case 'resume-builder':
      return '#/resume';
    case 'cv-builder':
      return '#/cv';
    case 'cover-letter-builder':
      return '#/cover-letter';
    case 'editor':
      return `#/editor/${route.documentId}`;
    case 'documents':
      return '#/documents';
    case 'settings':
      return '#/settings';
    case 'help':
      return '#/help';
    case 'about':
      return '#/about';
    case 'not-found':
      return `#${route.path || '/not-found'}`;
  }
}

export function parseRouteFromHash(hash: string): AppRoute {
  const cleaned = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = cleaned.split('?');
  const path = pathPart.replace(/\/+$/, '') || '/';

  if (path === '/' || path === '/home') return { page: 'home' };
  if (path === '/templates') {
    const params = new URLSearchParams(queryPart || '');
    const t = params.get('type');
    const c = params.get('cat');
    return {
      page: 'templates',
      filterType: t === 'resume' || t === 'cv' || t === 'cover-letter' ? t : 'all',
      filterCategory: c ? (c as AppRoute & { page: 'templates' } extends { filterCategory?: infer C } ? C : never) : 'all',
    };
  }
  if (path === '/resume') return { page: 'resume-builder' };
  if (path === '/cv') return { page: 'cv-builder' };
  if (path === '/cover-letter') return { page: 'cover-letter-builder' };
  if (path.startsWith('/editor/')) {
    const rawId = path.slice('/editor/'.length);
    try {
      const id = decodeURIComponent(rawId).trim();
      if (id) return { page: 'editor', documentId: id };
    } catch {
      if (rawId) return { page: 'editor', documentId: rawId };
    }
  }
  if (path === '/documents') return { page: 'documents' };
  if (path === '/settings') return { page: 'settings' };
  if (path === '/help') return { page: 'help' };
  if (path === '/about') return { page: 'about' };
  return { page: 'not-found', path };
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function sanitizeFilename(title: string): string {
  return (title || 'document').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 64) || 'folioverse-document';
}
