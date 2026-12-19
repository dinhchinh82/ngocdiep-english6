import test from 'node:test';
import assert from 'node:assert/strict';
import { createFakeClock } from '../fixtures/load-bank.mjs';
import { applyQuestionOutcome, updateWordMastery, DAY_MS, SRS_AGAIN_MS, SRS_HARD_MS } from '../../src/domain/mastery.js';

test('REV-02: wrong sets needsReview; requires 2 consecutive correct in 2 distinct sessions to clear', () => {
  const clock = createFakeClock(1000000000);
  let stats = {};

  // Wrong in session 1
  stats = applyQuestionOutcome(stats, 'e3-1', { status: 'incorrect' }, 's1', 'practice', clock);
  assert.equal(stats['e3-1'].needsReview, true);
  assert.equal(stats['e3-1'].consecutiveCorrect, 0);
  assert.equal(stats['e3-1'].nextReviewAt, clock.now() + DAY_MS);

  // Correct once in session 2 -> still needsReview
  clock.advance(DAY_MS);
  stats = applyQuestionOutcome(stats, 'e3-1', { status: 'correct' }, 's2', 'practice', clock);
  assert.equal(stats['e3-1'].needsReview, true);
  assert.equal(stats['e3-1'].consecutiveCorrect, 1);
  assert.equal(stats['e3-1'].distinctCorrectSessions, 1);

  // Duplicate call with same sessionId s2 -> idempotent, no increment
  stats = applyQuestionOutcome(stats, 'e3-1', { status: 'correct' }, 's2', 'practice', clock);
  assert.equal(stats['e3-1'].attempts, 2);

  // Correct again in session 3 -> cleared!
  clock.advance(DAY_MS);
  stats = applyQuestionOutcome(stats, 'e3-1', { status: 'correct' }, 's3', 'practice', clock);
  assert.equal(stats['e3-1'].needsReview, false);
  assert.equal(stats['e3-1'].consecutiveCorrect, 2);
  assert.equal(stats['e3-1'].distinctCorrectSessions, 2);

  // Blank in exam does NOT increment incorrectCount or attempts
  stats = applyQuestionOutcome(stats, 'e3-2', { status: 'unanswered' }, 's4', 'exam', clock);
  assert.equal(stats['e3-2'].attempts, 0);
  assert.equal(stats['e3-2'].incorrectCount, 0);
  assert.equal(stats['e3-2'].unansweredCount, 1);
  assert.equal(stats['e3-2'].needsReview, true);
});

test('VOC-01: SRS intervals match Again (10m), Hard (1d), Good (1/3/7/14/30d), Easy (>=3d)', () => {
  const clock = createFakeClock(2000000000);
  let ws = {};

  ws = updateWordMastery(ws, 'w-u1-1', 'again', clock);
  assert.equal(ws['w-u1-1'].intervalMs, SRS_AGAIN_MS);
  assert.equal(ws['w-u1-1'].status, 'learning');

  ws = updateWordMastery(ws, 'w-u1-1', 'good', clock); // streak 1 -> 1d
  assert.equal(ws['w-u1-1'].intervalMs, 1 * DAY_MS);
  ws = updateWordMastery(ws, 'w-u1-1', 'good', clock); // streak 2 -> 3d
  assert.equal(ws['w-u1-1'].intervalMs, 3 * DAY_MS);
  ws = updateWordMastery(ws, 'w-u1-1', 'good', clock); // streak 3 -> 7d (mastered)
  assert.equal(ws['w-u1-1'].intervalMs, 7 * DAY_MS);
  assert.equal(ws['w-u1-1'].status, 'mastered');

  ws = updateWordMastery(ws, 'w-u1-1', 'hard', clock);
  assert.equal(ws['w-u1-1'].intervalMs, SRS_HARD_MS);

  ws = updateWordMastery(ws, 'w-u1-2', 'easy', clock);
  assert.ok(ws['w-u1-2'].intervalMs >= 3 * DAY_MS);
});
