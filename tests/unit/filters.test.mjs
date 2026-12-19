import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBankFromDisk } from '../fixtures/load-bank.mjs';
import { filterQuestions, selectPracticeQuestions } from '../../src/domain/filters.js';
import { createEmptyStateV2 } from '../../src/storage/migration.js';
import { createRng } from '../../src/utils/rng.js';

const bank = loadBankFromDisk();

test('FIL-01: AND across dimensions, OR within dimension, all ignores filter', () => {
  const state = createEmptyStateV2();
  state.legacySeenIds = ['e1-1', 'e3-1'];
  state.legacyWrongIds = ['e3-1'];

  // OR within unitIds
  const u12 = filterQuestions(bank.v1Baseline, { skill: 'vocabulary', unitIds: ['u1', 'u2'] }, state);
  assert.equal(u12.length, 20);

  // AND across skill + grammarId
  const g1 = filterQuestions(bank.v1Baseline, { skill: 'grammar', grammarIds: ['g1'] }, state);
  assert.ok(g1.length > 0);
  assert.ok(g1.every((q) => q.skill === 'grammar' && q.grammarIds.includes('g1')));

  // Status filter: wrong
  const wrongOnly = filterQuestions(bank.v1Baseline, { status: 'wrong' }, state);
  assert.deepEqual(wrongOnly.map((q) => q.id), ['e3-1']);

  // Status filter: unseen
  const unseen = filterQuestions(bank.v1Baseline, { status: 'unseen' }, state);
  assert.equal(unseen.length, 273);

  // 'all' ignores dimension
  const all = filterQuestions(bank.v1Baseline, { skill: 'all', unitId: 'all', sourceId: 'all' }, state);
  assert.equal(all.length, 275);
});

test('FIL-02: small pool reduces count with notice, empty pool returns 0, no duplicates', () => {
  const tiny = filterQuestions(bank.v1Baseline, { skill: 'phonetics', sourceId: 'test1' }); // 6 items
  const sel = selectPracticeQuestions(tiny, { limit: 20, randomize: true, preserveGroups: false }, bank, createRng('f1'));
  assert.equal(sel.actual, 6);
  assert.equal(sel.reduced, true);
  assert.ok(sel.notice && sel.notice.includes('6'));
  assert.equal(new Set(sel.questions.map((q) => q.id)).size, 6);

  const empty = selectPracticeQuestions([], { limit: 10 }, bank);
  assert.equal(empty.actual, 0);
  assert.equal(empty.questions.length, 0);
});
