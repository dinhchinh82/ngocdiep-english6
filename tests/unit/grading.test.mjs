import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBankFromDisk } from '../fixtures/load-bank.mjs';
import { gradeQuestion, gradeSession } from '../../src/domain/grading.js';
import { buildFixedExam } from '../../src/domain/exam-generator.js';
import { createSession } from '../../src/domain/session.js';
import { normalizeAnswer, diffWords } from '../../src/utils/normalize.js';

const bank = loadBankFromDisk();

test('EXAM-03: scoring 34/40=8.5, 40/40=10, 0/40=0, blanks=0, max<=10', () => {
  const ex = buildFixedExam('fixed-test-1', bank);
  assert.ok(ex.ok);

  // 34 correct, 4 incorrect, 2 unanswered
  const s34 = createSession({ mode: 'exam', title: 'T1', items: ex.items });
  ex.items.forEach((it, idx) => {
    const q = bank.byId[it.questionId];
    if (idx < 34) {
      s34.responses[q.id] = q.answerSpec.acceptedOptionIds[0];
    } else if (idx < 38) {
      s34.responses[q.id] = q.options.find((o) => !q.answerSpec.acceptedOptionIds.includes(o.id)).id;
    }
  });
  const g34 = gradeSession(s34, bank);
  assert.equal(g34.correct, 34);
  assert.equal(g34.incorrect, 4);
  assert.equal(g34.unanswered, 2);
  assert.equal(g34.score, 8.5);
  assert.equal(g34.accuracy, Math.round((34 / 38) * 1000) / 10);

  // 40/40
  const s40 = createSession({ mode: 'exam', title: 'T1', items: ex.items });
  for (const it of ex.items) {
    const q = bank.byId[it.questionId];
    s40.responses[q.id] = q.answerSpec.acceptedOptionIds[0];
  }
  const g40 = gradeSession(s40, bank);
  assert.equal(g40.score, 10);
  assert.equal(g40.unanswered, 0);

  // 0/40
  const s0 = createSession({ mode: 'exam', title: 'T1', items: ex.items });
  const g0 = gradeSession(s0, bank);
  assert.equal(g0.score, 0);
  assert.equal(g0.unanswered, 40);
  assert.equal(g0.accuracy, null);
});

test('DATA-02 / grading: e10-6 grades both opt2 (is going) and opt3 (are going) as correct', () => {
  const e106 = bank.byId['e10-6'];
  assert.equal(gradeQuestion(e106, 'e10-6:opt2').status, 'correct');
  assert.equal(gradeQuestion(e106, 'e10-6:opt3').status, 'correct');
  assert.equal(gradeQuestion(e106, 'e10-6:opt0').status, 'incorrect');
  assert.equal(gradeQuestion(e106, null).status, 'unanswered');
  assert.equal(gradeQuestion(e106, 'fake-opt').status, 'invalid');
});

test('WRIT-01: reorder, typed fill, dictation diff, and self_assess not auto-scored', () => {
  const reorder = bank.byId['v2-wr-1'];
  assert.equal(gradeQuestion(reorder, ['t4', 't1', 't3', 't2']).status, 'correct');
  assert.equal(gradeQuestion(reorder, ['t1', 't4', 't3', 't2']).status, 'incorrect');

  const fill = bank.byId['v2-wt-2']; // "mai's pencil case"
  assert.equal(gradeQuestion(fill, "  Mai’s   pencil case. ").status, 'correct');
  assert.equal(gradeQuestion(fill, "Mais pencil case").status, 'incorrect');

  const dict = bank.byId['v2-ld-2'];
  assert.equal(gradeQuestion(dict, 'I ride my bike to school every day.').status, 'correct');
  const d = diffWords('I ride bike to school', 'I ride my bike to school every day');
  assert.ok(d.some((x) => x.word === 'my' && x.status === 'missing'));

  // Vietnamese diacritics preserved
  assert.notEqual(normalizeAnswer('môn học', 'casefold-trim'), normalizeAnswer('mon hoc', 'casefold-trim'));

  // Open writing self-assessment never scores points
  const openW = bank.byId['v2-wo-1'];
  const og = gradeQuestion(openW, { text: 'My best friend is Lan.', checked: [0, 1] });
  assert.equal(og.status, 'self_assess');
  assert.equal(og.pointsEarned, 0);
  assert.equal(og.maxPoints, 0);
});
