import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBankFromDisk } from '../fixtures/load-bank.mjs';

const bank = loadBankFromDisk();

test('DATA-01: preserves exact 275 V1 baseline questions and source/category counts', () => {
  assert.equal(bank.v1Baseline.length, 275);
  const bySrc = {};
  const byCat = {};
  for (const q of bank.v1Baseline) {
    bySrc[q.sourceId] = (bySrc[q.sourceId] || 0) + 1;
    byCat[q.skill] = (byCat[q.skill] || 0) + 1;
  }
  assert.deepEqual(bySrc, { school: 123, test1: 40, test2: 40, vocab: 63, extra: 9 });
  assert.deepEqual(byCat, { phonetics: 42, grammar: 58, reading: 72, writing: 24, listening: 16, vocabulary: 63 });
  assert.equal(bank.assets.length, 8);
  assert.equal(bank.words.length, 63);
  assert.equal(bank.groups.length, 22);
});

test('DATA-02: e10-6 accepts both is going (opt2) and are going (opt3); underlines preserved', () => {
  const e106 = bank.byId['e10-6'];
  assert.ok(e106);
  assert.deepEqual([...e106.answerSpec.acceptedOptionIds].sort(), ['e10-6:opt2', 'e10-6:opt3']);

  const e11 = bank.byId['e1-1'];
  assert.ok(e11.options[0].text.includes('<u>o</u>'));
  assert.equal(e11.answerSpec.acceptedOptionIds[0], 'e1-1:opt2');
});

test('DATA-03: fixed exams Test 1 and Test 2 match exact 40q blueprint 8/6/12/8/6', () => {
  for (const examId of ['fixed-test-1', 'fixed-test-2']) {
    const ex = bank.examsById[examId];
    assert.ok(ex);
    assert.equal(ex.orderedQuestionIds.length, 40);
    assert.equal(new Set(ex.orderedQuestionIds).size, 40);
    const counts = {};
    for (const qid of ex.orderedQuestionIds) {
      const q = bank.byId[qid];
      counts[q.skill] = (counts[q.skill] || 0) + 1;
    }
    assert.deepEqual(counts, { listening: 8, phonetics: 6, grammar: 12, reading: 8, writing: 6 });
  }
});

test('DATA-04: Ex.15-3 and Ex.17-18 are excluded from graded pool and stored in pending', () => {
  assert.equal(bank.byId['e15-3'], undefined);
  assert.ok(!bank.allGraded.some((q) => q.sourceId === 'school' && [17, 18].includes(q.exercise)));
  assert.equal(bank.pending.length, 10);
  assert.ok(bank.pending.every((p) => p.examEligible === false && p.status === 'needs_source'));
});
