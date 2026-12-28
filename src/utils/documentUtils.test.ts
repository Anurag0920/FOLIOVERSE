import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyResumeThemeToCoverLetter,
  applyTemplateToDocument,
  clearDocumentContent,
  combineCoverLetterBlocksToHtml,
  computePageCountFromHeight,
  copySenderInfoFromResume,
  createDocumentFromTemplate,
  createEmptySection,
  duplicateDocument,
  duplicateEntry,
  duplicateSection,
  ensureCoverLetterBlocks,
  exportDocumentsJson,
  getPageDimensionsMm,
  hexToRgbParts,
  hexToRgbString,
  htmlToTextBlocks,
  isValidHexColor,
  normalizeHexColor,
  parseImportedJson,
  parseRouteFromHash,
  reorderArray,
  restoreDefaultSectionStructure,
  rgbPartsToHex,
  routeToHash,
  sanitizeHtml,
  SECTION_LABELS,
} from './documentUtils';
import { applyDesignPreset, DESIGN_PRESETS } from '../data/designPresets';
import { wrapTextLines, toWinAnsiSafe } from '../engine/pdfExporter';
import { PDFDocument, StandardFonts } from 'pdf-lib';

test('getPageDimensionsMm computes A4, Letter, Custom and orientation accurately', () => {
  const a4 = getPageDimensionsMm({
    size: 'A4', orientation: 'portrait', customWidthMm: 210, customHeightMm: 297,
    marginTopMm: 14, marginRightMm: 14, marginBottomMm: 14, marginLeftMm: 14,
    headerSpacingMm: 6, footerSpacingMm: 8, showPageNumbers: false, pageNumberFormat: 'page-of-total', footerText: '',
  });
  assert.equal(a4.widthMm, 210);
  assert.equal(a4.heightMm, 297);

  const letterLandscape = getPageDimensionsMm({
    size: 'LETTER', orientation: 'landscape', customWidthMm: 210, customHeightMm: 297,
    marginTopMm: 14, marginRightMm: 14, marginBottomMm: 14, marginLeftMm: 14,
    headerSpacingMm: 6, footerSpacingMm: 8, showPageNumbers: false, pageNumberFormat: 'page-of-total', footerText: '',
  });
  assert.equal(letterLandscape.widthMm, 279.4);
  assert.equal(letterLandscape.heightMm, 215.9);
});

test('applyTemplateToDocument preserves all user content and custom sections', () => {
  const doc = createDocumentFromTemplate('resume', 'res-ats-friendly-01', { useSampleData: true });
  doc.personal.fullName = 'Elena Rostova';
  doc.personal.professionalTitle = 'Principal Systems Architect';
  doc.sections.push({
    id: 'custom-1',
    type: 'custom',
    title: 'Patents',
    visible: true,
    column: 'main',
    body: '<p>US Patent 11,223,344</p>',
    entries: [],
  });

  const switched = applyTemplateToDocument(doc, 'res-modern-02');
  assert.equal(switched.templateId, 'res-modern-02');
  assert.equal(switched.personal.fullName, 'Elena Rostova');
  assert.equal(switched.personal.professionalTitle, 'Principal Systems Architect');
  assert.equal(switched.sections.length, doc.sections.length);
  assert.ok(switched.sections.some((s) => s.title === 'Patents'));
});

test('duplicateDocument creates independent copy with unique id', () => {
  const doc = createDocumentFromTemplate('resume', 'res-minimal-clean-01', { useSampleData: true, title: 'Primary' });
  const copy = duplicateDocument(doc);
  assert.notEqual(copy.id, doc.id);
  assert.equal(copy.title, 'Primary (Copy)');
  copy.personal.fullName = 'Changed';
  assert.notEqual(doc.personal.fullName, 'Changed');
});

test('reorderArray moves items accurately without mutating input', () => {
  const input = ['a', 'b', 'c', 'd'];
  const result = reorderArray(input, 0, 2);
  assert.deepEqual(result, ['b', 'c', 'a', 'd']);
  assert.deepEqual(input, ['a', 'b', 'c', 'd']);
});

test('sanitizeHtml removes dangerous tags and event handlers while keeping formatting', () => {
  const dirty = '<p onclick="alert(1)">Hello <strong>World</strong></p><script>evil()</script><a href="javascript:alert(1)">Bad</a>';
  const clean = sanitizeHtml(dirty);
  assert.ok(!clean.includes('<script'));
  assert.ok(!clean.includes('onclick'));
  assert.ok(!clean.includes('javascript:'));
  assert.ok(clean.includes('<strong>World</strong>'));
});

test('htmlToTextBlocks preserves paragraphs, bullets, and numbered items', () => {
  const html = '<p>Intro paragraph</p><ul><li>First bullet</li><li>Second bullet</li></ul><ol><li>One</li><li>Two</li></ol>';
  const blocks = htmlToTextBlocks(html);
  assert.equal(blocks.length, 5);
  assert.equal(blocks[0].kind, 'paragraph');
  assert.equal(blocks[1].kind, 'bullet');
  assert.equal(blocks[3].kind, 'numbered');
  assert.equal(blocks[3].index, 1);
  assert.equal(blocks[4].index, 2);
});

test('JSON backup export and import round-trips cleanly', () => {
  const d1 = createDocumentFromTemplate('resume', 'res-ats-friendly-01', { useSampleData: true });
  const d2 = createDocumentFromTemplate('cover-letter', 'cl-01', { useSampleData: true });
  const raw = exportDocumentsJson([d1, d2]);
  const parsed = parseImportedJson(raw);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.documents.length, 2);
    assert.equal(parsed.documents[0].type, 'resume');
    assert.equal(parsed.documents[1].type, 'cover-letter');
  }
  const bad = parseImportedJson('{not json');
  assert.equal(bad.ok, false);
});

test('hash routing round-trips all key application sections', () => {
  const routes = [
    { page: 'home' as const },
    { page: 'templates' as const, filterType: 'resume' as const },
    { page: 'resume-builder' as const },
    { page: 'cv-builder' as const },
    { page: 'cover-letter-builder' as const },
    { page: 'editor' as const, documentId: 'doc-123' },
    { page: 'documents' as const },
    { page: 'settings' as const },
    { page: 'help' as const },
    { page: 'about' as const },
  ];
  for (const r of routes) {
    const h = routeToHash(r);
    const back = parseRouteFromHash(h);
    assert.equal(back.page, r.page);
  }
  assert.equal(parseRouteFromHash('#/home').page, 'home');
  assert.equal(parseRouteFromHash('').page, 'home');
  const unknown = parseRouteFromHash('#/does-not-exist');
  assert.equal(unknown.page, 'not-found');
  if (unknown.page === 'not-found') {
    assert.equal(unknown.path, '/does-not-exist');
  }
});

test('PDF text wrapping and WinAnsi sanitization handle long strings safely', async () => {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const safe = toWinAnsiSafe('Smart “quotes” — em dash & emoji 🚀');
  assert.ok(!safe.includes('🚀'));
  const lines = wrapTextLines('Designed a unified Figma-to-React component library powering four enterprise web applications.', font, 10, 180);
  assert.ok(lines.length >= 2);
  for (const line of lines) {
    assert.ok(font.widthOfTextAtSize(line, 10) <= 181);
  }
});

test('Phase 03 section/entry helpers support duplicate, internships/courses, clear, and restore', () => {
  assert.equal(SECTION_LABELS.internships, 'Internships');
  assert.equal(SECTION_LABELS.courses, 'Courses & Training');

  const internships = createEmptySection('internships');
  internships.entries[0].title = 'Software Intern';
  const secCopy = duplicateSection(internships);
  assert.notEqual(secCopy.id, internships.id);
  assert.notEqual(secCopy.entries[0].id, internships.entries[0].id);
  assert.equal(secCopy.title, 'Internships (Copy)');

  const entryCopy = duplicateEntry(internships.entries[0]);
  assert.notEqual(entryCopy.id, internships.entries[0].id);
  assert.equal(entryCopy.title, 'Software Intern');

  const doc = createDocumentFromTemplate('resume', 'res-ats-friendly-01', { useSampleData: true });
  doc.personal.portfolio = 'https://janedoe.portfolio';
  const cleared = clearDocumentContent(doc);
  assert.equal(cleared.personal.fullName, '');
  assert.equal(cleared.sections.length, doc.sections.length);
  assert.equal(cleared.sections[0].body, '<p></p>');

  const cv = createDocumentFromTemplate('cv', 'cv-01', { useSampleData: true });
  cv.sections = cv.sections.slice(0, 1);
  const restored = restoreDefaultSectionStructure(cv);
  assert.ok(restored.sections.length >= 4);
});

test('computePageCountFromHeight calculates page count accurately with rounding tolerance', () => {
  assert.equal(computePageCountFromHeight(1122, 1122), 1);
  assert.equal(computePageCountFromHeight(1126, 1122), 1);
  assert.equal(computePageCountFromHeight(1400, 1122), 2);
  assert.equal(computePageCountFromHeight(2500, 1122), 3);
});

test('Phase 04 supports Legal paper size, HEX/RGB color helpers, and non-destructive Design Presets', () => {
  const legal = getPageDimensionsMm({
    size: 'LEGAL', orientation: 'portrait', customWidthMm: 210, customHeightMm: 297,
    marginTopMm: 14, marginRightMm: 14, marginBottomMm: 14, marginLeftMm: 14,
    headerSpacingMm: 6, footerSpacingMm: 8, showPageNumbers: false, pageNumberFormat: 'page-of-total', footerText: '',
  });
  assert.equal(legal.widthMm, 215.9);
  assert.equal(legal.heightMm, 355.6);

  const legalLandscape = getPageDimensionsMm({
    size: 'LEGAL', orientation: 'landscape', customWidthMm: 210, customHeightMm: 297,
    marginTopMm: 14, marginRightMm: 14, marginBottomMm: 14, marginLeftMm: 14,
    headerSpacingMm: 6, footerSpacingMm: 8, showPageNumbers: false, pageNumberFormat: 'page-of-total', footerText: '',
  });
  assert.equal(legalLandscape.widthMm, 355.6);
  assert.equal(legalLandscape.heightMm, 215.9);

  assert.equal(isValidHexColor('#1e40af'), true);
  assert.equal(isValidHexColor('abc'), true);
  assert.equal(isValidHexColor('zzzzzz'), false);
  assert.equal(normalizeHexColor('abc'), '#AABBCC');
  assert.equal(normalizeHexColor('#1e40af'), '#1E40AF');
  assert.equal(normalizeHexColor('xyz'), null);
  assert.deepEqual(hexToRgbParts('#1E40AF'), { r: 30, g: 64, b: 175 });
  assert.equal(hexToRgbString('#1E40AF'), '30, 64, 175');
  assert.equal(rgbPartsToHex(30, 64, 175), '#1E40AF');
  assert.equal(rgbPartsToHex(999, -5, 12), '#FF000C');

  assert.equal(DESIGN_PRESETS.length, 7);
  const doc = createDocumentFromTemplate('resume', 'res-modern-02', { useSampleData: true });
  doc.personal.fullName = 'Jane Doe';
  const originalCols = doc.design.columns;
  const originalSections = doc.sections.length;
  const creative = DESIGN_PRESETS.find((p) => p.id === 'creative')!;
  const styled = applyDesignPreset(doc, creative);
  assert.equal(styled.personal.fullName, 'Jane Doe');
  assert.equal(styled.sections.length, originalSections);
  assert.equal(styled.design.columns, originalCols);
  assert.equal(styled.design.accentColor, '#7F1D1D');
  assert.equal(styled.design.headingItalic, true);
});

test('Phase 05 cover letter blocks, safe font-size sanitization, and non-destructive resume matching', () => {
  const resume = createDocumentFromTemplate('resume', 'res-modern-02', { useSampleData: true });
  resume.personal.fullName = 'Jane Doe';
  resume.personal.email = 'jane.doe@example.com';
  resume.design.accentColor = '#0F766E';
  resume.design.fontFamily = 'Georgia, serif';

  const letter = createDocumentFromTemplate('cover-letter', 'cl-01', { useSampleData: true });
  letter.personal.fullName = 'Original Sender';
  letter.coverLetter.recipientName = 'Hiring Manager';
  letter.coverLetter.companyName = 'Helios Labs';
  letter.coverLetter.subject = 'Principal Engineer Application';
  letter.coverLetter.greeting = 'Dear Hiring Manager,';
  letter.coverLetter.body = '<p>Paragraph one.</p><p>Paragraph two.</p><p>Thank you for your time.</p>';

  const blocks = ensureCoverLetterBlocks(letter.coverLetter);
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0].kind, 'opening');
  assert.equal(blocks[1].kind, 'body');
  assert.equal(blocks[2].kind, 'closing');

  const reordered = reorderArray(blocks, 1, 0);
  const combined = combineCoverLetterBlocksToHtml(reordered);
  assert.ok(combined.indexOf('Paragraph two.') < combined.indexOf('Paragraph one.'));

  const themed = applyResumeThemeToCoverLetter(letter, resume);
  assert.equal(themed.design.accentColor, '#0F766E');
  assert.equal(themed.design.fontFamily, 'Georgia, serif');
  assert.equal(themed.coverLetter.linkedResumeId, resume.id);
  assert.equal(themed.personal.fullName, 'Original Sender');
  assert.equal(themed.coverLetter.recipientName, 'Hiring Manager');
  assert.equal(themed.coverLetter.body, letter.coverLetter.body);

  const senderCopied = copySenderInfoFromResume(letter, resume);
  assert.equal(senderCopied.personal.fullName, 'Jane Doe');
  assert.equal(senderCopied.personal.email, 'jane.doe@example.com');
  assert.equal(senderCopied.coverLetter.recipientName, 'Hiring Manager');
  assert.equal(senderCopied.coverLetter.companyName, 'Helios Labs');
  assert.equal(senderCopied.coverLetter.body, letter.coverLetter.body);

  const sized = sanitizeHtml('<p><span style="font-size:11.5pt; color:red">Sized</span><span style="position:fixed">Unsafe</span></p>');
  assert.ok(sized.includes('font-size:11.5pt'));
  assert.ok(!sized.includes('color:red'));
  assert.ok(!sized.includes('position:fixed'));
});

test('Phase 07 sanitizeHtml and parseImportedJson block unsafe HTML, URLs, and corrupt imports', () => {
  const dirty = sanitizeHtml(
    '<svg onload="alert(1)"><script>evil()</script><a href="vbscript:msgbox(1)">v</a><a href="data:text/html,hi">d</a><a href="https://ok.example/a?x=1&y=2">ok</a>'
  );
  assert.ok(!dirty.includes('<svg'));
  assert.ok(!dirty.includes('<script'));
  assert.ok(!dirty.includes('vbscript'));
  assert.ok(!dirty.includes('data:text/html'));
  assert.ok(dirty.includes('href="https://ok.example/a?x=1&amp;y=2"'));

  const malformed = JSON.stringify({
    documents: [
      {
        id: 'imp-1',
        type: 'resume',
        title: 'Corrupt Test',
        templateId: 'does-not-exist',
        personal: {
          fullName: 'Test Person',
          website: 'javascript:alert(1)',
          linkedin: 'https://linkedin.com/in/test',
          photo: { dataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=', width: 70, offsetX: 0, offsetY: 0 },
        },
        sections: [
          null,
          { id: 's1', type: 'summary', title: 'Summary', body: '<script>x()</script><p>Safe</p>', entries: 'bad' },
          { id: 's2', type: 'experience', title: 'Exp', entries: [null, { title: 'Dev', link: 'data:text/html,x', description: '<img src=x onerror=alert(1)>' }] },
        ],
        design: null,
        page: { size: 'BOGUS', orientation: 'weird' },
        coverLetter: {
          body: '<p>Safe letter</p><script>bad()</script>',
          blocks: [{ id: 'b1', kind: 'opening', label: 'Opening', html: '<p>Hi</p><svg onload="x()">' }],
        },
      },
    ],
  });

  const parsed = parseImportedJson(malformed);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    const doc = parsed.documents[0];
    assert.ok(!doc.coverLetter.body.includes('<script'));
    assert.ok(!doc.coverLetter.blocks?.[0].html.includes('<svg'));
    assert.equal(doc.personal.website, '');
    assert.equal(doc.personal.linkedin, 'https://linkedin.com/in/test');
    assert.equal(doc.personal.photo, null);
    assert.equal(doc.sections.length, 2);
    assert.ok(!doc.sections[0].body?.includes('<script'));
    assert.deepEqual(doc.sections[0].entries, []);
    assert.equal(doc.sections[1].entries.length, 1);
    assert.equal(doc.sections[1].entries[0].link, '');
    assert.equal(doc.page.size, 'A4');
    assert.equal(doc.page.orientation, 'portrait');
    assert.ok(doc.design && typeof doc.design.accentColor === 'string');
  }
});

test('exportDocumentsJson stamps FOLIOVERSE while parseImportedJson stays compatible with legacy FOLIOFORGE backups', () => {
  const doc = createDocumentFromTemplate('resume', 'res-ats-friendly-01', { useSampleData: true });
  assert.equal(doc.personal.fullName, 'Jane Doe');
  assert.equal(doc.personal.email, 'jane.doe@example.com');

  const exported = exportDocumentsJson([doc]);
  const parsedExport = JSON.parse(exported);
  assert.equal(parsedExport.app, 'FOLIOVERSE');

  const legacyBackup = JSON.stringify({
    ...parsedExport,
    app: 'FOLIOFORGE',
  });
  const imported = parseImportedJson(legacyBackup);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.documents.length, 1);
    assert.equal(imported.documents[0].personal.fullName, 'Jane Doe');
  }
});

test('Phase 07 hardening clamps inline font sizes, strips HTML comments, blocks file: URLs, and sanitizes imported design/page', () => {
  const html = '<!-- sneaky --><span style="font-size:99999pt">Huge</span><span style="font-size:1pt">Tiny</span>';
  const clean = sanitizeHtml(html);
  assert.ok(!clean.includes('sneaky'));
  assert.ok(clean.includes('font-size:72pt'));
  assert.ok(clean.includes('font-size:6pt'));

  const payload = JSON.stringify({
    documents: [
      {
        id: 'hardened-1',
        type: 'resume',
        templateId: 'res-ats-friendly-01',
        personal: {
          fullName: 'Test User',
          website: 'file:///etc/passwd',
          portfolio: 'ftp://bad.example.com',
          linkedin: 'https://linkedin.com/in/safe',
        },
        design: {
          accentColor: 'url(javascript:alert(1))',
          fontFamily: '"DM Sans"; background: red; {}',
          fontSize: 999,
          lineHeight: 0.1,
          columns: 99,
          sidebarWidth: 95,
          __proto__: { polluted: true },
        },
        page: {
          size: 'CUSTOM',
          customWidthMm: 9999,
          customHeightMm: 10,
          marginTopMm: -50,
          marginLeftMm: 200,
        },
      },
    ],
  });

  const result = parseImportedJson(payload);
  assert.equal(result.ok, true);
  if (result.ok) {
    const doc = result.documents[0];
    assert.equal(doc.personal.website, '');
    assert.equal(doc.personal.portfolio, '');
    assert.equal(doc.personal.linkedin, 'https://linkedin.com/in/safe');
    assert.ok(/^#[0-9a-fA-F]{6}$/.test(doc.design.accentColor));
    assert.ok(!doc.design.fontFamily.includes(';'));
    assert.ok(!doc.design.fontFamily.includes('{'));
    assert.equal(doc.design.fontSize, 16);
    assert.equal(doc.design.lineHeight, 1.0);
    assert.equal(doc.design.columns, 1);
    assert.equal(doc.design.sidebarWidth, 48);
    assert.equal(doc.page.customWidthMm, 500);
    assert.equal(doc.page.customHeightMm, 100);
    assert.equal(doc.page.marginTopMm, 0);
    assert.equal(doc.page.marginLeftMm, 60);
    assert.equal(({} as Record<string, unknown>).polluted, undefined);
  }
});

