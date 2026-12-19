import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBankFromDisk, createFakeClock } from '../fixtures/load-bank.mjs';
import { createEmptyStateV2 } from '../../src/storage/migration.js';
import { createSession, recordAnswer, isItemAnswered, isPracticeQuestionLocked, isSessionExpired, getRemainingSeconds, submitSession } from '../../src/domain/session.js';
import { buildFixedExam } from '../../src/domain/exam-generator.js';

const bank = loadBankFromDisk();

test('PRA-01: practice mode locks answer after grading and updates stats once', () => {
  const clock = createFakeClock(1000000);
  let state = createEmptyStateV2();
  const q = bank.byId['e3-1'];
  state.activeSession = createSession({
    mode: 'practice',
    title: 'Practice',
    items: [{ questionId: q.id }],
  }, clock);

  const first = recordAnswer(state, q.id, q.answerSpec.acceptedOptionIds[0], bank, clock);
  assert.equal(first.changed, true);
  assert.equal(first.outcome.status, 'correct');
  assert.equal(first.state.questionStats[q.id].attempts, 1);

  // Attempting to change locked practice answer is ignored
  const wrongOpt = q.options.find((o) => !q.answerSpec.acceptedOptionIds.includes(o.id)).id;
  const second = recordAnswer(first.state, q.id, wrongOpt, bank, clock);
  assert.equal(second.changed, false);
  assert.equal(second.locked, true);
  assert.equal(second.state.questionStats[q.id].attempts, 1);
});

test('EXAM-01 & EXAM-05: exam allows changing answers, uses absolute deadline, and submit is idempotent', () => {
  const clock = createFakeClock(1790000000000);
  const ex = buildFixedExam('fixed-test-1', bank);
  let state = createEmptyStateV2();
  state.activeSession = createSession({
    mode: 'exam',
    title: ex.title,
    items: ex.items,
    durationSeconds: 3600,
  }, clock);

  const q = bank.byId['t1-1'];
  const wrongOpt = q.options.find((o) => !q.answerSpec.acceptedOptionIds.includes(o.id)).id;
  const rightOpt = q.answerSpec.acceptedOptionIds[0];

  // Pick wrong then change to right (allowed in exam mode, no stats updated yet)
  let r = recordAnswer(state, q.id, wrongOpt, bank, clock);
  assert.equal(r.changed, true);
  assert.equal(r.state.questionStats[q.id], undefined);
  r = recordAnswer(r.state, q.id, rightOpt, bank, clock);
  assert.equal(r.changed, true);
  assert.equal(r.state.activeSession.responses[q.id], rightOpt);

  // Advance 59 minutes -> not expired, 60s left
  clock.advance(59 * 60 * 1000);
  assert.equal(isSessionExpired(r.state.activeSession, clock), false);
  assert.equal(getRemainingSeconds(r.state.activeSession, clock), 60);

  // Advance past deadline -> expired, cannot record new answer
  clock.advance(61 * 1000);
  assert.equal(isSessionExpired(r.state.activeSession, clock), true);
  const late = recordAnswer(r.state, 't1-2', bank.byId['t1-2'].answerSpec.acceptedOptionIds[0], bank, clock);
  assert.equal(late.expired, true);

  // Double-submit idempotency (timer race + double click)
  const sub1 = submitSession(r.state, bank, { auto: true }, clock);
  assert.equal(sub1.alreadySubmitted, false);
  assert.equal(sub1.state.history.length, 1);
  assert.equal(sub1.result.autoSubmitted, true);

  const sub2 = submitSession(sub1.state, bank, { auto: false }, clock);
  assert.equal(sub2.alreadySubmitted, true);
  assert.equal(sub2.state.history.length, 1);

  // Re-submitting with stale reference holding activeSession also blocked via submittedSessionIds
  const staleState = { ...sub1.state, activeSession: r.state.activeSession };
  const sub3 = submitSession(staleState, bank, { auto: false }, clock);
  assert.equal(sub3.alreadySubmitted, true);
  assert.equal(sub3.state.history.length, 1);
});

test('WRIT-01 / PRA-01: reorder practice draft does not lock until submitted via recordAnswer', () => {
  const clock = createFakeClock(2000000);
  const q = bank.byId['v2-wr-1'];
  assert.equal(q.kind, 'reorder');

  let state = createEmptyStateV2();
  state.activeSession = createSession({
    mode: 'practice',
    title: 'Ôn lỗi viết',
    items: [{ questionId: q.id }],
  }, clock);

  // Partial draft stored in responses must NOT lock or mark answered
  const draftState = {
    ...state,
    activeSession: {
      ...state.activeSession,
      responses: { [q.id]: ['t4'] },
    },
  };
  assert.equal(isPracticeQuestionLocked(draftState.activeSession, q), false);
  assert.equal(isItemAnswered(draftState.activeSession, q), false);

  // Submitting full sequence via recordAnswer grades, updates stats, and locks
  const submitted = recordAnswer(draftState, q.id, ['t4', 't1', 't3', 't2'], bank, clock);
  assert.equal(submitted.changed, true);
  assert.equal(submitted.locked, false);
  assert.equal(submitted.outcome.status, 'correct');
  assert.equal(isPracticeQuestionLocked(submitted.state.activeSession, q), true);
  assert.equal(isItemAnswered(submitted.state.activeSession, q), true);
  assert.equal(submitted.state.questionStats[q.id].attempts, 1);

  // Subsequent recordAnswer is locked
  const second = recordAnswer(submitted.state, q.id, ['t1', 't2', 't3', 't4'], bank, clock);
  assert.equal(second.changed, false);
  assert.equal(second.locked, true);
  assert.equal(second.state.questionStats[q.id].attempts, 1);
});
