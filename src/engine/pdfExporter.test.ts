import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, PDFName, PDFArray } from 'pdf-lib';
import {
  createDefaultExportOptions,
  parsePageRange,
  resolvePdfFontInfo,
  toWinAnsiSafeWithStats,
  validateDocumentForExport,
} from './exportValidation';
import { normalizeSafeHref, parseRichHtmlBlocks } from './richTextPdf';
import { generateVectorPdf } from './pdfExporter';
import { createDocumentFromTemplate, mmToPt } from '../utils/documentUtils';

// Valid 1x1 transparent PNG
const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function countLinkAnnotations(pdfDoc: PDFDocument): number {
  let count = 0;
  for (const page of pdfDoc.getPages()) {
    const annots = page.node.lookup(PDFName.of('Annots'));
    if (annots instanceof PDFArray) {
      for (let i = 0; i < annots.size(); i++) {
        const ref = annots.lookup(i);
        if (ref && 'get' in ref) {
          const subtype = (ref as { get: (k: PDFName) => unknown }).get(PDFName.of('Subtype'));
          if (subtype?.toString() === '/Link') count++;
        }
      }
    }
  }
  return count;
}

test('parsePageRange validates all, ranges, lists, and invalid inputs accurately', () => {
  assert.deepEqual(parsePageRange('all', 4), { ok: true, pages: [1, 2, 3, 4] });
  assert.deepEqual(parsePageRange('', 3), { ok: true, pages: [1, 2, 3] });
  assert.deepEqual(parsePageRange('1-2, 4', 4), { ok: true, pages: [1, 2, 4] });
  assert.deepEqual(parsePageRange('3,1,2-2', 4), { ok: true, pages: [1, 2, 3] });
  assert.equal(parsePageRange('5', 3).ok, false);
  assert.equal(parsePageRange('3-1', 4).ok, false);
  assert.equal(parsePageRange('abc', 4).ok, false);
});

test('toWinAnsiSafeWithStats preserves Latin-1 accents and flags unsupported glyphs honestly', () => {
  const { safe, unsupported } = toWinAnsiSafeWithStats('José Müller — €120k 🚀 東京');
  assert.ok(safe.includes('José'));
  assert.ok(safe.includes('Müller'));
  assert.ok(safe.includes('EUR120k'));
  assert.ok(unsupported.includes('🚀'));
  assert.ok(unsupported.includes('東'));
});

test('parseRichHtmlBlocks extracts bold, italic, underline, font-size, and safe hyperlinks', () => {
  const blocks = parseRichHtmlBlocks(
    '<p>Built <strong>accessible</strong> <em>systems</em> with <u>strict</u> <a href="https://example.com">docs</a> and <span style="font-size:11.5pt">emphasis</span>.</p><ul><li>Item <a href="javascript:alert(1)">bad</a></li></ul>'
  );
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].kind, 'paragraph');
  assert.ok(blocks[0].runs.some((r) => r.bold && r.text.includes('accessible')));
  assert.ok(blocks[0].runs.some((r) => r.italic && r.text.includes('systems')));
  assert.ok(blocks[0].runs.some((r) => r.underline && r.text.includes('strict')));
  assert.ok(blocks[0].runs.some((r) => r.href === 'https://example.com' && r.text.includes('docs')));
  assert.ok(blocks[0].runs.some((r) => r.fontSizePt === 11.5 && r.text.includes('emphasis')));
  assert.equal(blocks[1].kind, 'bullet');
  assert.ok(blocks[1].runs.every((r) => !r.href));
  assert.equal(normalizeSafeHref('javascript:evil()'), undefined);
  assert.equal(normalizeSafeHref('user@example.com'), 'mailto:user@example.com');
});

test('resolvePdfFontInfo honestly marks Standard Type 1 fonts as non-embedded custom fonts', () => {
  const doc = createDocumentFromTemplate('resume', 'res-modern-02', { useSampleData: true });
  doc.design.fontFamily = 'Lora, Georgia, serif';
  doc.design.headingFontFamily = 'JetBrains Mono, monospace';
  const fonts = resolvePdfFontInfo(doc);
  assert.equal(fonts[0].embeddedCustomFont, false);
  assert.ok(fonts[0].pdfStandardFont.includes('Courier'));
  assert.ok(fonts[1].pdfStandardFont.includes('Times-Roman'));

  doc.design.fontFamily = "'Plus Jakarta Sans', system-ui, sans-serif";
  doc.design.headingFontFamily = "'IBM Plex Serif', Georgia, serif";
  const sansFonts = resolvePdfFontInfo(doc);
  assert.ok(sansFonts[0].pdfStandardFont.includes('Times-Roman'));
  assert.ok(sansFonts[1].pdfStandardFont.includes('Helvetica'));
});

test('validateDocumentForExport flags invalid custom dimensions, unsupported images, and empty content', () => {
  const emptyDoc = createDocumentFromTemplate('resume', 'res-ats-friendly-01', { useSampleData: false });
  emptyDoc.personal.fullName = '';
  emptyDoc.personal.photo = {
    dataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    width: 70,
    offsetX: 0,
    offsetY: 0,
  };
  const opts = createDefaultExportOptions(emptyDoc);
  const report = validateDocumentForExport(emptyDoc, opts);
  assert.equal(report.valid, true);
  assert.equal(report.estimatedEmpty, true);
  assert.ok(report.warnings.some((w) => w.code === 'unsupported-photo'));

  const badDimsReport = validateDocumentForExport(emptyDoc, {
    ...opts,
    pageSize: 'CUSTOM',
    customWidthMm: 20,
    customHeightMm: 100,
  });
  assert.equal(badDimsReport.valid, false);
  assert.ok(badDimsReport.errors.some((e) => e.code === 'invalid-page-size'));
});

test('one-page resume generates valid 1-page A4 vector PDF with clickable contact & inline links', async () => {
  const doc = createDocumentFromTemplate('resume', 'res-ats-friendly-01', { useSampleData: true });
  doc.personal.photo = { dataUrl: TINY_PNG_DATA_URL, width: 64, offsetX: 0, offsetY: 0 };
  doc.signature = { dataUrl: TINY_PNG_DATA_URL, width: 110, offsetX: 0, offsetY: 0 };
  doc.extraMedia = [
    {
      id: 'logo-1',
      label: 'Test Badge',
      placement: 'header-right',
      asset: { dataUrl: TINY_PNG_DATA_URL, width: 32, offsetX: 0, offsetY: 0 },
    },
  ];
  doc.sections[0].body = '<p>Lead designer — see <a href="https://folioverse.example">portfolio</a>.</p>';
  const opts = createDefaultExportOptions(doc);

  const bytes = await generateVectorPdf(doc, { options: opts });
  const loaded = await PDFDocument.load(bytes);
  assert.equal(loaded.getPageCount(), 1);
  assert.equal(loaded.getCreator(), 'FOLIOVERSE');
  const p0 = loaded.getPages()[0];
  assert.ok(Math.abs(p0.getWidth() - mmToPt(210)) < 0.5);
  assert.ok(Math.abs(p0.getHeight() - mmToPt(297)) < 0.5);
  assert.ok(countLinkAnnotations(loaded) >= 2, 'Expected clickable contact & inline PDF link annotations');
});

test('supports US Letter, Legal, Custom, and Landscape exact PDF page dimensions', async () => {
  const doc = createDocumentFromTemplate('resume', 'res-minimal-clean-01', { useSampleData: true });

  const cases: { size: 'LETTER' | 'LEGAL' | 'CUSTOM'; orientation: 'portrait' | 'landscape'; wMm: number; hMm: number }[] = [
    { size: 'LETTER', orientation: 'portrait', wMm: 215.9, hMm: 279.4 },
    { size: 'LEGAL', orientation: 'portrait', wMm: 215.9, hMm: 355.6 },
    { size: 'CUSTOM', orientation: 'landscape', wMm: 260, hMm: 180 },
  ];

  for (const c of cases) {
    const bytes = await generateVectorPdf(doc, {
      options: {
        ...createDefaultExportOptions(doc),
        pageSize: c.size,
        orientation: c.orientation,
        customWidthMm: 180,
        customHeightMm: 260,
      },
    });
    const loaded = await PDFDocument.load(bytes);
    const p = loaded.getPages()[0];
    assert.ok(Math.abs(p.getWidth() - mmToPt(c.wMm)) < 0.6, `${c.size} ${c.orientation} width mismatch`);
    assert.ok(Math.abs(p.getHeight() - mmToPt(c.hMm)) < 0.6, `${c.size} ${c.orientation} height mismatch`);
  }
});

test('long multi-page CV paginates cleanly and supports pageRange slicing & background toggle', async () => {
  const cv = createDocumentFromTemplate('cv', 'cv-01', { useSampleData: true });
  cv.design.columns = 1;
  // Add substantial academic publications to force multi-page layout
  const longEntries = Array.from({ length: 24 }, (_, i) => ({
    id: `pub-${i}`,
    title: `Research Monograph ${i + 1}: Accessible Information Architecture in Complex Systems`,
    subtitle: 'Journal of Applied Interface Design',
    location: 'Zurich, Switzerland',
    startDate: `${2025 - (i % 8)}`,
    endDate: '',
    description:
      '<p>Empirical evaluation covering <strong>typography</strong>, <em>hierarchy</em>, and long-horizon usability across enterprise web platforms with reproducible benchmark datasets and open tooling.</p><ul><li>Published open evaluation suite with over 400 annotated interface tasks.</li></ul>',
  }));
  cv.sections.push({
    id: 'sec-long-pubs',
    type: 'publications',
    title: 'Selected Monographs & Papers',
    visible: true,
    column: 'main',
    entries: longEntries,
  });

  const fullBytes = await generateVectorPdf(cv, {
    options: {
      ...createDefaultExportOptions(cv),
      includePageNumbers: true,
      includeHeadersFooters: true,
      includeBackgroundGraphics: false,
    },
  });
  const fullPdf = await PDFDocument.load(fullBytes);
  assert.ok(fullPdf.getPageCount() >= 3, `Expected >=3 pages for long CV, got ${fullPdf.getPageCount()}`);

  const slicedBytes = await generateVectorPdf(cv, {
    options: {
      ...createDefaultExportOptions(cv),
      pageRange: '1-2',
    },
  });
  const slicedPdf = await PDFDocument.load(slicedBytes);
  assert.equal(slicedPdf.getPageCount(), 2);
});

test('cover letter archetypes (sidebar, framed, inline-meta, banner, editorial-rule) all export valid PDFs', async () => {
  const styles: Array<{ headerStyle: 'left' | 'split' | 'banner' | 'framed' | 'inline-meta' | 'editorial-rule'; columns: 1 | 2 }> = [
    { headerStyle: 'left', columns: 1 },
    { headerStyle: 'split', columns: 1 },
    { headerStyle: 'banner', columns: 1 },
    { headerStyle: 'framed', columns: 1 },
    { headerStyle: 'inline-meta', columns: 1 },
    { headerStyle: 'editorial-rule', columns: 1 },
    { headerStyle: 'left', columns: 2 },
  ];

  for (const s of styles) {
    const cl = createDocumentFromTemplate('cover-letter', 'cl-01', { useSampleData: true });
    cl.design.headerStyle = s.headerStyle;
    cl.design.columns = s.columns;
    cl.design.sidebarBgColor = '#1E293B';
    cl.signature = { dataUrl: TINY_PNG_DATA_URL, width: 120, offsetX: 0, offsetY: 0 };
    cl.coverLetter.body =
      '<p>Opening with <strong>bold</strong>, <em>italic</em>, and <a href="https://example.org">reference link</a>.</p><ul><li>Impact metric 1</li><li>Impact metric 2</li></ul>';

    const bytes = await generateVectorPdf(cl, { options: createDefaultExportOptions(cl) });
    const loaded = await PDFDocument.load(bytes);
    assert.equal(loaded.getPageCount(), 1, `Cover letter ${s.headerStyle} cols=${s.columns} should fit on 1 page`);
    assert.ok(countLinkAnnotations(loaded) >= 1);
  }
});
