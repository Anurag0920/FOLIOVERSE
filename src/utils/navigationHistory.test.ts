import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialNavHistory,
  getFallbackRoute,
  MAX_NAV_HISTORY,
  pushNavHistory,
  resolveBackAction,
  syncNavHistoryOnHashChange,
} from './navigationHistory.ts';

test('getFallbackRoute returns sensible parent pages for every route', () => {
  assert.deepEqual(getFallbackRoute({ page: 'editor', documentId: 'abc' }), { page: 'documents' });
  assert.deepEqual(getFallbackRoute({ page: 'templates' }), { page: 'home' });
  assert.deepEqual(getFallbackRoute({ page: 'resume-builder' }), { page: 'home' });
  assert.deepEqual(getFallbackRoute({ page: 'cv-builder' }), { page: 'home' });
  assert.deepEqual(getFallbackRoute({ page: 'cover-letter-builder' }), { page: 'home' });
  assert.deepEqual(getFallbackRoute({ page: 'documents' }), { page: 'home' });
  assert.deepEqual(getFallbackRoute({ page: 'help' }), { page: 'home' });
  assert.deepEqual(getFallbackRoute({ page: 'about' }), { page: 'home' });
  assert.deepEqual(getFallbackRoute({ page: 'settings' }), { page: 'home' });
  assert.deepEqual(getFallbackRoute({ page: 'not-found', path: '/foo' }), { page: 'home' });
});

test('pushNavHistory deduplicates identical routes and caps stack length', () => {
  let state = createInitialNavHistory();
  state = pushNavHistory(state, { page: 'home' }, { page: 'home' });
  assert.equal(state.depth, 0);
  assert.equal(state.stack.length, 0);

  state = pushNavHistory(state, { page: 'home' }, { page: 'templates' });
  assert.equal(state.depth, 1);
  assert.deepEqual(state.stack, [{ page: 'home' }]);

  for (let i = 0; i < MAX_NAV_HISTORY + 10; i++) {
    state = pushNavHistory(
      state,
      { page: 'editor', documentId: `doc-${i}` },
      { page: 'editor', documentId: `doc-${i + 1}` }
    );
  }
  assert.equal(state.stack.length, MAX_NAV_HISTORY);
});

test('resolveBackAction uses history.back when previous in-app page exists and fallback on deep links', () => {
  // Deep link: no history
  const empty = createInitialNavHistory();
  assert.deepEqual(
    resolveBackAction(empty, { page: 'editor', documentId: 'd1' }),
    { type: 'fallback', target: { page: 'documents' } }
  );
  assert.deepEqual(
    resolveBackAction(empty, { page: 'templates' }),
    { type: 'fallback', target: { page: 'home' } }
  );

  // Explicit fallback loop guard
  assert.deepEqual(
    resolveBackAction(empty, { page: 'documents' }, { page: 'documents' }),
    { type: 'fallback', target: { page: 'home' } }
  );

  // Normal in-app journey: Home -> Templates -> Editor -> Back
  let state = createInitialNavHistory();
  state = pushNavHistory(state, { page: 'home' }, { page: 'templates' });
  state = pushNavHistory(state, { page: 'templates' }, { page: 'editor', documentId: 'd1' });
  assert.deepEqual(
    resolveBackAction(state, { page: 'editor', documentId: 'd1' }, { page: 'documents' }),
    { type: 'history-back' }
  );
});

test('syncNavHistoryOnHashChange pops stack on Back and tracks Forward/jumps accurately', () => {
  let state = createInitialNavHistory();
  state = pushNavHistory(state, { page: 'home' }, { page: 'help' });
  state = pushNavHistory(state, { page: 'help' }, { page: 'about' });
  assert.equal(state.depth, 2);

  // Browser Back from About -> Help
  state = syncNavHistoryOnHashChange(state, { page: 'about' }, { page: 'help' });
  assert.equal(state.depth, 1);
  assert.deepEqual(state.stack, [{ page: 'home' }]);

  // Browser Forward from Help -> About
  state = syncNavHistoryOnHashChange(state, { page: 'help' }, { page: 'about' });
  assert.equal(state.depth, 2);
  assert.deepEqual(state.stack, [{ page: 'home' }, { page: 'help' }]);

  // Browser Back to Home step by step
  state = syncNavHistoryOnHashChange(state, { page: 'about' }, { page: 'help' });
  state = syncNavHistoryOnHashChange(state, { page: 'help' }, { page: 'home' });
  assert.equal(state.depth, 0);
  assert.equal(state.stack.length, 0);
});
