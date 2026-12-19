/**
 * Versioned V1 -> V2 state migration.
 * Strictly preserves raw V1 localStorage key (`chip-english6-v1`) untouched for rollback.
 */

import { defaultClock } from '../utils/time.js';
import { isSessionExpired, submitSession } from '../domain/session.js';

export const V1_STORAGE_KEY = 'chip-english6-v1';
export const V2_STORAGE_KEY = 'chip-english6-v2';
export const V2_PREIMPORT_BACKUP_KEY = 'chip-english6-v2-preimport';

export function createEmptyStateV2(contentVersion = '2.0.0') {
  return {
    schemaVersion: 2,
    contentVersion,
    migratedFrom: null,
    migratedAt: null,
    settings: {
      displayName: 'Chíp',
      defaultAudioRate: 1,
      enableTts: true,
      defaultExamAudioPolicy: 'unlimited',
    },
    activeSession: null,
    history: [],
    questionStats: {},
    wordStats: {},
    legacySeenIds: [],
    legacyWrongIds: [],
    submittedSessionIds: [],
  };
}

function mapV1IndexToOptionId(q, idx) {
  if (!q || !Number.isInteger(idx) || idx < 0 || idx >= (q.options || []).length) return null;
  return q.options[idx].id;
}

function convertV1Session(v1Sess, bank, suffix = 'active') {
  if (!v1Sess || !Array.isArray(v1Sess.ids) || !v1Sess.ids.length) return null;
  const validIds = v1Sess.ids.filter((id) => Boolean(bank.byId[id]));
  if (!validIds.length) return null;

  const items = validIds.map((id) => ({
    questionId: id,
    revision: bank.byId[id].revision || 1,
    optionOrder: null,
    sectionSkill: bank.byId[id].skill,
  }));

  const responses = {};
  for (const [qid, ansIdx] of Object.entries(v1Sess.answers || {})) {
    const q = bank.byId[qid];
    const optId = mapV1IndexToOptionId(q, ansIdx);
    if (optId) responses[qid] = optId;
  }

  const marks = Object.keys(v1Sess.marks || {}).filter((qid) => v1Sess.marks[qid] && bank.byId[qid]);
  const startedAt = Number(v1Sess.started) || Date.now();
  const deadlineAt = v1Sess.deadline ? Number(v1Sess.deadline) : null;
  const cursor = Math.max(0, Math.min(items.length - 1, Number(v1Sess.index) || 0));

  return {
    sessionId: `v1-${suffix}-${startedAt}`,
    mode: v1Sess.mode === 'exam' ? 'exam' : 'practice',
    isFullExam: v1Sess.mode === 'exam' && items.length === 40,
    blueprintId: v1Sess.mode === 'exam' && items.length === 40 ? 'term1-40q-v1' : null,
    title: String(v1Sess.title || 'Bài từ V1'),
    curriculumId: 'english6-term1',
    config: { migratedFromV1: true, audioPolicy: 'unlimited' },
    items,
    responses,
    marks,
    cursor,
    startedAt,
    deadlineAt,
    status: 'in_progress',
    mediaState: {},
    seed: null,
  };
}

function convertV1HistoryEntry(r, idx, bank) {
  if (!r || !Array.isArray(r.ids) || !r.ids.length) return null;
  const items = r.ids.filter((id) => Boolean(bank.byId[id])).map((id) => ({
    questionId: id,
    revision: bank.byId[id].revision || 1,
    optionOrder: null,
    sectionSkill: bank.byId[id].skill,
  }));
  if (!items.length) return null;

  const responses = {};
  for (const [qid, ansIdx] of Object.entries(r.answers || {})) {
    const q = bank.byId[qid];
    const optId = mapV1IndexToOptionId(q, ansIdx);
    if (optId) responses[qid] = optId;
  }

  const startedAt = Number(r.started) || Number(r.date) || Date.now();
  const date = Number(r.date) || startedAt;
  const marks = Object.keys(r.marks || {}).filter((qid) => r.marks[qid] && bank.byId[qid]);
  const sessionId = `v1-hist-${date}-${idx}`;

  const bySkill = {};
  for (const [cat, val] of Object.entries(r.breakdown || {})) {
    bySkill[cat] = {
      correct: Number(val?.correct) || 0,
      incorrect: Math.max(0, (Number(val?.total) || 0) - (Number(val?.correct) || 0)),
      unanswered: 0,
      total: Number(val?.total) || 0,
      pointsEarned: (Number(val?.correct) || 0) * 0.25,
      maxPoints: (Number(val?.total) || 0) * 0.25,
    };
  }

  return {
    sessionId,
    mode: r.mode === 'exam' ? 'exam' : 'practice',
    isFullExam: r.mode === 'exam' && items.length === 40,
    blueprintId: r.mode === 'exam' && items.length === 40 ? 'term1-40q-v1' : null,
    title: String(r.title || 'Bài từ V1'),
    curriculumId: 'english6-term1',
    config: { migratedFromV1: true },
    seed: null,
    items,
    responses,
    marks,
    startedAt,
    deadlineAt: r.deadline ? Number(r.deadline) : null,
    date,
    seconds: Number(r.seconds) || 0,
    autoSubmitted: false,
    interrupted: false,
    status: 'submitted',
    correct: Number(r.correct) || 0,
    incorrect: Math.max(0, items.length - (Number(r.correct) || 0) - (Number(r.missing) || 0)),
    missing: Number(r.missing) || 0,
    selfAssessed: 0,
    gradedTotal: items.length,
    pointsEarned: (Number(r.correct) || 0) * 0.25,
    maxPoints: items.length * 0.25,
    score: Number(r.score) || 0,
    accuracy: null,
    completion: items.length ? Math.round(((items.length - (Number(r.missing) || 0)) / items.length) * 1000) / 10 : 0,
    breakdown: { bySkill, byUnit: {}, byGrammar: {} },
    partialLegacyStats: true,
  };
}

/**
 * Pure V1 -> V2 migration.
 * Never fabricates attempts/correctCount/mastery not present in V1.
 * If migrated active exam is already expired, auto-submits it ONCE preserving original deadline.
 */
export function migrateV1State(v1RawString, bank, clock = defaultClock) {
  let parsed;
  try {
    parsed = typeof v1RawString === 'string' ? JSON.parse(v1RawString) : v1RawString;
  } catch (err) {
    return {
      ok: false,
      error: `Dữ liệu V1 bị lỗi định dạng JSON: ${err.message}`,
      rawBackup: typeof v1RawString === 'string' ? v1RawString : null,
    };
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.history) || typeof parsed.wrong !== 'object' || typeof parsed.seen !== 'object') {
    return {
      ok: false,
      error: 'Cấu trúc dữ liệu V1 không hợp lệ (thiếu history, wrong hoặc seen).',
      rawBackup: typeof v1RawString === 'string' ? v1RawString : JSON.stringify(parsed),
    };
  }

  const next = createEmptyStateV2(bank.contentVersion);
  next.migratedFrom = V1_STORAGE_KEY;
  next.migratedAt = clock.now();

  next.legacySeenIds = Object.keys(parsed.seen || {}).filter((id) => Boolean(parsed.seen[id]) && Boolean(bank.byId[id]));
  next.legacyWrongIds = Object.keys(parsed.wrong || {}).filter((id) => Boolean(parsed.wrong[id]) && Boolean(bank.byId[id]));

  const history = [];
  const submittedIds = [];
  for (let i = 0; i < parsed.history.length; i++) {
    const conv = convertV1HistoryEntry(parsed.history[i], i, bank);
    if (conv) {
      history.push(conv);
      submittedIds.push(conv.sessionId);
    }
  }
  next.history = history;
  next.submittedSessionIds = submittedIds;

  const warnings = [];
  let autoSubmittedResult = null;

  if (parsed.session) {
    const convSess = convertV1Session(parsed.session, bank, 'active');
    if (convSess) {
      const droppedCount = (parsed.session.ids || []).length - convSess.items.length;
      if (droppedCount > 0) {
        warnings.push(`Có ${droppedCount} câu trong bài đang làm V1 không tìm thấy trong ngân hàng.`);
      }
      next.activeSession = convSess;
      if (isSessionExpired(convSess, clock)) {
        const sub = submitSession(next, bank, { auto: true }, clock);
        autoSubmittedResult = sub.result;
        warnings.push(`Bài thi đang làm từ V1 (“${convSess.title}”) đã hết hạn và được tự động nộp một lần theo deadline gốc.`);
        return {
          ok: true,
          state: sub.state,
          autoSubmittedResult,
          warnings,
        };
      }
    } else {
      warnings.push('Không thể khôi phục bài đang làm từ V1 vì thiếu ID câu hỏi hợp lệ.');
    }
  }

  return {
    ok: true,
    state: next,
    autoSubmittedResult,
    warnings,
  };
}
