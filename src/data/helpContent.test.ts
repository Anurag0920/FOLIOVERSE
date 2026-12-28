import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FAQ_ITEMS,
  HELP_CATEGORIES,
  STEP_GUIDES,
  filterFaqItems,
} from './helpContent';

test('helpContent includes all 35 mandatory FAQs with unique IDs and valid categories', () => {
  assert.equal(FAQ_ITEMS.length, 35);
  const ids = new Set(FAQ_ITEMS.map((i) => i.id));
  assert.equal(ids.size, 35);
  const numbers = FAQ_ITEMS.map((i) => i.number);
  for (let n = 1; n <= 35; n++) {
    assert.ok(numbers.includes(`Q${n}`), `Missing Q${n}`);
  }
  const catSet = new Set(HELP_CATEGORIES);
  for (const item of FAQ_ITEMS) {
    assert.ok(catSet.has(item.category), `Unknown category: ${item.category}`);
    assert.ok(item.answers.length > 0, `${item.number} has no answer text`);
  }
});

test('all 11 requested help categories and 11 step-by-step guides exist', () => {
  assert.equal(HELP_CATEGORIES.length, 11);
  assert.equal(STEP_GUIDES.length, 11);
  for (const guide of STEP_GUIDES) {
    assert.ok(guide.steps.length >= 4, `Guide ${guide.id} should have concise numbered steps`);
  }
});

test('filterFaqItems matches questions, answer body text, and category filters accurately', () => {
  const byCategory = filterFaqItems(FAQ_ITEMS, '', 'Cover Letter Studio');
  assert.equal(byCategory.length, 3);
  assert.ok(byCategory.every((i) => i.category === 'Cover Letter Studio'));

  const byAnswerTerm = filterFaqItems(FAQ_ITEMS, 'WinAnsi', 'All');
  assert.ok(byAnswerTerm.some((i) => i.number === 'Q25'));

  const byCombined = filterFaqItems(FAQ_ITEMS, 'Copy Sender Info', 'Cover Letter Studio');
  assert.equal(byCombined.length, 1);
  assert.equal(byCombined[0].number, 'Q12');

  const noResults = filterFaqItems(FAQ_ITEMS, 'zzzz_nonexistent_term_999', 'All');
  assert.equal(noResults.length, 0);
});

test('helpContent does not contain fake repository URLs or hosting claims', () => {
  const serialized = JSON.stringify({ FAQ_ITEMS, STEP_GUIDES }).toLowerCase();
  assert.ok(!serialized.includes('github.com/folioverse'));
  assert.ok(!serialized.includes('vercel'));
  assert.ok(!serialized.includes('netlify'));
});
