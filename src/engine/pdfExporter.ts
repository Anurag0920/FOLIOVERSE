import {
  PDFArray,
  PDFDocument,
  PDFFont,
  PDFImage,
  PDFName,
  PDFPage,
  PDFString,
  StandardFonts,
  rgb,
  RGB,
} from 'pdf-lib';
import { DocumentSection, ExtraMediaItem, FolioDocument, SectionEntry } from '../types/document';
import {
  downloadBlob,
  getPageDimensionsMm,
  mmToPt,
  sanitizeFilename,
} from '../utils/documentUtils';
import {
  applyExportOptionsToDocument,
  isMonoFontFamily,
  isSerifFontFamily,
  parsePageRange,
  PdfExportOptions,
  toWinAnsiSafeWithStats,
  validateDocumentForExport,
} from './exportValidation';
import {
  normalizeSafeHref,
  parseRichHtmlBlocks,
  StyledSegment,
  TextRun,
  wrapRichRuns,
} from './richTextPdf';

export function hexToRgb(hex: string): RGB {
  const cleaned = (hex || '#18181B').replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned.length === 6
      ? cleaned
      : '18181B';
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return rgb(0.09, 0.09, 0.11);
  return rgb(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
}

export function isDarkHex(hex?: string): boolean {
  if (!hex) return false;
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned.padEnd(6, 'F').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return false;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.52;
}

/**
 * Strips characters unsupported by WinAnsi standard PDF fonts to prevent encoding exceptions
 * while keeping common punctuation & Latin-1 international characters legible.
 */
export function toWinAnsiSafe(text: string): string {
  return toWinAnsiSafeWithStats(text).safe;
}

export function wrapTextLines(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const safe = toWinAnsiSafe(text).replace(/\s+/g, ' ').trim();
  if (!safe) return [];
  const words = safe.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, fontSize) > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function addLinkAnnotation(
  pdfDoc: PDFDocument,
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
  rawHref?: string
) {
  const href = normalizeSafeHref(rawHref);
  if (!href || width <= 0 || height <= 0) return;
  try {
    const annot = pdfDoc.context.obj({
      Type: 'Annot',
      Subtype: 'Link',
      Rect: [x, y - 1.5, x + width, y + height],
      Border: [0, 0, 0],
      A: {
        Type: 'Action',
        S: 'URI',
        URI: PDFString.of(href),
      },
    });
    const ref = pdfDoc.context.register(annot);
    const existing = page.node.lookup(PDFName.of('Annots'));
    if (existing instanceof PDFArray) {
      existing.push(ref);
    } else {
      page.node.set(PDFName.of('Annots'), pdfDoc.context.obj([ref]));
    }
  } catch {
    // Gracefully skip malformed URI annotations
  }
}

async function embedDataUrlImage(pdfDoc: PDFDocument, dataUrl?: string | null): Promise<PDFImage | null> {
  if (!dataUrl || !/^data:image\/(png|jpeg|jpg);base64,/i.test(dataUrl.trim())) return null;
  try {
    const base64 = dataUrl.split(',')[1];
    if (!base64) return null;
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    if (/^data:image\/png/i.test(dataUrl)) {
      return await pdfDoc.embedPng(bytes);
    }
    return await pdfDoc.embedJpg(bytes);
  } catch {
    return null;
  }
}

interface PdfContext {
  pdfDoc: PDFDocument;
  pageW: number;
  pageH: number;
  marginT: number;
  marginR: number;
  marginB: number;
  marginL: number;
  rawMarginT: number;
  rawMarginB: number;
  bodyFont: PDFFont;
  bodyBold: PDFFont;
  bodyItalic: PDFFont;
  bodyBoldItalic: PDFFont;
  headFont: PDFFont;
  headBold: PDFFont;
  headItalic: PDFFont;
  headBoldItalic: PDFFont;
  pages: PDFPage[];
  accent: RGB;
  linkColor: RGB;
  headingColor: RGB;
  borderColor: RGB;
  dividerColor: RGB;
  borderThickness: number;
  text: RGB;
  muted: RGB;
  pageBg: RGB;
  baseSize: number;
  lineH: number;
  includeBg: boolean;
}

function pickBodyFont(ctx: PdfContext, bold: boolean, italic: boolean): PDFFont {
  if (bold && italic) return ctx.bodyBoldItalic;
  if (bold) return ctx.bodyBold;
  if (italic) return ctx.bodyItalic;
  return ctx.bodyFont;
}

function pickHeadFont(ctx: PdfContext, bold: boolean, italic: boolean): PDFFont {
  if (bold && italic) return ctx.headBoldItalic;
  if (bold) return ctx.headBold;
  if (italic) return ctx.headItalic;
  return ctx.headFont;
}

function addNewPage(ctx: PdfContext, withBorder = false, borderStyle = 'none'): PDFPage {
  const page = ctx.pdfDoc.addPage([ctx.pageW, ctx.pageH]);
  ctx.pages.push(page);
  if (ctx.includeBg) {
    page.drawRectangle({ x: 0, y: 0, width: ctx.pageW, height: ctx.pageH, color: ctx.pageBg });
  }
  if (withBorder) {
    if (borderStyle === 'top-bar') {
      const h = Math.max(4, ctx.borderThickness * 4);
      page.drawRectangle({ x: 0, y: ctx.pageH - h, width: ctx.pageW, height: h, color: ctx.borderColor });
    } else if (borderStyle === 'subtle' || borderStyle === 'frame') {
      page.drawRectangle({
        x: 16,
        y: 16,
        width: ctx.pageW - 32,
        height: ctx.pageH - 32,
        borderColor: borderStyle === 'frame' ? ctx.borderColor : rgb(0.82, 0.82, 0.84),
        borderWidth: borderStyle === 'frame' ? ctx.borderThickness : Math.max(0.6, ctx.borderThickness * 0.6),
      });
    } else if (borderStyle === 'double') {
      page.drawRectangle({
        x: 14,
        y: 14,
        width: ctx.pageW - 28,
        height: ctx.pageH - 28,
        borderColor: ctx.borderColor,
        borderWidth: ctx.borderThickness,
      });
      page.drawRectangle({
        x: 18,
        y: 18,
        width: ctx.pageW - 36,
        height: ctx.pageH - 36,
        borderColor: ctx.borderColor,
        borderWidth: Math.max(0.4, ctx.borderThickness * 0.4),
      });
    }
  }
  return page;
}

function drawSectionDivider(
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  style: string,
  accent: RGB,
  muted: RGB,
  thickness = 1
) {
  if (style === 'none' || style === 'tinted-band') return;
  if (style === 'thick') {
    page.drawLine({ start: { x, y }, end: { x: x + width, y }, thickness: Math.max(1.5, thickness * 1.3), color: accent });
  } else if (style === 'double') {
    page.drawLine({ start: { x, y }, end: { x: x + width, y }, thickness: Math.max(0.8, thickness * 0.8), color: accent });
    page.drawLine({
      start: { x, y: y - 2.4 },
      end: { x: x + width, y: y - 2.4 },
      thickness: Math.max(0.4, thickness * 0.4),
      color: accent,
    });
  } else if (style === 'underline-short') {
    page.drawLine({ start: { x, y }, end: { x: x + Math.min(36, width), y }, thickness: Math.max(1.6, thickness * 1.3), color: accent });
  } else if (style === 'accent-bar') {
    page.drawRectangle({ x, y: y - 1, width: 22, height: 2.5, color: accent });
    page.drawLine({ start: { x: x + 26, y }, end: { x: x + width, y }, thickness: 0.5, color: muted });
  } else if (style === 'dotted') {
    page.drawLine({ start: { x, y }, end: { x: x + width, y }, thickness: 0.6, color: muted, dashArray: [2, 2] });
  } else {
    page.drawLine({ start: { x, y }, end: { x: x + width, y }, thickness: Math.max(0.6, thickness * 0.65), color: accent });
  }
}

function drawStyledLine(
  ctx: PdfContext,
  page: PDFPage,
  line: StyledSegment[],
  x: number,
  y: number,
  baseFontSize: number,
  maxWidth: number,
  textColor: RGB,
  align: 'left' | 'center' | 'right' | 'justify' = 'left',
  isLastLine = true
) {
  const totalW = line.reduce((sum, seg) => sum + seg.width, 0);
  let drawX = x;
  let extraSpacePerGap = 0;

  if (align === 'center') {
    drawX = x + Math.max(0, (maxWidth - totalW) / 2);
  } else if (align === 'right') {
    drawX = x + Math.max(0, maxWidth - totalW);
  } else if (align === 'justify' && !isLastLine && totalW < maxWidth) {
    const spaces = line.filter((s) => s.text === ' ').length;
    if (spaces > 0) {
      extraSpacePerGap = Math.min(10, (maxWidth - totalW) / spaces);
    }
  }

  for (const seg of line) {
    const size = seg.fontSizePt ?? baseFontSize;
    if (seg.text === ' ') {
      drawX += seg.width + extraSpacePerGap;
      continue;
    }
    const font = pickBodyFont(ctx, seg.bold, seg.italic);
    const color = seg.href ? ctx.linkColor : textColor;
    page.drawText(seg.text, { x: drawX, y, size, font, color });
    if (seg.underline || seg.href) {
      page.drawLine({
        start: { x: drawX, y: y - 1.2 },
        end: { x: drawX + seg.width, y: y - 1.2 },
        thickness: 0.45,
        color,
      });
    }
    if (seg.href) {
      addLinkAnnotation(ctx.pdfDoc, page, drawX, y, seg.width, size, seg.href);
    }
    drawX += seg.width;
  }
}

interface ContactLinkItem {
  label: string;
  href?: string;
}

function getContactItems(doc: FolioDocument): ContactLinkItem[] {
  const items: ContactLinkItem[] = [];
  if (doc.personal.email) items.push({ label: doc.personal.email, href: `mailto:${doc.personal.email}` });
  if (doc.personal.phone) items.push({ label: doc.personal.phone, href: `tel:${doc.personal.phone.replace(/[^\d+]/g, '')}` });
  if (doc.personal.address) items.push({ label: doc.personal.address });
  if (doc.personal.website) items.push({ label: doc.personal.website, href: normalizeSafeHref(doc.personal.website) });
  if (doc.personal.linkedin) items.push({ label: doc.personal.linkedin, href: normalizeSafeHref(doc.personal.linkedin) });
  if (doc.personal.github) items.push({ label: doc.personal.github, href: normalizeSafeHref(doc.personal.github) });
  if (doc.personal.portfolio) items.push({ label: doc.personal.portfolio, href: normalizeSafeHref(doc.personal.portfolio) });
  return items;
}

function drawContactBlockInline(
  ctx: PdfContext,
  page: PDFPage,
  items: ContactLinkItem[],
  x: number,
  startY: number,
  maxWidth: number,
  fontSize: number,
  color: RGB,
  align: 'left' | 'center' | 'right' = 'left'
): number {
  if (items.length === 0) return startY;
  const sep = '  ·  ';
  const sepW = ctx.bodyFont.widthOfTextAtSize(sep, fontSize);
  type Placed = { item: ContactLinkItem; text: string; w: number; isSep?: boolean };
  const lines: Placed[][] = [];
  let row: Placed[] = [];
  let rowW = 0;

  items.forEach((item) => {
    const safe = toWinAnsiSafe(item.label).trim();
    if (!safe) return;
    const w = ctx.bodyFont.widthOfTextAtSize(safe, fontSize);
    const needed = row.length > 0 ? sepW + w : w;
    if (row.length > 0 && rowW + needed > maxWidth) {
      lines.push(row);
      row = [{ item, text: safe, w }];
      rowW = w;
    } else {
      if (row.length > 0) {
        row.push({ item: { label: sep }, text: sep, w: sepW, isSep: true });
        rowW += sepW;
      }
      row.push({ item, text: safe, w });
      rowW += w;
    }
  });
  if (row.length > 0) lines.push(row);

  let y = startY;
  for (const r of lines) {
    const rw = r.reduce((s, p) => s + p.w, 0);
    let rx = align === 'center' ? x + Math.max(0, (maxWidth - rw) / 2) : align === 'right' ? x + Math.max(0, maxWidth - rw) : x;
    for (const p of r) {
      page.drawText(p.text, { x: rx, y, size: fontSize, font: ctx.bodyFont, color });
      if (!p.isSep && p.item.href) {
        addLinkAnnotation(ctx.pdfDoc, page, rx, y, p.w, fontSize, p.item.href);
      }
      rx += p.w;
    }
    y -= fontSize * 1.45;
  }
  return y;
}

function drawContactBlockStacked(
  ctx: PdfContext,
  page: PDFPage,
  items: ContactLinkItem[],
  x: number,
  startY: number,
  maxWidth: number,
  fontSize: number,
  color: RGB,
  align: 'left' | 'right' = 'left'
): number {
  let y = startY;
  for (const item of items) {
    const lines = wrapTextLines(item.label, ctx.bodyFont, fontSize, maxWidth);
    for (const ln of lines) {
      const w = ctx.bodyFont.widthOfTextAtSize(ln, fontSize);
      const rx = align === 'right' ? x + Math.max(0, maxWidth - w) : x;
      page.drawText(ln, { x: rx, y, size: fontSize, font: ctx.bodyFont, color });
      if (item.href) {
        addLinkAnnotation(ctx.pdfDoc, page, rx, y, w, fontSize, item.href);
      }
      y -= fontSize * 1.45;
    }
  }
  return y;
}

function applyHeadersFootersAndPageNumbers(ctx: PdfContext, doc: FolioDocument) {
  const showFooter = doc.page.showFooter !== false;
  const showHeader = Boolean(doc.page.showHeader);
  const total = ctx.pages.length;
  const headerY = ctx.pageH - Math.max(12, mmToPt(doc.page.headerSpacingMm) * 0.65);
  const footerY = Math.max(11, mmToPt(doc.page.footerSpacingMm) * 0.72);
  const leftFooter = [
    doc.page.footerText || '',
    doc.page.showContactInFooter
      ? [doc.personal.email, doc.personal.phone].filter(Boolean).join(' · ')
      : '',
  ]
    .filter(Boolean)
    .join('  --  ');

  ctx.pages.forEach((p, idx) => {
    if (showHeader) {
      const hLeft = doc.page.showTitleInHeader !== false ? toWinAnsiSafe(doc.title || '') : '';
      const hRight = toWinAnsiSafe(doc.page.headerText || '');
      if (hLeft) {
        p.drawText(hLeft, { x: ctx.marginL, y: headerY, size: 7.5, font: ctx.bodyFont, color: ctx.muted });
      }
      if (hRight) {
        const hw = ctx.bodyFont.widthOfTextAtSize(hRight, 7.5);
        p.drawText(hRight, {
          x: ctx.pageW - ctx.marginR - hw,
          y: headerY,
          size: 7.5,
          font: ctx.bodyFont,
          color: ctx.muted,
        });
      }
      if (hLeft || hRight) {
        p.drawLine({
          start: { x: ctx.marginL, y: headerY - 4 },
          end: { x: ctx.pageW - ctx.marginR, y: headerY - 4 },
          thickness: 0.4,
          color: rgb(0.84, 0.84, 0.86),
        });
      }
    }

    if (!showFooter && !doc.page.showPageNumbers) return;
    const label = doc.page.showPageNumbers
      ? doc.page.pageNumberFormat === 'numeric'
        ? `${idx + 1}`
        : doc.page.pageNumberFormat === 'dash'
        ? `-- ${idx + 1} --`
        : `Page ${idx + 1} of ${total}`
      : '';
    if (showFooter && leftFooter) {
      p.drawText(toWinAnsiSafe(leftFooter), {
        x: ctx.marginL,
        y: footerY,
        size: 7.8,
        font: ctx.bodyFont,
        color: ctx.muted,
      });
    }
    if (label) {
      const w = ctx.bodyFont.widthOfTextAtSize(label, 7.8);
      p.drawText(label, {
        x: ctx.pageW - ctx.marginR - w,
        y: footerY,
        size: 7.8,
        font: ctx.bodyFont,
        color: ctx.muted,
      });
    }
  });
}

async function drawExtraMediaItems(
  pdfDoc: PDFDocument,
  page: PDFPage,
  pageW: number,
  pageH: number,
  items: ExtraMediaItem[]
) {
  for (const item of items) {
    const img = await embedDataUrlImage(pdfDoc, item.asset?.dataUrl);
    if (!img) continue;
    const drawW = Math.max(16, Math.min(180, (item.asset.width || 56) * 0.72));
    const drawH = (img.height / img.width) * drawW;
    const ox = (item.asset.offsetX || 0) * 0.75;
    const oy = (item.asset.offsetY || 0) * 0.75;
    let x = pageW - 14 - drawW + ox;
    let y = pageH - 14 - drawH - oy;
    if (item.placement === 'header-left') {
      x = 14 + ox;
      y = pageH - 14 - drawH - oy;
    } else if (item.placement === 'footer-left') {
      x = 14 + ox;
      y = 14 - oy;
    } else if (item.placement === 'footer-right') {
      x = pageW - 14 - drawW + ox;
      y = 14 - oy;
    }
    page.drawImage(img, {
      x: Math.max(4, Math.min(pageW - drawW - 4, x)),
      y: Math.max(4, Math.min(pageH - drawH - 4, y)),
      width: drawW,
      height: drawH,
    });
  }
}

export interface GeneratePdfParams {
  options?: PdfExportOptions;
  onProgress?: (percent: number, step: string) => void;
}

export async function generateVectorPdf(
  rawDoc: FolioDocument,
  params: GeneratePdfParams = {}
): Promise<Uint8Array> {
  const { options, onProgress } = params;
  onProgress?.(5, 'Validating document settings…');

  const doc = options ? applyExportOptionsToDocument(rawDoc, options) : rawDoc;
  if (options) {
    const report = validateDocumentForExport(rawDoc, options);
    if (!report.valid) {
      throw new Error(report.errors.map((e) => e.message).join(' '));
    }
  }

  onProgress?.(20, 'Preparing fonts & page geometry…');
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(doc.title || doc.personal.fullName || 'FOLIOVERSE Document');
  pdfDoc.setAuthor(doc.personal.fullName || 'FOLIOVERSE User');
  pdfDoc.setSubject(
    doc.type === 'cover-letter' ? 'Cover Letter' : doc.type === 'cv' ? 'Curriculum Vitae' : 'Resume'
  );
  pdfDoc.setCreator('FOLIOVERSE');
  pdfDoc.setProducer('FOLIOVERSE');

  const dims = getPageDimensionsMm(doc.page);
  const pageW = mmToPt(dims.widthMm);
  const pageH = mmToPt(dims.heightMm);
  const padScale = doc.design.pagePaddingScale ?? 1;
  const rawMarginT = mmToPt(Math.max(8, doc.page.marginTopMm)) * padScale;
  const rawMarginB = mmToPt(Math.max(10, doc.page.marginBottomMm)) * padScale;
  const headerClearance = doc.page.showHeader ? Math.max(14, mmToPt(doc.page.headerSpacingMm) * 0.55) + 12 : 0;
  const footerClearance =
    (doc.page.showFooter !== false && (doc.page.footerText || doc.page.showContactInFooter)) ||
    doc.page.showPageNumbers
      ? Math.max(14, mmToPt(doc.page.footerSpacingMm) * 0.65) + 12
      : 0;
  const marginT = Math.max(rawMarginT, headerClearance);
  const marginB = Math.max(rawMarginB, footerClearance);
  const marginR = mmToPt(Math.max(8, doc.page.marginRightMm)) * padScale;
  const marginL = mmToPt(Math.max(8, doc.page.marginLeftMm)) * padScale;

  const bodyIsSerif = isSerifFontFamily(doc.design.fontFamily);
  const bodyIsMono = isMonoFontFamily(doc.design.fontFamily);
  const headIsSerif = isSerifFontFamily(doc.design.headingFontFamily);
  const headIsMono = isMonoFontFamily(doc.design.headingFontFamily);

  const [
    bodyFont,
    bodyBold,
    bodyItalic,
    bodyBoldItalic,
    headFont,
    headBold,
    headItalic,
    headBoldItalic,
  ] = await Promise.all([
    pdfDoc.embedFont(
      bodyIsMono ? StandardFonts.Courier : bodyIsSerif ? StandardFonts.TimesRoman : StandardFonts.Helvetica
    ),
    pdfDoc.embedFont(
      bodyIsMono ? StandardFonts.CourierBold : bodyIsSerif ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold
    ),
    pdfDoc.embedFont(
      bodyIsMono ? StandardFonts.CourierOblique : bodyIsSerif ? StandardFonts.TimesRomanItalic : StandardFonts.HelveticaOblique
    ),
    pdfDoc.embedFont(
      bodyIsMono
        ? StandardFonts.CourierBoldOblique
        : bodyIsSerif
        ? StandardFonts.TimesRomanBoldItalic
        : StandardFonts.HelveticaBoldOblique
    ),
    pdfDoc.embedFont(
      headIsMono ? StandardFonts.Courier : headIsSerif ? StandardFonts.TimesRoman : StandardFonts.Helvetica
    ),
    pdfDoc.embedFont(
      headIsMono ? StandardFonts.CourierBold : headIsSerif ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold
    ),
    pdfDoc.embedFont(
      headIsMono ? StandardFonts.CourierOblique : headIsSerif ? StandardFonts.TimesRomanItalic : StandardFonts.HelveticaOblique
    ),
    pdfDoc.embedFont(
      headIsMono
        ? StandardFonts.CourierBoldOblique
        : headIsSerif
        ? StandardFonts.TimesRomanBoldItalic
        : StandardFonts.HelveticaBoldOblique
    ),
  ]);

  const includeBg = options ? options.includeBackgroundGraphics : true;

  const ctx: PdfContext = {
    pdfDoc,
    pageW,
    pageH,
    marginT,
    marginR,
    marginB,
    marginL,
    rawMarginT,
    rawMarginB,
    bodyFont,
    bodyBold,
    bodyItalic,
    bodyBoldItalic,
    headFont,
    headBold,
    headItalic,
    headBoldItalic,
    pages: [],
    accent: hexToRgb(doc.design.accentColor),
    linkColor: hexToRgb(doc.design.linkColor || doc.design.accentColor),
    headingColor: hexToRgb(doc.design.headingColor || doc.design.accentColor),
    borderColor: hexToRgb(doc.design.borderColor || doc.design.accentColor),
    dividerColor: hexToRgb(doc.design.dividerColor || doc.design.accentColor),
    borderThickness: Math.max(0.5, Math.min(4, doc.design.borderThickness ?? 1)),
    text: hexToRgb(doc.design.textColor),
    muted: hexToRgb(doc.design.mutedColor),
    pageBg: includeBg ? hexToRgb(doc.design.backgroundColor || '#FFFFFF') : rgb(1, 1, 1),
    baseSize: Math.max(7.5, Math.min(13, doc.design.fontSize)),
    lineH: Math.max(1.2, Math.min(1.9, doc.design.lineHeight)),
    includeBg,
  };

  onProgress?.(40, 'Embedding images & signatures…');
  const photoImg = await embedDataUrlImage(pdfDoc, doc.personal.photo?.dataUrl);
  const sigImg = await embedDataUrlImage(pdfDoc, doc.signature?.dataUrl);

  const contentW = Math.max(100, pageW - marginL - marginR);
  let page = addNewPage(ctx, true, doc.design.borderStyle);
  let cursorY = pageH - marginT;

  const ensureSpace = (needed: number) => {
    if (cursorY - needed < marginB) {
      page = addNewPage(ctx, true, doc.design.borderStyle);
      cursorY = pageH - marginT;
    }
  };

  const drawRichBlocks = (
    html: string,
    x: number,
    width: number,
    fontSize: number,
    textColor: RGB,
    getY: () => number,
    setY: (y: number) => void,
    checkSpace: (n: number) => void,
    getP: () => PDFPage,
    defaultAlign: 'left' | 'center' | 'right' | 'justify' = doc.design.textAlign || 'left',
    paragraphGap = Math.max(3.5, doc.design.paragraphSpacing * 0.65)
  ) => {
    const blocks = parseRichHtmlBlocks(html);
    for (const block of blocks) {
      const isHeading = block.kind === 'heading';
      const prefix = block.kind === 'bullet' ? '•  ' : block.kind === 'numbered' ? `${block.index}. ` : '';
      const indent = block.kind === 'paragraph' || isHeading ? 0 : 12;
      const runBaseSize = isHeading ? fontSize + 0.6 : fontSize;
      const styledRuns: TextRun[] = isHeading
        ? block.runs.map((r) => ({ ...r, bold: true }))
        : block.runs;

      const lines = wrapRichRuns(
        styledRuns,
        (t, r) => pickBodyFont(ctx, r.bold, r.italic).widthOfTextAtSize(t, r.fontSizePt ?? runBaseSize),
        toWinAnsiSafe,
        Math.max(40, width - indent)
      );

      lines.forEach((ln, i) => {
        const lineMaxPt = ln.reduce((m, s) => Math.max(m, s.fontSizePt ?? runBaseSize), runBaseSize);
        const step = Math.max(lineMaxPt * 1.15, lineMaxPt * ctx.lineH - 0.8);
        checkSpace(step + 2);
        if (i === 0 && prefix) {
          getP().drawText(prefix, {
            x,
            y: getY(),
            size: runBaseSize,
            font: ctx.bodyBold,
            color: ctx.accent,
          });
        }
        drawStyledLine(
          ctx,
          getP(),
          ln,
          x + indent,
          getY(),
          runBaseSize,
          Math.max(40, width - indent),
          isHeading ? ctx.headingColor : textColor,
          block.align ?? defaultAlign,
          i === lines.length - 1
        );
        setY(getY() - step);
      });
      setY(getY() - (isHeading ? 3 : paragraphGap));
    }
  };

  onProgress?.(60, 'Laying out pages…');
  const contactItems = getContactItems(doc);

  // --- COVER LETTER PDF ---
  if (doc.type === 'cover-letter') {
    const cl = doc.coverLetter;
    const isSidebarCL = doc.design.columns === 2;
    const isBanner = doc.design.headerStyle === 'banner' && !isSidebarCL;
    const isCentered = doc.design.headerStyle === 'centered' && !isSidebarCL;
    const isSplit = doc.design.headerStyle === 'split' && !isSidebarCL;
    const isFramed = doc.design.headerStyle === 'framed' && !isSidebarCL;
    const isEditorialRule = doc.design.headerStyle === 'editorial-rule' && !isSidebarCL;
    const isInlineMeta = doc.design.headerStyle === 'inline-meta' && !isSidebarCL;
    const nameSize = doc.design.nameFontSize ?? 20 * doc.design.headingScale;
    const titleSize = ctx.baseSize + 1;

    let bodyX = marginL;
    let bodyW = contentW;
    let sideW = 0;

    if (isSidebarCL) {
      const sideRatio = Math.max(0.24, Math.min(0.4, doc.design.sidebarWidth / 100));
      sideW = contentW * sideRatio;
      const isRight = doc.design.sidebarSide === 'right';
      const sideX = isRight ? pageW - marginR - sideW : marginL;
      bodyX = isRight ? marginL : marginL + sideW + 22;
      bodyW = contentW - sideW - 22;
      const darkSide = ctx.includeBg && isDarkHex(doc.design.sidebarBgColor);
      if (ctx.includeBg && doc.design.sidebarBgColor && doc.design.sidebarBgColor.toLowerCase() !== '#ffffff') {
        page.drawRectangle({
          x: isRight ? sideX - 8 : 0,
          y: 0,
          width: isRight ? sideW + marginR + 8 : marginL + sideW + 8,
          height: pageH,
          color: hexToRgb(doc.design.sidebarBgColor),
        });
      }
      const sNameCol = darkSide ? rgb(1, 1, 1) : ctx.text;
      const sSubCol = darkSide ? rgb(0.9, 0.9, 0.92) : ctx.accent;
      const sMutedCol = darkSide ? rgb(0.85, 0.85, 0.88) : ctx.muted;
      let sy = pageH - marginT - 10;
      const nameLines = wrapTextLines(doc.personal.fullName || 'Your Name', ctx.headBold, Math.min(18, nameSize), sideW);
      for (const nl of nameLines) {
        page.drawText(nl, { x: sideX, y: sy, size: Math.min(18, nameSize), font: ctx.headBold, color: sNameCol });
        sy -= Math.min(18, nameSize) * 1.15;
      }
      if (cl.includeTitle && doc.personal.professionalTitle) {
        sy -= 2;
        const tLines = wrapTextLines(doc.personal.professionalTitle, ctx.bodyFont, ctx.baseSize - 0.5, sideW);
        for (const tl of tLines) {
          page.drawText(tl, { x: sideX, y: sy, size: ctx.baseSize - 0.5, font: ctx.bodyFont, color: sSubCol });
          sy -= (ctx.baseSize - 0.5) * 1.35;
        }
      }
      sy -= 10;
      page.drawLine({
        start: { x: sideX, y: sy },
        end: { x: sideX + sideW, y: sy },
        thickness: 0.6,
        color: darkSide ? rgb(0.65, 0.65, 0.7) : rgb(0.82, 0.82, 0.84),
      });
      sy -= 14;
      drawContactBlockStacked(ctx, page, contactItems, sideX, sy, sideW, 8.2, sMutedCol, 'left');
      cursorY = pageH - marginT - 6;
    } else if (isBanner) {
      const bannerH = 84;
      if (ctx.includeBg) {
        page.drawRectangle({
          x: 0,
          y: pageH - bannerH,
          width: pageW,
          height: bannerH,
          color: hexToRgb(doc.design.headerBgColor),
        });
      } else {
        page.drawLine({
          start: { x: marginL, y: pageH - bannerH },
          end: { x: pageW - marginR, y: pageH - bannerH },
          thickness: 1.2,
          color: ctx.accent,
        });
      }
      const hColor = ctx.includeBg ? hexToRgb(doc.design.headerTextColor) : ctx.text;
      const hMuted = ctx.includeBg && isDarkHex(doc.design.headerBgColor) ? rgb(0.9, 0.9, 0.92) : ctx.muted;
      page.drawText(toWinAnsiSafe(doc.personal.fullName || 'Your Name'), {
        x: marginL,
        y: pageH - Math.max(34, rawMarginT * 0.75 + nameSize * 0.4),
        size: nameSize,
        font: ctx.headBold,
        color: hColor,
      });
      if (cl.includeTitle && doc.personal.professionalTitle) {
        page.drawText(toWinAnsiSafe(doc.personal.professionalTitle), {
          x: marginL,
          y: pageH - 52,
          size: titleSize,
          font: ctx.bodyFont,
          color: hColor,
        });
      }
      if (cl.showContactInHeader) {
        drawContactBlockInline(ctx, page, contactItems, marginL, pageH - 68, contentW, 8, hMuted, 'left');
      }
      cursorY = pageH - bannerH - 24;
    } else if (isFramed) {
      const framePad = 14;
      const nameStr = toWinAnsiSafe(doc.personal.fullName || 'Your Name');
      const estLines = cl.showContactInHeader ? 2 : 0;
      const frameH =
        framePad * 2 +
        nameSize +
        (cl.includeTitle && doc.personal.professionalTitle ? titleSize + 6 : 0) +
        14 +
        estLines * 11;
      if (ctx.includeBg) {
        page.drawRectangle({
          x: marginL,
          y: cursorY - frameH,
          width: contentW,
          height: frameH,
          color: rgb(0.985, 0.985, 0.99),
          borderColor: ctx.accent,
          borderWidth: 1.25,
        });
      } else {
        page.drawRectangle({
          x: marginL,
          y: cursorY - frameH,
          width: contentW,
          height: frameH,
          borderColor: ctx.accent,
          borderWidth: 1.25,
        });
      }
      let hy = cursorY - framePad - nameSize + 4;
      page.drawText(nameStr, { x: marginL + framePad, y: hy, size: nameSize, font: ctx.headBold, color: ctx.text });
      hy -= 8;
      if (cl.includeTitle && doc.personal.professionalTitle) {
        hy -= titleSize - 2;
        page.drawText(toWinAnsiSafe(doc.personal.professionalTitle), {
          x: marginL + framePad,
          y: hy,
          size: titleSize,
          font: ctx.bodyFont,
          color: ctx.accent,
        });
        hy -= 8;
      }
      page.drawLine({
        start: { x: marginL + framePad, y: hy },
        end: { x: marginL + framePad + 36, y: hy },
        thickness: 1.5,
        color: ctx.accent,
      });
      hy -= 12;
      if (cl.showContactInHeader) {
        drawContactBlockInline(
          ctx,
          page,
          contactItems,
          marginL + framePad,
          hy,
          contentW - framePad * 2,
          8.1,
          ctx.muted,
          'left'
        );
      }
      cursorY -= frameH + 22;
    } else if (isEditorialRule) {
      const startY = cursorY;
      const textX = marginL + 12;
      page.drawText(toWinAnsiSafe(doc.personal.fullName || 'Your Name'), {
        x: textX,
        y: cursorY - nameSize + 4,
        size: nameSize,
        font: ctx.headBold,
        color: ctx.text,
      });
      cursorY -= nameSize + 4;
      if (cl.includeTitle && doc.personal.professionalTitle) {
        page.drawText(toWinAnsiSafe(doc.personal.professionalTitle), {
          x: textX,
          y: cursorY - 5,
          size: titleSize,
          font: ctx.bodyFont,
          color: ctx.accent,
        });
        cursorY -= titleSize + 6;
      }
      if (cl.showContactInHeader) {
        cursorY = drawContactBlockInline(ctx, page, contactItems, textX, cursorY - 2, contentW - 12, 8.2, ctx.muted, 'left');
      }
      page.drawRectangle({ x: marginL, y: cursorY + 4, width: 3, height: Math.max(20, startY - cursorY - 2), color: ctx.accent });
      cursorY -= 6;
      page.drawLine({ start: { x: marginL, y: cursorY }, end: { x: marginL + contentW, y: cursorY }, thickness: 0.75, color: ctx.dividerColor });
      cursorY -= 20;
    } else {
      const headerStartY = cursorY;
      const nameStr = toWinAnsiSafe(doc.personal.fullName || 'Your Name');
      const nameW = ctx.headBold.widthOfTextAtSize(nameStr, nameSize);
      const leftMaxW = isSplit ? contentW * 0.58 : contentW;
      const nameX = isCentered ? (pageW - nameW) / 2 : marginL;
      page.drawText(nameStr, { x: nameX, y: cursorY - nameSize + 4, size: nameSize, font: ctx.headBold, color: ctx.text });
      cursorY -= nameSize + 4;

      if (cl.includeTitle && doc.personal.professionalTitle) {
        const tLines = wrapTextLines(doc.personal.professionalTitle, ctx.bodyFont, titleSize, leftMaxW);
        for (const tStr of tLines) {
          const tW = ctx.bodyFont.widthOfTextAtSize(tStr, titleSize);
          page.drawText(tStr, {
            x: isCentered ? (pageW - tW) / 2 : marginL,
            y: cursorY - 4,
            size: titleSize,
            font: ctx.bodyFont,
            color: ctx.accent,
          });
          cursorY -= titleSize + 4;
        }
      }

      if (cl.showContactInHeader && isSplit) {
        const rightW = contentW * 0.39;
        const rightEndY = drawContactBlockStacked(
          ctx,
          page,
          contactItems,
          pageW - marginR - rightW,
          headerStartY - 8,
          rightW,
          8,
          ctx.muted,
          'right'
        );
        cursorY = Math.min(cursorY, rightEndY);
      } else if (cl.showContactInHeader) {
        cursorY = drawContactBlockInline(
          ctx,
          page,
          contactItems,
          marginL,
          cursorY - 2,
          contentW,
          8.3,
          ctx.muted,
          isCentered ? 'center' : 'left'
        );
      }

      cursorY -= 5;
      drawSectionDivider(page, marginL, cursorY, contentW, doc.design.dividerStyle, ctx.accent, ctx.muted, ctx.borderThickness);
      cursorY -= 22;
    }

    const recipientLines = [
      cl.recipientName,
      cl.recipientTitle,
      cl.companyName,
      ...(cl.companyAddress || '').split('\n'),
    ].filter(Boolean);

    let metaRuleEndY = cursorY;
    if (isInlineMeta) {
      const metaW = Math.round(contentW * 0.27);
      bodyX = marginL + Math.round(contentW * 0.31);
      bodyW = contentW - Math.round(contentW * 0.31);
      let metaY = cursorY;
      if (cl.date) {
        page.drawText(toWinAnsiSafe(cl.date), {
          x: marginL,
          y: metaY,
          size: ctx.baseSize - 0.5,
          font: ctx.bodyFont,
          color: ctx.muted,
        });
        metaY -= ctx.baseSize * 2;
      }
      for (const rl of recipientLines) {
        const rf = rl === cl.recipientName || rl === cl.companyName ? ctx.bodyBold : ctx.bodyFont;
        const wrapped = wrapTextLines(rl, rf, ctx.baseSize - 0.5, metaW);
        for (const wl of wrapped) {
          page.drawText(wl, { x: marginL, y: metaY, size: ctx.baseSize - 0.5, font: rf, color: ctx.text });
          metaY -= ctx.baseSize * 1.4;
        }
      }
      if (cl.subject) {
        metaY -= 6;
        const sLines = wrapTextLines(`Re: ${cl.subject}`, ctx.bodyBold, ctx.baseSize - 0.4, metaW);
        for (const sl of sLines) {
          page.drawText(sl, { x: marginL, y: metaY, size: ctx.baseSize - 0.4, font: ctx.bodyBold, color: ctx.accent });
          metaY -= ctx.baseSize * 1.45;
        }
      }
      metaRuleEndY = metaY;
    } else {
      if (cl.date) {
        ensureSpace(ctx.baseSize * 2);
        page.drawText(toWinAnsiSafe(cl.date), { x: bodyX, y: cursorY, size: ctx.baseSize, font: ctx.bodyFont, color: ctx.muted });
        cursorY -= ctx.baseSize * 2.1;
      }
      for (const rl of recipientLines) {
        ensureSpace(ctx.baseSize * 1.6);
        page.drawText(toWinAnsiSafe(rl), {
          x: bodyX,
          y: cursorY,
          size: ctx.baseSize,
          font: rl === cl.recipientName || rl === cl.companyName ? ctx.bodyBold : ctx.bodyFont,
          color: ctx.text,
        });
        cursorY -= ctx.baseSize * 1.45;
      }
      cursorY -= 10;
      if (cl.subject) {
        ensureSpace(ctx.baseSize * 2.2);
        const sLines = wrapTextLines(`Re: ${cl.subject}`, ctx.bodyBold, ctx.baseSize + 0.5, bodyW);
        for (const sl of sLines) {
          page.drawText(sl, { x: bodyX, y: cursorY, size: ctx.baseSize + 0.5, font: ctx.bodyBold, color: ctx.accent });
          cursorY -= (ctx.baseSize + 0.5) * 1.45;
        }
        cursorY -= 6;
      }
    }

    const bodyStartPage = page;
    const bodyStartY = cursorY;

    if (cl.greeting) {
      ensureSpace(ctx.baseSize * 2);
      page.drawText(toWinAnsiSafe(cl.greeting), { x: bodyX, y: cursorY, size: ctx.baseSize, font: ctx.bodyFont, color: ctx.text });
      cursorY -= ctx.baseSize * 2;
    }

    drawRichBlocks(
      cl.body,
      bodyX,
      bodyW,
      ctx.baseSize,
      ctx.text,
      () => cursorY,
      (y) => { cursorY = y; },
      ensureSpace,
      () => page,
      doc.design.textAlign || 'left',
      Math.max(4.5, doc.design.paragraphSpacing * 0.85)
    );

    cursorY -= 8;
    ensureSpace(80);
    page.drawText(toWinAnsiSafe(cl.closing || 'Sincerely,'), {
      x: bodyX,
      y: cursorY,
      size: ctx.baseSize,
      font: ctx.bodyFont,
      color: ctx.text,
    });
    cursorY -= 14;

    if (sigImg) {
      const drawW = Math.min(bodyW, (cl.signatureWidth || 130) * 0.85);
      const scale = drawW / sigImg.width;
      const drawH = Math.min(54, sigImg.height * scale);
      const finalW = (drawH / sigImg.height) * sigImg.width;
      const sigX =
        cl.signatureAlign === 'center'
          ? bodyX + (bodyW - finalW) / 2
          : cl.signatureAlign === 'right'
          ? bodyX + bodyW - finalW
          : bodyX;
      page.drawImage(sigImg, { x: sigX, y: cursorY - drawH, width: finalW, height: drawH });
      cursorY -= drawH + 8;
    } else {
      cursorY -= 22;
    }

    if (cl.signatureText || doc.personal.fullName) {
      page.drawText(toWinAnsiSafe(cl.signatureText || doc.personal.fullName), {
        x: bodyX,
        y: cursorY,
        size: ctx.baseSize + 0.5,
        font: ctx.bodyBold,
        color: ctx.text,
      });
    }

    if (isInlineMeta && bodyStartPage === ctx.pages[0]) {
      const ruleBottom = Math.max(marginB, Math.min(metaRuleEndY, page === bodyStartPage ? cursorY - 6 : marginB));
      bodyStartPage.drawLine({
        start: { x: bodyX - 12, y: bodyStartY + 6 },
        end: { x: bodyX - 12, y: ruleBottom },
        thickness: 0.6,
        color: ctx.dividerColor,
      });
    }
  } else {
    // --- RESUME & CV PDF ---
    const isBannerHeader = doc.design.headerStyle === 'banner';
    const isCenteredHeader = doc.design.headerStyle === 'centered';
    const isSplitHeader = doc.design.headerStyle === 'split';
    const nameSize = doc.design.nameFontSize ?? 20 * doc.design.headingScale;
    const titleSize = ctx.baseSize + 1.2;
    const sectionHeadSize = doc.design.headingFontSize ?? ctx.baseSize + 0.8;

    const photoW = photoImg ? Math.min(68, (doc.personal.photo?.width ?? 72) * 0.72) : 0;
    const photoH = photoImg ? (photoImg.height / photoImg.width) * photoW : 0;

    if (isBannerHeader) {
      const bannerH = Math.max(84, photoH + 30);
      if (ctx.includeBg) {
        page.drawRectangle({
          x: 0,
          y: pageH - bannerH,
          width: pageW,
          height: bannerH,
          color: hexToRgb(doc.design.headerBgColor),
        });
      } else {
        page.drawLine({
          start: { x: marginL, y: pageH - bannerH },
          end: { x: pageW - marginR, y: pageH - bannerH },
          thickness: 1.2,
          color: ctx.accent,
        });
      }
      const hColor = ctx.includeBg ? hexToRgb(doc.design.headerTextColor) : ctx.text;
      const hMuted = ctx.includeBg && isDarkHex(doc.design.headerBgColor) ? rgb(0.9, 0.9, 0.92) : ctx.muted;
      const textOffset = photoImg && doc.design.photoPlacement !== 'none' ? photoW + 16 : 0;
      if (photoImg && doc.design.photoPlacement !== 'none') {
        page.drawImage(photoImg, {
          x: marginL,
          y: pageH - bannerH + (bannerH - photoH) / 2,
          width: photoW,
          height: photoH,
        });
      }
      page.drawText(toWinAnsiSafe(doc.personal.fullName || 'Your Name'), {
        x: marginL + textOffset,
        y: pageH - 35,
        size: nameSize,
        font: ctx.headBold,
        color: hColor,
      });
      if (doc.personal.professionalTitle) {
        page.drawText(toWinAnsiSafe(doc.personal.professionalTitle), {
          x: marginL + textOffset,
          y: pageH - 52,
          size: titleSize,
          font: ctx.bodyFont,
          color: hColor,
        });
      }
      drawContactBlockInline(
        ctx,
        page,
        contactItems,
        marginL + textOffset,
        pageH - 67,
        contentW - textOffset,
        8,
        hMuted,
        'left'
      );
      cursorY = pageH - bannerH - 18;
    } else {
      const rightReserve = photoImg && doc.design.photoPlacement === 'top-right' ? photoW + 16 : 0;
      const leftOffset = photoImg && doc.design.photoPlacement === 'top-left' ? photoW + 16 : 0;
      const headerStartY = cursorY;

      if (photoImg && doc.design.photoPlacement !== 'none' && !isCenteredHeader) {
        const px = doc.design.photoPlacement === 'top-left' ? marginL : pageW - marginR - photoW;
        page.drawImage(photoImg, { x: px, y: headerStartY - photoH, width: photoW, height: photoH });
      }

      const headerW = isSplitHeader ? (contentW - rightReserve - leftOffset) * 0.6 : contentW - rightReserve - leftOffset;
      const nameStr = toWinAnsiSafe(doc.personal.fullName || 'Your Name');
      const nameW = ctx.headBold.widthOfTextAtSize(nameStr, nameSize);
      page.drawText(nameStr, {
        x: isCenteredHeader ? (pageW - nameW) / 2 : marginL + leftOffset,
        y: cursorY - nameSize + 4,
        size: nameSize,
        font: ctx.headBold,
        color: ctx.text,
      });
      cursorY -= nameSize + 4;

      if (doc.personal.professionalTitle) {
        const tLines = wrapTextLines(doc.personal.professionalTitle, ctx.bodyFont, titleSize, headerW);
        for (const tStr of tLines) {
          const tW = ctx.bodyFont.widthOfTextAtSize(tStr, titleSize);
          page.drawText(tStr, {
            x: isCenteredHeader ? (pageW - tW) / 2 : marginL + leftOffset,
            y: cursorY - 4,
            size: titleSize,
            font: ctx.bodyFont,
            color: ctx.accent,
          });
          cursorY -= titleSize + 4;
        }
      }

      if (isSplitHeader) {
        const rightW = (contentW - rightReserve - leftOffset) * 0.37;
        const rightEndY = drawContactBlockStacked(
          ctx,
          page,
          contactItems,
          pageW - marginR - rightReserve - rightW,
          headerStartY - 6,
          rightW,
          8,
          ctx.muted,
          'right'
        );
        cursorY = Math.min(cursorY, rightEndY);
      } else {
        cursorY = drawContactBlockInline(
          ctx,
          page,
          contactItems,
          marginL + leftOffset,
          cursorY - 2,
          headerW,
          8.2,
          ctx.muted,
          isCenteredHeader ? 'center' : 'left'
        );
      }

      if (photoImg && doc.design.photoPlacement !== 'none' && !isCenteredHeader) {
        cursorY = Math.min(cursorY, headerStartY - photoH - 6);
      }

      cursorY -= 4;
      drawSectionDivider(page, marginL, cursorY, contentW, doc.design.dividerStyle, ctx.accent, ctx.muted, ctx.borderThickness);
      cursorY -= Math.max(12, doc.design.sectionSpacing * 0.9);
    }

    const visibleSections = doc.sections.filter((s) => s.visible);

    const renderEntry = (
      entry: SectionEntry,
      sec: DocumentSection,
      x: number,
      width: number,
      textColor: RGB,
      mutedColor: RGB,
      checkSpace: (need: number) => void,
      getY: () => number,
      setY: (y: number) => void,
      getP: () => PDFPage
    ) => {
      const step = ctx.baseSize * ctx.lineH;

      if (sec.type === 'skills' || sec.type === 'languages') {
        checkSpace(step + 2);
        const label =
          sec.type === 'languages' && entry.subtitle
            ? `${entry.title} -- ${entry.subtitle}`
            : entry.title;
        if (label) {
          getP().drawText(toWinAnsiSafe(label), {
            x,
            y: getY(),
            size: ctx.baseSize - 0.3,
            font: ctx.bodyBold,
            color: textColor,
          });
          if (entry.level && doc.design.skillDisplay !== 'list' && doc.design.showSkillLevels !== false) {
            const dots = 5;
            for (let i = 0; i < dots; i++) {
              getP().drawCircle({
                x: x + width - (dots - i) * 7 + 3,
                y: getY() + 2.5,
                size: 2.2,
                color: i < entry.level ? ctx.accent : rgb(0.84, 0.84, 0.87),
              });
            }
          }
          setY(getY() - (step - 0.5));
        }
        return;
      }

      // Reserve enough room for title + subtitle / first description line to prevent dangling titles
      checkSpace(step * 2.4 + 4);
      const dateRange = [entry.startDate, entry.current ? 'Present' : entry.endDate]
        .filter(Boolean)
        .join(' – ');
      const rawTitle =
        sec.type === 'education' && entry.fieldOfStudy
          ? `${entry.title}${entry.title ? ' - ' : ''}${entry.fieldOfStudy}`
          : entry.title;
      const dateStr = toWinAnsiSafe(dateRange);
      const dateW = dateStr ? ctx.bodyFont.widthOfTextAtSize(dateStr, ctx.baseSize - 0.8) : 0;

      if (rawTitle) {
        const titleLines = wrapTextLines(
          rawTitle,
          ctx.bodyBold,
          ctx.baseSize + 0.1,
          Math.max(70, width - dateW - 10)
        );
        titleLines.forEach((tl, idx) => {
          checkSpace(step);
          getP().drawText(tl, { x, y: getY(), size: ctx.baseSize + 0.1, font: ctx.bodyBold, color: textColor });
          if (idx === 0 && dateStr) {
            getP().drawText(dateStr, {
              x: x + width - dateW,
              y: getY(),
              size: ctx.baseSize - 0.8,
              font: ctx.bodyFont,
              color: mutedColor,
            });
          }
          setY(getY() - (step - 0.6));
        });
      }

      const subLine = [
        sec.type === 'projects' && entry.group ? entry.group : '',
        entry.subtitle,
        entry.location,
        sec.type === 'education' && entry.grade ? `GPA/Grade: ${entry.grade}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      if (subLine) {
        const subLines = wrapTextLines(subLine, ctx.bodyItalic, ctx.baseSize - 0.4, width);
        subLines.forEach((sl) => {
          checkSpace(step);
          getP().drawText(sl, { x, y: getY(), size: ctx.baseSize - 0.4, font: ctx.bodyItalic, color: mutedColor });
          setY(getY() - (step - 1));
        });
      }

      if (entry.link) {
        const linkSize = Math.max(7, ctx.baseSize - 1.2);
        const linkLines = wrapTextLines(entry.link, ctx.bodyFont, linkSize, width);
        const safeHref = normalizeSafeHref(entry.link);
        linkLines.forEach((ll) => {
          checkSpace(step);
          const lw = ctx.bodyFont.widthOfTextAtSize(ll, linkSize);
          getP().drawText(ll, { x, y: getY(), size: linkSize, font: ctx.bodyFont, color: ctx.linkColor });
          if (safeHref) {
            addLinkAnnotation(ctx.pdfDoc, getP(), x, getY(), lw, linkSize, safeHref);
          }
          setY(getY() - (step - 1.5));
        });
      }

      if (entry.description) {
        setY(getY() - 2);
        drawRichBlocks(
          entry.description,
          x,
          width,
          ctx.baseSize - 0.35,
          textColor,
          getY,
          setY,
          checkSpace,
          getP,
          doc.design.textAlign || 'left',
          2.2
        );
      }

      setY(getY() - Math.max(4, doc.design.paragraphSpacing * 0.8));
    };

    const renderSectionOnCol = (
      sec: DocumentSection,
      x: number,
      width: number,
      textColor: RGB,
      mutedColor: RGB,
      headingCol: RGB,
      getY: () => number,
      setY: (y: number) => void,
      checkSpace: (n: number) => void,
      forceNewPage: () => void,
      getP: () => PDFPage
    ) => {
      if (sec.pageBreakBefore && getY() < pageH - marginT - 10) {
        forceNewPage();
      }

      // Orphan heading prevention: reserve heading + divider + ~2 lines of content
      checkSpace(sectionHeadSize + ctx.baseSize * ctx.lineH * 2.6 + 18);

      const transform = doc.design.headingTransform ?? (doc.design.uppercaseHeadings ? 'uppercase' : 'none');
      const heading =
        transform === 'uppercase'
          ? sec.title.toUpperCase()
          : transform === 'capitalize'
          ? sec.title.replace(/\b\w/g, (c) => c.toUpperCase())
          : sec.title;

      const hFont = pickHeadFont(ctx, true, Boolean(doc.design.headingItalic));
      const hW = hFont.widthOfTextAtSize(toWinAnsiSafe(heading), sectionHeadSize);
      const hAlign = doc.design.sectionAlign ?? 'left';
      const hx = hAlign === 'center' ? x + Math.max(0, (width - hW) / 2) : hAlign === 'right' ? x + Math.max(0, width - hW) : x;

      if (doc.design.dividerStyle === 'tinted-band' && ctx.includeBg) {
        getP().drawRectangle({
          x: x - 3,
          y: getY() - 3,
          width: width + 6,
          height: sectionHeadSize + 6,
          color: rgb(0.94, 0.95, 0.97),
        });
      }

      getP().drawText(toWinAnsiSafe(heading), {
        x: hx,
        y: getY(),
        size: sectionHeadSize,
        font: hFont,
        color: headingCol,
      });
      if (doc.design.headingUnderline) {
        getP().drawLine({
          start: { x: hx, y: getY() - 1.5 },
          end: { x: hx + hW, y: getY() - 1.5 },
          thickness: 0.7,
          color: headingCol,
        });
      }
      setY(getY() - 5);
      drawSectionDivider(
        getP(),
        x,
        getY(),
        width,
        doc.design.dividerStyle,
        ctx.dividerColor,
        mutedColor,
        ctx.borderThickness
      );
      setY(getY() - (ctx.baseSize + Math.max(2, (doc.design.headingSpacing ?? 6) * 0.7)));

      if ((sec.type === 'summary' || sec.type === 'custom') && sec.body) {
        drawRichBlocks(
          sec.body,
          x,
          width,
          ctx.baseSize - 0.2,
          textColor,
          getY,
          setY,
          checkSpace,
          getP,
          doc.design.textAlign || 'left',
          3.5
        );
      }

      if ((sec.type === 'skills' || sec.type === 'languages') && sec.entries.length > 0) {
        const display = doc.design.skillDisplay || 'list';
        const step = ctx.baseSize * ctx.lineH;
        const skillSize = Math.max(7.5, ctx.baseSize - 0.35);

        if (display === 'list' || display === 'tags') {
          const joined = sec.entries
            .map((e) => {
              const title = e.title?.trim();
              if (!title) return '';
              return e.subtitle ? `${title} (${e.subtitle})` : title;
            })
            .filter(Boolean)
            .join('  ·  ');
          if (joined) {
            const lines = wrapTextLines(joined, ctx.bodyFont, skillSize, width);
            lines.forEach((line) => {
              checkSpace(step);
              getP().drawText(line, {
                x,
                y: getY(),
                size: skillSize,
                font: ctx.bodyFont,
                color: textColor,
              });
              setY(getY() - (step - 0.5));
            });
          }
          setY(getY() - Math.max(5, doc.design.sectionSpacing * 0.5));
          return;
        }

        if (display === 'grouped' && sec.type === 'skills') {
          const groups = new Map<string, string[]>();
          for (const e of sec.entries) {
            const g = e.group?.trim() || 'Core Competencies';
            const list = groups.get(g) ?? [];
            if (e.title?.trim()) {
              list.push(e.subtitle ? `${e.title.trim()} (${e.subtitle})` : e.title.trim());
            }
            groups.set(g, list);
          }
          for (const [groupName, items] of groups.entries()) {
            const gLabel = toWinAnsiSafe(`${groupName}: `);
            const gW = ctx.bodyBold.widthOfTextAtSize(gLabel, skillSize);
            const itemStr = items.join(', ');
            const lines = wrapTextLines(itemStr, ctx.bodyFont, skillSize, Math.max(60, width - gW));
            lines.forEach((line, idx) => {
              checkSpace(step);
              if (idx === 0) {
                getP().drawText(gLabel, {
                  x,
                  y: getY(),
                  size: skillSize,
                  font: ctx.bodyBold,
                  color: textColor,
                });
                getP().drawText(line, {
                  x: x + gW,
                  y: getY(),
                  size: skillSize,
                  font: ctx.bodyFont,
                  color: textColor,
                });
              } else {
                getP().drawText(line, {
                  x,
                  y: getY(),
                  size: skillSize,
                  font: ctx.bodyFont,
                  color: textColor,
                });
              }
              setY(getY() - (step - 0.5));
            });
          }
          setY(getY() - Math.max(5, doc.design.sectionSpacing * 0.5));
          return;
        }

        if (display === 'grid') {
          const cols = width > 320 ? 3 : 2;
          const colGap = 10;
          const colW = (width - colGap * (cols - 1)) / cols;
          for (let i = 0; i < sec.entries.length; i += cols) {
            checkSpace(step);
            const rowEntries = sec.entries.slice(i, i + cols);
            rowEntries.forEach((e, ci) => {
              const label = e.subtitle ? `${e.title} (${e.subtitle})` : e.title;
              const safe = toWinAnsiSafe(label || '');
              const truncated =
                ctx.bodyFont.widthOfTextAtSize(safe, skillSize) > colW
                  ? wrapTextLines(label || '', ctx.bodyFont, skillSize, colW)[0] || ''
                  : safe;
              if (truncated) {
                getP().drawText(truncated, {
                  x: x + ci * (colW + colGap),
                  y: getY(),
                  size: skillSize,
                  font: ctx.bodyBold,
                  color: textColor,
                });
              }
            });
            setY(getY() - (step - 0.4));
          }
          setY(getY() - Math.max(5, doc.design.sectionSpacing * 0.5));
          return;
        }
      }

      for (const entry of sec.entries) {
        renderEntry(entry, sec, x, width, textColor, mutedColor, checkSpace, getY, setY, getP);
      }

      setY(getY() - Math.max(6, doc.design.sectionSpacing * 0.6));
    };

    if (doc.design.columns === 2) {
      const gap = Math.max(10, Math.min(36, (doc.design.columnGap ?? 20) * 0.85));
      const sidebarRatio = Math.max(0.24, Math.min(0.42, doc.design.sidebarWidth / 100));
      const sidebarW = (contentW - gap) * sidebarRatio;
      const mainW = contentW - gap - sidebarW;
      const isLeft =
        (doc.design.sidebarSide ??
          (doc.design.headerStyle === 'stacked' ||
          doc.design.headerStyle === 'asymmetric' ||
          doc.design.photoPlacement === 'sidebar'
            ? 'left'
            : 'right')) === 'left';
      const sideX = isLeft ? marginL : marginL + mainW + gap;
      const mainX = isLeft ? marginL + sidebarW + gap : marginL;

      const mainSections = visibleSections.filter((s) => s.column !== 'sidebar');
      const sideSections = visibleSections.filter((s) => s.column === 'sidebar');
      const colTopY = cursorY;

      const sideBgHex = doc.design.sidebarBgColor;
      const isDarkSide = ctx.includeBg && isDarkHex(sideBgHex);

      if (ctx.includeBg && sideBgHex && sideBgHex.toLowerCase() !== '#ffffff') {
        page.drawRectangle({
          x: sideX - 8,
          y: marginB,
          width: sidebarW + 16,
          height: Math.max(0, colTopY - marginB + 8),
          color: hexToRgb(sideBgHex),
        });
      }

      if (doc.design.verticalDivider) {
        const ruleX = isLeft ? marginL + sidebarW + gap / 2 : marginL + mainW + gap / 2;
        page.drawLine({
          start: { x: ruleX, y: colTopY },
          end: { x: ruleX, y: marginB },
          thickness: ctx.borderThickness * 0.75,
          color: ctx.borderColor,
        });
      }

      let mainPage = page;
      let mainY = colTopY;
      let mainPageIdx = ctx.pages.length - 1;
      const advanceMainPage = () => {
        if (mainPageIdx + 1 < ctx.pages.length) {
          mainPageIdx++;
          mainPage = ctx.pages[mainPageIdx];
        } else {
          mainPage = addNewPage(ctx, true, doc.design.borderStyle);
          mainPageIdx = ctx.pages.length - 1;
        }
        mainY = pageH - marginT;
      };
      const ensureMain = (need: number) => {
        if (mainY - need < marginB) advanceMainPage();
      };
      for (const sec of mainSections) {
        renderSectionOnCol(
          sec,
          mainX,
          mainW,
          ctx.text,
          ctx.muted,
          ctx.headingColor,
          () => mainY,
          (y) => { mainY = y; },
          ensureMain,
          advanceMainPage,
          () => mainPage
        );
      }

      let sidePage = ctx.pages[0];
      let sideY = colTopY;
      let sidePageIdx = 0;
      const sideTextCol = isDarkSide ? rgb(0.95, 0.96, 0.98) : ctx.text;
      const sideMutedCol = isDarkSide ? rgb(0.8, 0.82, 0.86) : ctx.muted;
      const sideHeadCol = isDarkSide ? rgb(1, 1, 1) : ctx.headingColor;
      const advanceSidePage = () => {
        if (sidePageIdx + 1 < ctx.pages.length) {
          sidePageIdx++;
          sidePage = ctx.pages[sidePageIdx];
        } else {
          sidePage = addNewPage(ctx, true, doc.design.borderStyle);
          sidePageIdx = ctx.pages.length - 1;
        }
        sideY = pageH - marginT;
      };
      const ensureSide = (need: number) => {
        if (sideY - need < marginB) advanceSidePage();
      };
      for (const sec of sideSections) {
        const useText = sidePageIdx === 0 ? sideTextCol : ctx.text;
        const useMuted = sidePageIdx === 0 ? sideMutedCol : ctx.muted;
        const useHead = sidePageIdx === 0 ? sideHeadCol : ctx.headingColor;
        renderSectionOnCol(
          sec,
          sideX,
          sidebarW,
          useText,
          useMuted,
          useHead,
          () => sideY,
          (y) => { sideY = y; },
          ensureSide,
          advanceSidePage,
          () => sidePage
        );
      }

      page = ctx.pages[ctx.pages.length - 1];
      cursorY = Math.min(mainPage === page ? mainY : pageH - marginT, sidePage === page ? sideY : pageH - marginT);
    } else {
      const advanceSinglePage = () => {
        page = addNewPage(ctx, true, doc.design.borderStyle);
        cursorY = pageH - marginT;
      };
      for (const sec of visibleSections) {
        renderSectionOnCol(
          sec,
          marginL,
          contentW,
          ctx.text,
          ctx.muted,
          ctx.headingColor,
          () => cursorY,
          (y) => { cursorY = y; },
          ensureSpace,
          advanceSinglePage,
          () => page
        );
      }
    }

    // Optional signature at bottom of resume/CV
    if (sigImg) {
      const drawW = Math.min(200, (doc.signature?.width ?? 120) * 0.85);
      const drawH = Math.min(48, (sigImg.height / sigImg.width) * drawW);
      const finalW = (drawH / sigImg.height) * sigImg.width;
      ensureSpace(drawH + 10);
      const align = doc.signature?.align ?? 'left';
      const sigX =
        align === 'center'
          ? marginL + (contentW - finalW) / 2
          : align === 'right'
          ? pageW - marginR - finalW
          : marginL;
      page.drawImage(sigImg, {
        x: Math.max(marginL, Math.min(pageW - marginR - finalW, sigX + (doc.signature?.offsetX || 0) * 0.75)),
        y: Math.max(marginB, cursorY - drawH - 4 - (doc.signature?.offsetY || 0) * 0.75),
        width: finalW,
        height: drawH,
      });
    }
  }

  onProgress?.(82, 'Applying headers, footers & media…');
  if (doc.extraMedia?.length) {
    await drawExtraMediaItems(pdfDoc, ctx.pages[0], pageW, pageH, doc.extraMedia);
  }
  applyHeadersFootersAndPageNumbers(ctx, doc);

  // Page range slicing (if requested)
  if (options && options.pageRange.trim() && options.pageRange.trim().toLowerCase() !== 'all') {
    const parsed = parsePageRange(options.pageRange, ctx.pages.length);
    if (!parsed.ok) {
      throw new Error(parsed.error);
    }
    onProgress?.(92, `Extracting ${parsed.pages.length} selected page(s)…`);
    const sliced = await PDFDocument.create();
    sliced.setTitle(doc.title || doc.personal.fullName || 'FOLIOVERSE Document');
    sliced.setAuthor(doc.personal.fullName || 'FOLIOVERSE User');
    sliced.setCreator('FOLIOVERSE');
    sliced.setProducer('FOLIOVERSE');
    const copied = await sliced.copyPages(
      pdfDoc,
      parsed.pages.map((p) => p - 1)
    );
    copied.forEach((cp) => sliced.addPage(cp));
    onProgress?.(100, 'PDF ready');
    return sliced.save();
  }

  onProgress?.(100, 'PDF ready');
  return pdfDoc.save();
}

let activeExportLock = false;

export async function exportDocumentAsPdf(
  doc: FolioDocument,
  params: GeneratePdfParams = {}
): Promise<void> {
  if (activeExportLock) {
    throw new Error('Another PDF export is already in progress. Please wait a moment.');
  }
  activeExportLock = true;
  try {
    const bytes = await generateVectorPdf(doc, params);
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    downloadBlob(blob, `${sanitizeFilename(doc.title)}.pdf`);
  } finally {
    activeExportLock = false;
  }
}

/**
 * Injects dynamic @page dimensions & print-preparation classes so browser Print / Save as PDF
 * matches exact sheet geometry and respects background/header/footer/page-number toggles.
 */
export function printDocumentWithExactPage(
  doc: FolioDocument,
  options?: PdfExportOptions
): void {
  const effectiveDoc = options ? applyExportOptionsToDocument(doc, options) : doc;
  const dims = getPageDimensionsMm(effectiveDoc.page);
  const styleId = 'ff-dynamic-print-page';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `@media print { @page { size: ${dims.widthMm}mm ${dims.heightMm}mm; margin: 0; } }`;

  const body = document.body;
  const toggleBg = options ? !options.includeBackgroundGraphics : false;
  const toggleHf = options ? !options.includeHeadersFooters : false;
  const togglePg = options ? !options.includePageNumbers : false;

  if (toggleBg) body.classList.add('ff-print-no-bg');
  if (toggleHf) body.classList.add('ff-print-no-hf');
  if (togglePg) body.classList.add('ff-print-no-pagenums');

  const cleanup = () => {
    body.classList.remove('ff-print-no-bg', 'ff-print-no-hf', 'ff-print-no-pagenums');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  // Fallback cleanup in environments where afterprint does not fire
  setTimeout(cleanup, 60_000);
}
