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
  assert.equal(bank.assets.length, 20);
  for (const id of ['sign1.png', 'sign2.png', 'sign4.png', 'hours.png', 't1-1.mp3', 't1-2.mp3', 't2-1.mp3', 't2-2.mp3']) {
    assert.ok(bank.assetsById[id], `Missing V1 baseline asset ${id}`);
  }
  assert.equal(bank.words.length, 63);
  assert.equal(bank.groups.length, 46);
});

test('DATA-02: e10-6 accepts both is going (opt2) and are going (opt3); underlines preserved', () => {
  const e106 = bank.byId['e10-6'];
  assert.ok(e106);
  assert.deepEqual([...e106.answerSpec.acceptedOptionIds].sort(), ['e10-6:opt2', 'e10-6:opt3']);

  const e11 = bank.byId['e1-1'];
  assert.ok(e11.options[0].text.includes('<u>o</u>'));
  assert.equal(e11.answerSpec.acceptedOptionIds[0], 'e1-1:opt2');
});

test('DATA-03: all 8 fixed exams (Tests 1-8) match exact 40q blueprint 8/6/12/8/6 with progressive difficulty', () => {
  const expectedApplied = {
    'fixed-test-3': 14, // 35% (+10% difficulty tier)
    'fixed-test-4': 14, // 35% (+10% difficulty tier)
    'fixed-test-5': 18, // 45% (+20% difficulty tier)
    'fixed-test-6': 18, // 45% (+20% difficulty tier)
    'fixed-test-7': 14, // 35% (+10% difficulty tier matching Tests 3–4)
    'fixed-test-8': 14, // 35% (+10% difficulty tier matching Tests 3–4)
  };
  for (const examId of ['fixed-test-1', 'fixed-test-2', 'fixed-test-3', 'fixed-test-4', 'fixed-test-5', 'fixed-test-6', 'fixed-test-7', 'fixed-test-8']) {
    const ex = bank.examsById[examId];
    assert.ok(ex, `Missing exam ${examId}`);
    assert.equal(ex.orderedQuestionIds.length, 40);
    assert.equal(new Set(ex.orderedQuestionIds).size, 40);
    const counts = {};
    let applied = 0;
    for (const qid of ex.orderedQuestionIds) {
      const q = bank.byId[qid];
      assert.ok(q, `Missing question ${qid} in ${examId}`);
      counts[q.skill] = (counts[q.skill] || 0) + 1;
      if (q.skill === 'listening') {
        assert.ok(bank.resolveAudio(q), `Missing audio asset for listening question ${qid}`);
      }
      if (q.difficulty === 'medium' || q.difficulty === 'advanced') applied++;
    }
    assert.deepEqual(counts, { listening: 8, phonetics: 6, grammar: 12, reading: 8, writing: 6 });
    if (expectedApplied[examId] !== undefined) {
      assert.equal(applied, expectedApplied[examId], `Unexpected applied difficulty count on ${examId}`);
    }
  }
});

test('DATA-04: Ex.15-3 and Ex.17-18 are excluded from graded pool and stored in pending', () => {
  assert.equal(bank.byId['e15-3'], undefined);
  assert.ok(!bank.allGraded.some((q) => q.sourceId === 'school' && [17, 18].includes(q.exercise)));
  assert.equal(bank.pending.length, 10);
  assert.ok(bank.pending.every((p) => p.examEligible === false && p.status === 'needs_source'));
});
