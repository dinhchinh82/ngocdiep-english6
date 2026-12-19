import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBankFromDisk } from '../fixtures/load-bank.mjs';
import { buildFixedExam, buildLegacyMixedExam, generateBlueprintExam } from '../../src/domain/exam-generator.js';
import { gradeQuestion } from '../../src/domain/grading.js';

const bank = loadBankFromDisk();

test('EXAM-04: 100 seeds generate valid 40q blueprint exams with intact groups and zero duplicates', () => {
  for (let i = 0; i < 100; i++) {
    const seed = `seed-test-${i}`;
    const gen = generateBlueprintExam({
      blueprintId: 'term1-40q-v1',
      seed,
      shuffleOptions: true,
      audioPolicy: i % 2 === 0 ? 'two-starts' : 'unlimited',
    }, bank);

    assert.equal(gen.ok, true, `Failed on ${seed}: ${gen.error}`);
    assert.equal(gen.items.length, 40);
    assert.equal(gen.totalScore, 10);

    // No duplicate IDs
    const idSet = new Set(gen.items.map((it) => it.questionId));
    assert.equal(idSet.size, 40);

    // Exact blueprint quotas, NEVER vocabulary substituting grammar
    const counts = {};
    for (const it of gen.items) {
      const q = bank.byId[it.questionId];
      assert.equal(q.examEligible, true);
      assert.notEqual(q.skill, 'vocabulary');
      counts[q.skill] = (counts[q.skill] || 0) + 1;
    }
    assert.deepEqual(counts, { listening: 8, phonetics: 6, grammar: 12, reading: 8, writing: 6 });

    // Every selected grouped question has ALL its group siblings included
    for (const it of gen.items) {
      const q = bank.byId[it.questionId];
      if (q.groupId) {
        const grp = bank.groupsById[q.groupId];
        for (const memberId of grp.questionIds) {
          assert.ok(idSet.has(memberId), `Group ${q.groupId} broken in ${seed}: missing ${memberId}`);
        }
      }
    }

    // Shuffled option order still grades the original accepted option ID correctly
    for (const it of gen.items) {
      const q = bank.byId[it.questionId];
      if (it.optionOrder) {
        assert.equal(it.optionOrder.length, q.options.length);
        assert.equal(gradeQuestion(q, q.answerSpec.acceptedOptionIds[0]).status, 'correct');
      }
    }
  }
});

test('EXAM-04: same seed produces identical exam', () => {
  const a = generateBlueprintExam({ seed: 'reproducible-42', shuffleOptions: true }, bank);
  const b = generateBlueprintExam({ seed: 'reproducible-42', shuffleOptions: true }, bank);
  assert.ok(a.ok && b.ok);
  assert.deepEqual(a.items, b.items);
});

test('EXAM-04: shortage pool reports exact missing sections without silently changing quota', () => {
  // School outline alone has 0 listening questions -> must fail honestly
  const res = generateBlueprintExam({ filters: { sourceIds: ['school'] }, seed: 'shortage-1' }, bank);
  assert.equal(res.ok, false);
  assert.ok(res.shortages.some((s) => s.skill === 'listening' && s.available === 0 && s.required === 8));
  assert.ok(res.suggestions.includes('fixed'));
  assert.ok(res.suggestions.includes('mini_test'));
});

test('Legacy Mixed V1 mixes sections across Test 1 and Test 2', () => {
  const mixed = buildLegacyMixedExam(bank, 'mix-1');
  assert.ok(mixed.ok);
  assert.equal(mixed.items.length, 40);
  const sources = new Set(Object.values(mixed.sectionSources));
  assert.equal(sources.size, 2); // guaranteed not all from 1 test
});

test('Fixed exams return exact order', () => {
  const t1 = buildFixedExam('fixed-test-1', bank);
  assert.ok(t1.ok);
  assert.equal(t1.items[0].questionId, 't1-1');
  assert.equal(t1.items[39].questionId, 't1-40');
});
