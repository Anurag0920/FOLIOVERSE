import test from 'node:test';
import assert from 'node:assert/strict';
import { createDocumentFromTemplate } from './documentUtils';
import {
  EmergencyDraftRecord,
  isDocumentDraft,
  isValidDocumentShape,
  nextMonotonicTimestamp,
  reconcileDrafts,
  shouldQueueDraft,
} from './draftRecovery';

test('isValidDocumentShape accepts valid documents and rejects corrupt payloads', () => {
  const doc = createDocumentFromTemplate('resume', 'res-ats-friendly-01', { useSampleData: true });
  assert.equal(isValidDocumentShape(doc), true);
  assert.equal(isValidDocumentShape(null), false);
  assert.equal(isValidDocumentShape({ id: 'bad' }), false);
  assert.equal(isValidDocumentShape({ ...doc, type: 'invalid' }), false);
  assert.equal(isValidDocumentShape({ ...doc, id: '  ' }), false);
  assert.equal(isValidDocumentShape({ ...doc, updatedAt: Number.NaN }), false);
});

test('reconcileDrafts recovers strictly newer drafts without duplicates and never overwrites newer DB versions', () => {
  const base = createDocumentFromTemplate('resume', 'res-ats-friendly-01', { useSampleData: true });
  const dbOlder = { ...base, id: 'doc-1', title: 'Old Saved', updatedAt: 1000 };
  const dbNewer = { ...base, id: 'doc-2', title: 'Newer Saved', updatedAt: 5000 };

  const emergency: Record<string, EmergencyDraftRecord> = {
    'doc-1': {
      documentId: 'doc-1',
      updatedAt: 2000,
      document: { ...dbOlder, title: 'Recovered Edit', updatedAt: 2000 },
    },
    'doc-2': {
      documentId: 'doc-2',
      updatedAt: 3000,
      document: { ...dbNewer, title: 'Stale Emergency', updatedAt: 3000 },
    },
    'doc-3': {
      documentId: 'doc-3',
      updatedAt: 4000,
      document: { ...base, id: 'doc-3', title: 'Crashed Before First Write', updatedAt: 4000 },
    },
  };

  const result = reconcileDrafts([dbOlder, dbNewer], emergency);
  assert.equal(result.mergedDocs.length, 3, 'Must never create duplicate document entries');

  const d1 = result.mergedDocs.find((d) => d.id === 'doc-1');
  const d2 = result.mergedDocs.find((d) => d.id === 'doc-2');
  const d3 = result.mergedDocs.find((d) => d.id === 'doc-3');

  assert.equal(d1?.title, 'Recovered Edit');
  assert.equal(d2?.title, 'Newer Saved');
  assert.equal(d3?.title, 'Crashed Before First Write');
  assert.deepEqual(result.recoveredIds.sort(), ['doc-1', 'doc-3']);
  assert.deepEqual(result.staleEmergencyIds, ['doc-2']);
});

test('reconcileDrafts deduplicates duplicate IDs keeping the newest timestamp', () => {
  const base = createDocumentFromTemplate('cv', 'cv-01', { useSampleData: true });
  const a = { ...base, id: 'same-id', title: 'Older', updatedAt: 100 };
  const b = { ...base, id: 'same-id', title: 'Newer', updatedAt: 200 };
  const result = reconcileDrafts([a, b], {});
  assert.equal(result.mergedDocs.length, 1);
  assert.equal(result.mergedDocs[0].title, 'Newer');
});

test('isDocumentDraft identifies blank, untitled, and short unfinished documents accurately', () => {
  const blankResume = createDocumentFromTemplate('resume', 'res-ats-friendly-01', { useSampleData: false });
  assert.equal(isDocumentDraft(blankResume), true);

  const sampleResume = createDocumentFromTemplate('resume', 'res-ats-friendly-01', {
    useSampleData: true,
    title: 'Jane Doe — Product Designer Resume',
  });
  assert.equal(isDocumentDraft(sampleResume), false);

  const untitledResume = { ...sampleResume, title: 'Untitled Resume' };
  assert.equal(isDocumentDraft(untitledResume), true);

  const shortCover = createDocumentFromTemplate('cover-letter', 'cl-02', {
    useSampleData: false,
    title: 'Draft Letter',
  });
  assert.equal(isDocumentDraft(shortCover), true);

  const sampleCover = createDocumentFromTemplate('cover-letter', 'cl-02', {
    useSampleData: true,
    title: 'Redwood Software — Cover Letter',
  });
  assert.equal(isDocumentDraft(sampleCover), false);
});

test('nextMonotonicTimestamp guarantees strictly increasing versions for rapid same-ms edits', () => {
  assert.equal(nextMonotonicTimestamp(1000, 1000), 1001);
  assert.equal(nextMonotonicTimestamp(1005, 1000), 1006);
  assert.equal(nextMonotonicTimestamp(1000, 2000), 2000);
});

test('shouldQueueDraft prevents older writes from overwriting newer queued drafts', () => {
  const base = createDocumentFromTemplate('resume', 'res-ats-friendly-01', { useSampleData: true });
  const older = { ...base, id: 'd1', title: 'Older', updatedAt: 1000 };
  const newer = { ...base, id: 'd1', title: 'Newer', updatedAt: 1001 };

  assert.equal(shouldQueueDraft(undefined, older), true);
  assert.equal(shouldQueueDraft(older, newer), true);
  assert.equal(shouldQueueDraft(newer, older), false);
});

