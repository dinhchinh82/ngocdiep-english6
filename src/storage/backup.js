/**
 * Safe backup export (V2 JSON + Parent CSV) and validated V1/V2 JSON import.
 */

import { stripHtml } from '../utils/sanitize.js';
import { defaultClock, formatLocalDateTime } from '../utils/time.js';
import { migrateV1State, createEmptyStateV2 } from './migration.js';

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024; // 5 MB limit

function sanitizePlainText(val, maxLen = 200) {
  return stripHtml(String(val ?? '')).slice(0, maxLen).trim();
}

export function exportBackupJson(state, bank, clock = defaultClock) {
  const payload = {
    app: 'chip-english-6',
    schemaVersion: 2,
    contentVersion: bank?.contentVersion || state.contentVersion || '2.0.0',
    exportedAt: new Date(clock.now()).toISOString(),
    state: {
      ...state,
      settings: {
        ...(state.settings || {}),
        displayName: sanitizePlainText(state.settings?.displayName || 'Chíp', 40) || 'Chíp',
      },
    },
  };
  return JSON.stringify(payload, null, 2);
}

function csvCell(val) {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportParentCsv(state) {
  const headers = ['Ngày', 'Bài làm', 'Chế độ', 'Đúng', 'Sai', 'Bỏ trống', 'Tổng câu chấm', 'Điểm /10', 'Thời gian (giây)'];
  const rows = [headers.map(csvCell).join(',')];
  for (const h of state.history || []) {
    const modeLabel = h.mode === 'exam' ? (h.isFullExam === false ? 'Mini test' : 'Thi thử') : h.mode === 'mini_test' ? 'Mini test' : 'Luyện tập';
    rows.push([
      formatLocalDateTime(h.date),
      sanitizePlainText(h.title, 120),
      modeLabel,
      h.correct ?? 0,
      h.incorrect ?? 0,
      h.missing ?? 0,
      h.gradedTotal ?? (h.items?.length || 0),
      Number(h.score || 0).toFixed(2),
      h.seconds ?? 0,
    ].map(csvCell).join(','));
  }
  // Prepend UTF-8 BOM for Excel compatibility with Vietnamese text
  return '\uFEFF' + rows.join('\r\n');
}

function sanitizeImportedHistoryEntry(entry, bank) {
  if (!entry || typeof entry !== 'object') return null;
  const items = Array.isArray(entry.items)
    ? entry.items.filter((it) => it && typeof it.questionId === 'string' && bank.byId[it.questionId])
    : [];
  const safeResponses = {};
  if (entry.responses && typeof entry.responses === 'object') {
    for (const [k, v] of Object.entries(entry.responses)) {
      if (!bank.byId[k]) continue;
      if (typeof v === 'string') safeResponses[k] = stripHtml(v).slice(0, 500);
      else if (Array.isArray(v)) safeResponses[k] = v.filter((x) => typeof x === 'string').slice(0, 50);
      else if (v && typeof v === 'object') {
        safeResponses[k] = {
          text: stripHtml(String(v.text || '')).slice(0, 2000),
          checked: Array.isArray(v.checked) ? v.checked.filter((n) => Number.isInteger(n)) : [],
        };
      }
    }
  }
  return {
    sessionId: sanitizePlainText(entry.sessionId || `imp-${Date.now()}-${Math.random()}`, 80),
    mode: ['practice', 'mini_test', 'exam'].includes(entry.mode) ? entry.mode : 'practice',
    isFullExam: Boolean(entry.isFullExam),
    blueprintId: entry.blueprintId ? sanitizePlainText(entry.blueprintId, 60) : null,
    title: sanitizePlainText(entry.title || 'Bài đã nhập', 120),
    curriculumId: 'english6-term1',
    config: entry.config && typeof entry.config === 'object' ? { imported: true } : {},
    seed: entry.seed ? sanitizePlainText(entry.seed, 60) : null,
    items: items.map((it) => ({
      questionId: it.questionId,
      revision: Number(it.revision) || 1,
      optionOrder: Array.isArray(it.optionOrder) ? it.optionOrder.filter((id) => typeof id === 'string') : null,
      sectionSkill: it.sectionSkill ? sanitizePlainText(it.sectionSkill, 30) : null,
    })),
    responses: safeResponses,
    marks: Array.isArray(entry.marks) ? entry.marks.filter((id) => typeof id === 'string' && bank.byId[id]) : [],
    startedAt: Number(entry.startedAt) || Date.now(),
    deadlineAt: entry.deadlineAt ? Number(entry.deadlineAt) : null,
    date: Number(entry.date) || Date.now(),
    seconds: Math.max(0, Number(entry.seconds) || 0),
    autoSubmitted: Boolean(entry.autoSubmitted),
    interrupted: Boolean(entry.interrupted),
    status: ['submitted', 'interrupted'].includes(entry.status) ? entry.status : 'submitted',
    correct: Math.max(0, Number(entry.correct) || 0),
    incorrect: Math.max(0, Number(entry.incorrect) || 0),
    missing: Math.max(0, Number(entry.missing) || 0),
    selfAssessed: Math.max(0, Number(entry.selfAssessed) || 0),
    gradedTotal: Math.max(0, Number(entry.gradedTotal) || items.length),
    pointsEarned: Math.max(0, Number(entry.pointsEarned) || 0),
    maxPoints: Math.max(0, Number(entry.maxPoints) || items.length * 0.25),
    score: Math.min(10, Math.max(0, Number(entry.score) || 0)),
    accuracy: entry.accuracy == null ? null : Math.min(100, Math.max(0, Number(entry.accuracy) || 0)),
    completion: Math.min(100, Math.max(0, Number(entry.completion) || 0)),
    breakdown: entry.breakdown && typeof entry.breakdown === 'object' ? {
      bySkill: sanitizeBucketMap(entry.breakdown.bySkill),
      byUnit: sanitizeBucketMap(entry.breakdown.byUnit),
      byGrammar: sanitizeBucketMap(entry.breakdown.byGrammar),
    } : { bySkill: {}, byUnit: {}, byGrammar: {} },
  };
}

function sanitizeBucketMap(map) {
  const out = {};
  if (!map || typeof map !== 'object') return out;
  for (const [k, v] of Object.entries(map)) {
    const safeKey = sanitizePlainText(k, 40);
    if (!safeKey || !v || typeof v !== 'object') continue;
    out[safeKey] = {
      correct: Math.max(0, Number(v.correct) || 0),
      incorrect: Math.max(0, Number(v.incorrect) || 0),
      unanswered: Math.max(0, Number(v.unanswered) || 0),
      total: Math.max(0, Number(v.total) || 0),
      pointsEarned: Math.max(0, Number(v.pointsEarned) || 0),
      maxPoints: Math.max(0, Number(v.maxPoints) || 0),
    };
  }
  return out;
}

/**
 * Validates and previews a JSON backup (supports V1 or V2 formats) without mutating current state.
 */
export function inspectBackupPayload(rawText, bank, clock = defaultClock) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, error: 'Nội dung file sao lưu trống.' };
  }
  const bytes = new TextEncoder().encode(rawText).length;
  if (bytes > MAX_BACKUP_BYTES) {
    return { ok: false, error: 'File sao lưu vượt quá giới hạn 5 MB.' };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    return { ok: false, error: `File JSON không hợp lệ: ${err.message}` };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Cấu trúc JSON không phải đối tượng hợp lệ.' };
  }

  // Detect V1 backup format ({ history, wrong, seen, session })
  const isV1 = !parsed.schemaVersion && Array.isArray(parsed.history) && parsed.wrong && parsed.seen;
  if (isV1) {
    const mig = migrateV1State(parsed, bank, clock);
    if (!mig.ok) return { ok: false, error: mig.error };
    return {
      ok: true,
      format: 'v1',
      warnings: mig.warnings,
      preview: {
        historyCount: mig.state.history.length,
        seenCount: mig.state.legacySeenIds.length,
        wrongCount: mig.state.legacyWrongIds.length,
        wordCount: 0,
        hasActiveSession: Boolean(mig.state.activeSession),
        autoSubmitted: Boolean(mig.autoSubmittedResult),
      },
      normalizedState: mig.state,
    };
  }

  // Detect V2 wrapper or raw V2 state
  const v2State = parsed.schemaVersion === 2 && parsed.state ? parsed.state : (parsed.schemaVersion === 2 ? parsed : null);
  if (!v2State) {
    return { ok: false, error: 'Không nhận diện được định dạng sao lưu V1 hoặc V2.' };
  }

  const warnings = [];
  const next = createEmptyStateV2(bank.contentVersion);
  next.settings = {
    displayName: sanitizePlainText(v2State.settings?.displayName || 'Chíp', 40) || 'Chíp',
    defaultAudioRate: [0.75, 1, 1.25].includes(Number(v2State.settings?.defaultAudioRate)) ? Number(v2State.settings.defaultAudioRate) : 1,
    enableTts: v2State.settings?.enableTts !== false,
    defaultExamAudioPolicy: v2State.settings?.defaultExamAudioPolicy === 'two-starts' ? 'two-starts' : 'unlimited',
  };

  if (Array.isArray(v2State.history)) {
    next.history = v2State.history.map((h) => sanitizeImportedHistoryEntry(h, bank)).filter(Boolean);
    if (next.history.length < v2State.history.length) {
      warnings.push(`Đã bỏ qua ${v2State.history.length - next.history.length} mục lịch sử không hợp lệ.`);
    }
  }

  let droppedQStats = 0;
  if (v2State.questionStats && typeof v2State.questionStats === 'object') {
    for (const [qid, st] of Object.entries(v2State.questionStats)) {
      if (!bank.byId[qid] || !st || typeof st !== 'object') { droppedQStats++; continue; }
      next.questionStats[qid] = {
        attempts: Math.max(0, Number(st.attempts) || 0),
        correctCount: Math.max(0, Number(st.correctCount) || 0),
        incorrectCount: Math.max(0, Number(st.incorrectCount) || 0),
        unansweredCount: Math.max(0, Number(st.unansweredCount) || 0),
        consecutiveCorrect: Math.max(0, Number(st.consecutiveCorrect) || 0),
        distinctCorrectSessions: Math.max(0, Number(st.distinctCorrectSessions) || 0),
        lastResult: ['correct', 'incorrect', null].includes(st.lastResult) ? st.lastResult : null,
        lastAttemptAt: st.lastAttemptAt ? Number(st.lastAttemptAt) : null,
        lastSessionId: st.lastSessionId ? sanitizePlainText(st.lastSessionId, 80) : null,
        needsReview: Boolean(st.needsReview),
        nextReviewAt: st.nextReviewAt ? Number(st.nextReviewAt) : null,
        appliedSessionIds: Array.isArray(st.appliedSessionIds) ? st.appliedSessionIds.filter((s) => typeof s === 'string').slice(-30) : [],
      };
    }
  }
  if (droppedQStats > 0) warnings.push(`Đã bỏ qua ${droppedQStats} bản ghi câu hỏi không còn tồn tại.`);

  if (v2State.wordStats && typeof v2State.wordStats === 'object') {
    for (const [wid, st] of Object.entries(v2State.wordStats)) {
      if (!bank.wordsById[wid] || !st || typeof st !== 'object') continue;
      next.wordStats[wid] = {
        status: ['new', 'learning', 'review', 'mastered'].includes(st.status) ? st.status : 'new',
        attempts: Math.max(0, Number(st.attempts) || 0),
        correctCount: Math.max(0, Number(st.correctCount) || 0),
        goodStreak: Math.max(0, Number(st.goodStreak) || 0),
        intervalMs: Math.max(0, Number(st.intervalMs) || 0),
        lastReviewedAt: st.lastReviewedAt ? Number(st.lastReviewedAt) : null,
        nextReviewAt: st.nextReviewAt ? Number(st.nextReviewAt) : null,
      };
    }
  }

  next.legacySeenIds = Array.isArray(v2State.legacySeenIds)
    ? [...new Set(v2State.legacySeenIds.filter((id) => typeof id === 'string' && bank.byId[id]))]
    : [];
  next.legacyWrongIds = Array.isArray(v2State.legacyWrongIds)
    ? [...new Set(v2State.legacyWrongIds.filter((id) => typeof id === 'string' && bank.byId[id]))]
    : [];
  next.submittedSessionIds = Array.isArray(v2State.submittedSessionIds)
    ? [...new Set(v2State.submittedSessionIds.filter((s) => typeof s === 'string'))].slice(0, 500)
    : next.history.map((h) => h.sessionId);

  return {
    ok: true,
    format: 'v2',
    exportedAt: parsed.exportedAt || null,
    warnings,
    preview: {
      historyCount: next.history.length,
      seenCount: new Set([...next.legacySeenIds, ...Object.keys(next.questionStats).filter((id) => next.questionStats[id].attempts > 0)]).size,
      wrongCount: new Set([...next.legacyWrongIds, ...Object.keys(next.questionStats).filter((id) => next.questionStats[id].needsReview)]).size,
      wordCount: Object.keys(next.wordStats).length,
      hasActiveSession: Boolean(next.activeSession),
      autoSubmitted: false,
    },
    normalizedState: next,
  };
}

/**
 * Applies an inspected backup using either 'replace' or 'merge' mode.
 */
export function applyBackupImport(currentState, inspected, mode = 'replace') {
  if (!inspected?.ok || !inspected.normalizedState) {
    throw new Error('Không thể áp dụng dữ liệu sao lưu chưa được kiểm tra.');
  }
  const incoming = inspected.normalizedState;
  if (mode === 'replace') {
    return {
      ...incoming,
      migratedFrom: incoming.migratedFrom || currentState.migratedFrom || null,
      migratedAt: incoming.migratedAt || currentState.migratedAt || null,
    };
  }

  // Merge: dedupe history by sessionId, keep latest stats per item
  const histMap = new Map();
  for (const h of [...(currentState.history || []), ...(incoming.history || [])]) {
    if (!histMap.has(h.sessionId)) histMap.set(h.sessionId, h);
  }
  const mergedHistory = [...histMap.values()].sort((a, b) => (b.date || 0) - (a.date || 0)).slice(0, 200);

  const mergedQStats = { ...(currentState.questionStats || {}) };
  for (const [qid, inc] of Object.entries(incoming.questionStats || {})) {
    const cur = mergedQStats[qid];
    if (!cur || (inc.lastAttemptAt || 0) >= (cur.lastAttemptAt || 0)) {
      mergedQStats[qid] = inc;
    }
  }

  const mergedWStats = { ...(currentState.wordStats || {}) };
  for (const [wid, inc] of Object.entries(incoming.wordStats || {})) {
    const cur = mergedWStats[wid];
    if (!cur || (inc.lastReviewedAt || 0) >= (cur.lastReviewedAt || 0)) {
      mergedWStats[wid] = inc;
    }
  }

  return {
    ...currentState,
    history: mergedHistory,
    questionStats: mergedQStats,
    wordStats: mergedWStats,
    legacySeenIds: [...new Set([...(currentState.legacySeenIds || []), ...(incoming.legacySeenIds || [])])],
    legacyWrongIds: [...new Set([...(currentState.legacyWrongIds || []), ...(incoming.legacyWrongIds || [])])],
    submittedSessionIds: [...new Set([...(currentState.submittedSessionIds || []), ...(incoming.submittedSessionIds || [])])].slice(0, 500),
  };
}
