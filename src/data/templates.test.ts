import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RESUME_TEMPLATES,
  CV_TEMPLATES,
  COVER_LETTER_TEMPLATES,
  COVER_LETTER_CATEGORY_LIST,
} from './templates';
import {
  getTemplateConfigSignature,
  resetDocumentToTemplateDefaults,
  RESUME_CATEGORY_COUNTS,
  switchTemplatePreservingContent,
} from '../engine/templateEngine';
import { createDocumentFromTemplate } from '../utils/documentUtils';

test('template library meets exact target counts including Phase 05 cover letters', () => {
  assert.equal(RESUME_TEMPLATES.length, 150);
  assert.equal(CV_TEMPLATES.length, 20);
  assert.equal(COVER_LETTER_TEMPLATES.length, 36);
});

test('all 206 template IDs are unique', () => {
  const ids = [
    ...RESUME_TEMPLATES.map((t) => t.id),
    ...CV_TEMPLATES.map((t) => t.id),
    ...COVER_LETTER_TEMPLATES.map((t) => t.id),
  ];
  assert.equal(new Set(ids).size, ids.length);
});

test('resume templates match exact Phase 02 category distribution', () => {
  for (const [cat, expected] of Object.entries(RESUME_CATEGORY_COUNTS)) {
    const actual = RESUME_TEMPLATES.filter((t) => t.category === cat).length;
    assert.equal(actual, expected, `${cat} should have ${expected} templates, got ${actual}`);
  }
});

test('cover letter templates cover all 9 requested categories evenly', () => {
  assert.equal(COVER_LETTER_CATEGORY_LIST.length, 9);
  for (const cat of COVER_LETTER_CATEGORY_LIST) {
    const actual = COVER_LETTER_TEMPLATES.filter((t) => t.category === cat).length;
    assert.equal(actual, 4, `Cover letter category ${cat} should have 4 templates`);
  }
});

test('every single resume and cover letter template has a unique structural config signature', () => {
  const resumeSigs = RESUME_TEMPLATES.map((t) => getTemplateConfigSignature(t));
  assert.equal(new Set(resumeSigs).size, RESUME_TEMPLATES.length, 'Duplicate resume template configuration detected');

  const coverSigs = COVER_LETTER_TEMPLATES.map((t) => getTemplateConfigSignature(t));
  assert.equal(new Set(coverSigs).size, COVER_LETTER_TEMPLATES.length, 'Duplicate cover letter template configuration detected');
});

test('matching resume and cover letter references always resolve to valid IDs', () => {
  const resIds = new Set(RESUME_TEMPLATES.map((t) => t.id));
  const clIds = new Set(COVER_LETTER_TEMPLATES.map((t) => t.id));

  for (const r of RESUME_TEMPLATES) {
    assert.ok(clIds.has(r.matchingCoverLetterId), `Invalid matchingCoverLetterId on ${r.id}`);
  }
  for (const c of COVER_LETTER_TEMPLATES) {
    assert.ok(resIds.has(c.matchingResumeId), `Invalid matchingResumeId on ${c.id}`);
  }
});

test('switchTemplatePreservingContent keeps personal info, experience, custom sections, photo, and signature', () => {
  const doc = createDocumentFromTemplate('resume', 'res-ats-friendly-01', { useSampleData: true });
  doc.personal.fullName = 'Jane Doe';
  doc.personal.photo = { dataUrl: 'data:image/jpeg;base64,abc', width: 80, offsetX: 0, offsetY: 0 };
  doc.signature = { dataUrl: 'data:image/png;base64,sig', width: 120, offsetX: 0, offsetY: 0 };
  doc.sections.push({
    id: 'sec-custom-keep',
    type: 'custom',
    title: 'Keynote Talks',
    visible: true,
    column: 'main',
    body: '<p>Keynote at SystemsConf 2025</p>',
    entries: [],
  });

  const switched = switchTemplatePreservingContent(doc, 'res-modern-02', { applySectionOrder: true });
  assert.equal(switched.templateId, 'res-modern-02');
  assert.equal(switched.personal.fullName, 'Jane Doe');
  assert.equal(switched.personal.photo?.dataUrl, 'data:image/jpeg;base64,abc');
  assert.equal(switched.signature?.dataUrl, 'data:image/png;base64,sig');
  assert.ok(switched.sections.some((s) => s.title === 'Keynote Talks'));
});

test('resetDocumentToTemplateDefaults restores styling without erasing content', () => {
  const doc = createDocumentFromTemplate('resume', 'res-corporate-01', { useSampleData: true });
  const originalAccent = doc.design.accentColor;
  doc.personal.fullName = 'Jane Doe';
  doc.design.accentColor = '#FF00AA';
  doc.design.fontSize = 12.5;

  const reset = resetDocumentToTemplateDefaults(doc);
  assert.equal(reset.design.accentColor, originalAccent);
  assert.equal(reset.personal.fullName, 'Jane Doe');
  assert.notEqual(reset.design.fontSize, 12.5);
});
