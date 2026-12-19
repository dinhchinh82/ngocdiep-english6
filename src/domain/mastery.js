/**
 * Spaced repetition, question/word mastery tracking, and progress analytics.
 */

import { defaultClock } from '../utils/time.js';
import { V1_BASELINE_SOURCES } from './question-bank.js';

export const MINUTE_MS = 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export const SRS_AGAIN_MS = 10 * MINUTE_MS;
export const SRS_HARD_MS = 1 * DAY_MS;
export const SRS_GOOD_DAYS = [1, 3, 7, 14, 30];
export const SRS_EASY_MIN_DAYS = 3;

export function createEmptyQuestionStat() {
  return {
    attempts: 0,
    correctCount: 0,
    incorrectCount: 0,
    unansweredCount: 0,
    consecutiveCorrect: 0,
    distinctCorrectSessions: 0,
    lastResult: null,
    lastAttemptAt: null,
    lastSessionId: null,
    needsReview: false,
    nextReviewAt: null,
  };
}

/**
 * Applies a single graded outcome to questionStats (idempotent per sessionId via lastSessionId guard).
 */
export function applyQuestionOutcome(questionStats, questionId, outcome, sessionId, mode, clock = defaultClock) {
  if (!questionId || !outcome || outcome.status === 'self_assess' || outcome.status === 'invalid') {
    return questionStats;
  }
  const now = clock.now();
  const prev = questionStats[questionId] || createEmptyQuestionStat();

  // Guard: never double-count the same sessionId for the same question
  if (sessionId && prev.appliedSessionIds?.includes(sessionId)) {
    return questionStats;
  }

  const next = {
    ...prev,
    appliedSessionIds: [...(prev.appliedSessionIds || []).slice(-29), ...(sessionId ? [sessionId] : [])],
  };

  if (outcome.status === 'unanswered') {
    next.unansweredCount = (next.unansweredCount || 0) + 1;
    // Do NOT increment attempts or incorrectCount for blank answers
    if (mode === 'exam') {
      next.needsReview = true;
      next.nextReviewAt = Math.min(next.nextReviewAt || Infinity, now + DAY_MS);
    }
    return { ...questionStats, [questionId]: next };
  }

  next.attempts = (next.attempts || 0) + 1;
  next.lastAttemptAt = now;
  const isNewSession = !sessionId || prev.lastSessionId !== sessionId;
  next.lastSessionId = sessionId || prev.lastSessionId;

  if (outcome.status === 'correct') {
    next.correctCount = (next.correctCount || 0) + 1;
    next.consecutiveCorrect = (next.consecutiveCorrect || 0) + 1;
    next.distinctCorrectSessions = isNewSession
      ? (prev.distinctCorrectSessions || 0) + 1
      : (prev.distinctCorrectSessions || 1);
    next.lastResult = 'correct';

    const stepIdx = Math.min(next.consecutiveCorrect - 1, SRS_GOOD_DAYS.length - 1);
    next.nextReviewAt = now + SRS_GOOD_DAYS[Math.max(0, stepIdx)] * DAY_MS;

    // Clear needsReview ONLY after >= 2 consecutive correct in >= 2 distinct sessions
    if (next.consecutiveCorrect >= 2 && next.distinctCorrectSessions >= 2) {
      next.needsReview = false;
    }
  } else if (outcome.status === 'incorrect') {
    next.incorrectCount = (next.incorrectCount || 0) + 1;
    next.consecutiveCorrect = 0;
    next.distinctCorrectSessions = 0;
    next.lastResult = 'incorrect';
    next.needsReview = true;
    next.nextReviewAt = now + DAY_MS;
  }

  return { ...questionStats, [questionId]: next };
}

export function updateQuestionStatsFromSession(questionStats, session, gradingResult, clock = defaultClock) {
  let updated = { ...(questionStats || {}) };
  for (const item of session.items || []) {
    const outcome = gradingResult.itemResults[item.questionId];
    if (!outcome) continue;
    updated = applyQuestionOutcome(updated, item.questionId, outcome, session.sessionId, session.mode, clock);
  }
  return updated;
}

export function createEmptyWordStat() {
  return {
    status: 'new', // new | learning | review | mastered
    attempts: 0,
    correctCount: 0,
    goodStreak: 0,
    intervalMs: 0,
    lastReviewedAt: null,
    nextReviewAt: null,
  };
}

/**
 * Updates vocabulary word mastery with transparent spaced repetition intervals.
 * Ratings: 'again' (10 min), 'hard' (1 day), 'good' (1/3/7/14/30 days), 'easy' (min 3 days or +1 step).
 */
export function updateWordMastery(wordStats, wordId, rating, clock = defaultClock) {
  if (!wordId || !['again', 'hard', 'good', 'easy'].includes(rating)) return wordStats;
  const now = clock.now();
  const prev = wordStats[wordId] || createEmptyWordStat();
  const next = { ...prev, attempts: (prev.attempts || 0) + 1, lastReviewedAt: now };

  if (rating === 'again') {
    next.goodStreak = 0;
    next.intervalMs = SRS_AGAIN_MS;
    next.status = 'learning';
  } else if (rating === 'hard') {
    next.correctCount = (next.correctCount || 0) + 1;
    next.goodStreak = Math.max(0, (prev.goodStreak || 0) - 1);
    next.intervalMs = SRS_HARD_MS;
    next.status = 'review';
  } else if (rating === 'good') {
    next.correctCount = (next.correctCount || 0) + 1;
    next.goodStreak = (prev.goodStreak || 0) + 1;
    const idx = Math.min(next.goodStreak - 1, SRS_GOOD_DAYS.length - 1);
    next.intervalMs = SRS_GOOD_DAYS[idx] * DAY_MS;
    next.status = next.goodStreak >= 3 ? 'mastered' : 'review';
  } else if (rating === 'easy') {
    next.correctCount = (next.correctCount || 0) + 1;
    next.goodStreak = Math.max(1, (prev.goodStreak || 0) + 1);
    const idx = Math.min(next.goodStreak, SRS_GOOD_DAYS.length - 1);
    const days = Math.max(SRS_EASY_MIN_DAYS, SRS_GOOD_DAYS[idx]);
    next.intervalMs = days * DAY_MS;
    next.status = next.goodStreak >= 2 ? 'mastered' : 'review';
  }

  next.nextReviewAt = now + next.intervalMs;
  return { ...wordStats, [wordId]: next };
}

/**
 * Returns question IDs currently needing review, sorted overdue first then most recent errors.
 */
export function getDueQuestionIds(state, bank, clock = defaultClock) {
  const now = clock.now();
  const entries = [];
  const added = new Set();

  for (const [qid, st] of Object.entries(state?.questionStats || {})) {
    if (!bank.byId[qid]) continue;
    const isDue = Boolean((st.nextReviewAt && st.nextReviewAt <= now) || st.needsReview);
    if (!isDue) continue;
    added.add(qid);
    entries.push({
      id: qid,
      overdueMs: st.nextReviewAt ? Math.max(0, now - st.nextReviewAt) : 0,
      wrongFlag: st.needsReview ? 1 : 0,
      lastAttemptAt: st.lastAttemptAt || 0,
    });
  }

  for (const qid of state?.legacyWrongIds || []) {
    if (added.has(qid) || !bank.byId[qid]) continue;
    if (state?.questionStats?.[qid]?.attempts > 0) continue;
    entries.push({ id: qid, overdueMs: 1, wrongFlag: 1, lastAttemptAt: 0 });
  }

  entries.sort((a, b) =>
    (b.wrongFlag - a.wrongFlag) ||
    (b.overdueMs - a.overdueMs) ||
    (b.lastAttemptAt - a.lastAttemptAt)
  );
  return entries.map((e) => e.id);
}

export function getWrongQuestionIds(state, bank) {
  const out = new Set();
  for (const [qid, st] of Object.entries(state?.questionStats || {})) {
    if (!bank.byId[qid]) continue;
    if (st.needsReview || st.lastResult === 'incorrect') out.add(qid);
  }
  for (const qid of state?.legacyWrongIds || []) {
    if (!bank.byId[qid]) continue;
    const st = state?.questionStats?.[qid];
    if (!st || st.attempts === 0) out.add(qid);
  }
  return [...out];
}

export function getDueWordIds(state, bank, clock = defaultClock) {
  const now = clock.now();
  return bank.words
    .filter((w) => {
      const st = state?.wordStats?.[w.id];
      return st && st.nextReviewAt && st.nextReviewAt <= now;
    })
    .sort((a, b) => (state.wordStats[a.id].nextReviewAt || 0) - (state.wordStats[b.id].nextReviewAt || 0))
    .map((w) => w.id);
}

/**
 * Computes honest dashboard analytics without double-counting IDs.
 */
export function computeProgressAnalytics(state, bank, clock = defaultClock) {
  const qStats = state?.questionStats || {};
  const wStats = state?.wordStats || {};

  const seenSet = new Set();
  let totalAttempts = 0;
  let totalCorrect = 0;
  let totalIncorrect = 0;

  for (const qid of state?.legacySeenIds || []) {
    if (bank.byId[qid]) seenSet.add(qid);
  }
  for (const [qid, st] of Object.entries(qStats)) {
    if (!bank.byId[qid]) continue;
    if (st.attempts > 0) seenSet.add(qid);
    totalAttempts += st.attempts || 0;
    totalCorrect += st.correctCount || 0;
    totalIncorrect += st.incorrectCount || 0;
  }

  const v1SeenCount = [...seenSet].filter((id) => V1_BASELINE_SOURCES.has(bank.byId[id]?.sourceId)).length;
  const fullExams = (state?.history || []).filter((h) => h.mode === 'exam' && h.isFullExam !== false);
  const bestExamScore = fullExams.length ? Math.max(...fullExams.map((h) => Number(h.score) || 0)) : null;

  const overallAccuracy = (totalCorrect + totalIncorrect) > 0
    ? Math.round((totalCorrect / (totalCorrect + totalIncorrect)) * 1000) / 10
    : null;

  const learnedWords = Object.values(wStats).filter((s) => s.status === 'review' || s.status === 'mastered').length;
  const masteredWords = Object.values(wStats).filter((s) => s.status === 'mastered').length;
  const dueWords = getDueWordIds(state, bank, clock).length;
  const dueQuestions = getDueQuestionIds(state, bank, clock).length;
  const wrongQuestions = getWrongQuestionIds(state, bank).length;

  // Per-unit analytics
  const unitStats = bank.units.map((u) => {
    const unitQs = bank.allGraded.filter((q) => (q.unitIds || []).includes(u.id));
    let seen = 0;
    let attempts = 0;
    let correct = 0;
    let incorrect = 0;
    for (const q of unitQs) {
      if (seenSet.has(q.id)) seen++;
      const st = qStats[q.id];
      if (st) {
        attempts += st.attempts || 0;
        correct += st.correctCount || 0;
        incorrect += st.incorrectCount || 0;
      }
    }
    const accuracy = (correct + incorrect) > 0 ? Math.round((correct / (correct + incorrect)) * 1000) / 10 : null;
    const unitWords = bank.words.filter((w) => (w.unitIds || []).includes(u.id));
    const unitWordsMastered = unitWords.filter((w) => wStats[w.id]?.status === 'mastered').length;
    return {
      unitId: u.id,
      title: u.title,
      titleVi: u.titleVi,
      totalQuestions: unitQs.length,
      seen,
      attempts,
      accuracy,
      totalWords: unitWords.length,
      masteredWords: unitWordsMastered,
    };
  });

  // Per-grammar analytics (flag weak when attempts >= 5 && accuracy < 70%)
  const grammarStats = bank.topics.grammarTopics.map((g) => {
    const gQs = bank.allGraded.filter((q) => (q.grammarIds || []).includes(g.id));
    let attempts = 0;
    let correct = 0;
    let incorrect = 0;
    for (const q of gQs) {
      const st = qStats[q.id];
      if (st) {
        attempts += st.attempts || 0;
        correct += st.correctCount || 0;
        incorrect += st.incorrectCount || 0;
      }
    }
    const accuracy = (correct + incorrect) > 0 ? Math.round((correct / (correct + incorrect)) * 1000) / 10 : null;
    return {
      grammarId: g.id,
      title: g.title,
      titleVi: g.titleVi,
      questionCount: gQs.length,
      attempts,
      correct,
      incorrect,
      accuracy,
      isWeak: attempts >= 5 && accuracy !== null && accuracy < 70,
    };
  });

  // Per-skill analytics
  const skills = ['listening', 'phonetics', 'grammar', 'reading', 'writing', 'vocabulary'];
  const skillStats = skills.map((skill) => {
    const sQs = bank.allGraded.filter((q) => q.skill === skill);
    let seen = 0;
    let attempts = 0;
    let correct = 0;
    let incorrect = 0;
    for (const q of sQs) {
      if (seenSet.has(q.id)) seen++;
      const st = qStats[q.id];
      if (st) {
        attempts += st.attempts || 0;
        correct += st.correctCount || 0;
        incorrect += st.incorrectCount || 0;
      }
    }
    const accuracy = (correct + incorrect) > 0 ? Math.round((correct / (correct + incorrect)) * 1000) / 10 : null;
    return { skill, total: sQs.length, seen, attempts, accuracy };
  });

  return {
    uniqueSeen: seenSet.size,
    v1SeenCount,
    v1Total: bank.v1Baseline.length,
    totalGraded: bank.allGraded.length,
    totalAttempts,
    overallAccuracy,
    bestExamScore,
    examCount: fullExams.length,
    totalSubmissions: (state?.history || []).length,
    learnedWords,
    masteredWords,
    totalWords: bank.words.length,
    dueWords,
    dueQuestions,
    wrongQuestions,
    unitStats,
    grammarStats,
    weakGrammar: grammarStats.filter((g) => g.isWeak && g.grammarId !== 'vocab-dialogue'),
    skillStats,
    scoreTrend: fullExams.slice(0, 12).reverse().map((h) => ({
      sessionId: h.sessionId,
      title: h.title,
      date: h.date,
      score: Number(h.score) || 0,
    })),
  };
}
