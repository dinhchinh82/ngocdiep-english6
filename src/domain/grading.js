/**
 * Pure grading engine shared across Practice, Mini Test, Exam, and Review.
 */

import { normalizeAnswer, diffWords } from '../utils/normalize.js';
import { stripHtml } from '../utils/sanitize.js';

export function formatOptionText(question, optId) {
  const opts = question?.options || [];
  const idx = opts.findIndex((o) => o.id === optId);
  if (idx < 0) return 'Bỏ trống';
  const opt = opts[idx];
  if (opts.length === 2) return opt.text;
  return `${String.fromCharCode(65 + idx)}. ${opt.text}`;
}

export function getExpectedSummary(question) {
  if (!question?.answerSpec) return '';
  const spec = question.answerSpec;
  if (spec.type === 'choice') {
    const parts = spec.acceptedOptionIds.map((id) => formatOptionText(question, id));
    return parts.length > 1 ? `${parts[0]} (hoặc ${parts.slice(1).join(' / ')})` : (parts[0] || '');
  }
  if (spec.type === 'text') {
    return spec.accepted.join(' / ');
  }
  if (spec.type === 'sequence') {
    const tokMap = new Map((question.tokens || []).map((t) => [t.id, t.text]));
    return spec.acceptedSequences
      .map((seq) => seq.map((id) => tokMap.get(id) || id).join(' '))
      .join(' / ');
  }
  if (spec.type === 'self-assessment') {
    return 'Tự đánh giá theo rubric';
  }
  return '';
}

export function isResponseEmpty(question, userResponse) {
  if (userResponse === null || userResponse === undefined) return true;
  if (question?.answerSpec?.type === 'choice') {
    return typeof userResponse !== 'string' || !userResponse.length;
  }
  if (question?.answerSpec?.type === 'text') {
    return typeof userResponse !== 'string' || !userResponse.trim().length;
  }
  if (question?.answerSpec?.type === 'sequence') {
    return !Array.isArray(userResponse) || !userResponse.length;
  }
  if (question?.answerSpec?.type === 'self-assessment') {
    return !userResponse || (!String(userResponse.text || '').trim() && !(userResponse.checked || []).length);
  }
  return true;
}

/**
 * Pure grading function for a single question.
 */
export function gradeQuestion(question, userResponse) {
  if (!question || !question.answerSpec) {
    return {
      status: 'invalid',
      pointsEarned: 0,
      maxPoints: 0,
      expectedSummary: '',
      explanationVi: '',
    };
  }

  const spec = question.answerSpec;
  const maxPoints = Number.isFinite(question.maxPoints) ? question.maxPoints : 0.25;

  if (spec.type === 'self-assessment') {
    return {
      status: 'self_assess',
      pointsEarned: 0,
      maxPoints: 0,
      expectedSummary: 'Tự kiểm tra theo rubric (không chấm điểm tự động)',
      explanationVi: question.explanationVi || '',
    };
  }

  if (isResponseEmpty(question, userResponse)) {
    return {
      status: 'unanswered',
      pointsEarned: 0,
      maxPoints,
      expectedSummary: spec.type === 'choice'
        ? spec.acceptedOptionIds.map((id) => formatOptionText(question, id)).join(' / ')
        : getExpectedSummary(question),
      explanationVi: question.explanationVi || '',
    };
  }

  if (spec.type === 'choice') {
    const validOptionIds = new Set((question.options || []).map((o) => o.id));
    if (typeof userResponse !== 'string' || !validOptionIds.has(userResponse)) {
      return {
        status: 'invalid',
        pointsEarned: 0,
        maxPoints,
        expectedSummary: spec.acceptedOptionIds.map((id) => formatOptionText(question, id)).join(' / '),
        explanationVi: question.explanationVi || '',
      };
    }
    const ok = spec.acceptedOptionIds.includes(userResponse);
    return {
      status: ok ? 'correct' : 'incorrect',
      pointsEarned: ok ? maxPoints : 0,
      maxPoints,
      expectedSummary: spec.acceptedOptionIds.map((id) => formatOptionText(question, id)).join(' / '),
      explanationVi: question.explanationVi || '',
    };
  }

  if (spec.type === 'text') {
    if (typeof userResponse !== 'string') {
      return { status: 'invalid', pointsEarned: 0, maxPoints, expectedSummary: spec.accepted[0] || '', explanationVi: question.explanationVi || '' };
    }
    const normUser = normalizeAnswer(userResponse, spec.normalization);
    const ok = spec.accepted.some((acc) => normalizeAnswer(acc, spec.normalization) === normUser);
    const diff = question.kind === 'dictation' ? diffWords(userResponse, spec.accepted[0] || '') : null;
    return {
      status: ok ? 'correct' : 'incorrect',
      pointsEarned: ok ? maxPoints : 0,
      maxPoints,
      expectedSummary: spec.accepted.join(' / '),
      explanationVi: question.explanationVi || '',
      ...(diff ? { diff } : {}),
    };
  }

  if (spec.type === 'sequence') {
    if (!Array.isArray(userResponse)) {
      return { status: 'invalid', pointsEarned: 0, maxPoints, expectedSummary: getExpectedSummary(question), explanationVi: question.explanationVi || '' };
    }
    const validTokenIds = new Set((question.tokens || []).map((t) => t.id));
    if (userResponse.some((id) => !validTokenIds.has(id))) {
      return { status: 'invalid', pointsEarned: 0, maxPoints, expectedSummary: getExpectedSummary(question), explanationVi: question.explanationVi || '' };
    }
    const ok = spec.acceptedSequences.some(
      (seq) => seq.length === userResponse.length && seq.every((id, idx) => id === userResponse[idx])
    );
    return {
      status: ok ? 'correct' : 'incorrect',
      pointsEarned: ok ? maxPoints : 0,
      maxPoints,
      expectedSummary: getExpectedSummary(question),
      explanationVi: question.explanationVi || '',
    };
  }

  return {
    status: 'invalid',
    pointsEarned: 0,
    maxPoints: 0,
    expectedSummary: '',
    explanationVi: '',
  };
}

/**
 * Formats a user response cleanly for review display.
 */
export function formatUserResponse(question, userResponse) {
  if (isResponseEmpty(question, userResponse)) return 'Bỏ trống';
  const spec = question.answerSpec;
  if (spec.type === 'choice') return formatOptionText(question, userResponse);
  if (spec.type === 'text') return String(userResponse);
  if (spec.type === 'sequence') {
    const tokMap = new Map((question.tokens || []).map((t) => [t.id, t.text]));
    return userResponse.map((id) => tokMap.get(id) || id).join(' ');
  }
  if (spec.type === 'self-assessment') {
    const checked = (userResponse.checked || []).length;
    const total = (spec.checklist || []).length;
    const text = String(userResponse.text || '').trim();
    return text ? `${text} (Tự đánh giá: ${checked}/${total} tiêu chí)` : `Tự đánh giá: ${checked}/${total} tiêu chí`;
  }
  return stripHtml(String(userResponse));
}

function addBucket(map, key, outcome) {
  if (!map[key]) {
    map[key] = { correct: 0, incorrect: 0, unanswered: 0, total: 0, pointsEarned: 0, maxPoints: 0 };
  }
  map[key].total++;
  map[key].pointsEarned += outcome.pointsEarned;
  map[key].maxPoints += outcome.maxPoints;
  if (outcome.status === 'correct') map[key].correct++;
  else if (outcome.status === 'incorrect' || outcome.status === 'invalid') map[key].incorrect++;
  else if (outcome.status === 'unanswered') map[key].unanswered++;
}

/**
 * Grades an entire session cleanly. Pure function.
 */
export function gradeSession(session, bank) {
  const items = session?.items || [];
  const responses = session?.responses || {};

  let correct = 0;
  let incorrect = 0;
  let unanswered = 0;
  let selfAssessed = 0;
  let invalid = 0;
  let gradedTotal = 0;
  let pointsEarned = 0;
  let maxPoints = 0;

  const bySkill = {};
  const byUnit = {};
  const byGrammar = {};
  const itemResults = {};

  for (const item of items) {
    const q = bank.byId[item.questionId];
    if (!q) continue;
    const outcome = gradeQuestion(q, responses[item.questionId]);
    itemResults[item.questionId] = outcome;

    if (outcome.status === 'self_assess') {
      selfAssessed++;
      continue;
    }

    gradedTotal++;
    pointsEarned += outcome.pointsEarned;
    maxPoints += outcome.maxPoints;

    if (outcome.status === 'correct') correct++;
    else if (outcome.status === 'incorrect') incorrect++;
    else if (outcome.status === 'invalid') invalid++;
    else if (outcome.status === 'unanswered') unanswered++;

    addBucket(bySkill, q.skill, outcome);
    for (const uid of q.unitIds || []) {
      addBucket(byUnit, uid, outcome);
    }
    for (const gid of q.grammarIds || []) {
      addBucket(byGrammar, gid, outcome);
    }
  }

  const rawScore = maxPoints > 0 ? (10 * pointsEarned) / maxPoints : 0;
  const score = Math.min(10, Math.max(0, Math.round(rawScore * 100) / 100));
  const attempted = correct + incorrect + invalid;
  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : null;
  const completion = gradedTotal > 0 ? Math.round((attempted / gradedTotal) * 1000) / 10 : 0;

  return {
    correct,
    incorrect: incorrect + invalid,
    unanswered,
    selfAssessed,
    gradedTotal,
    totalItems: items.length,
    pointsEarned: Math.round(pointsEarned * 1000) / 1000,
    maxPoints: Math.round(maxPoints * 1000) / 1000,
    score,
    accuracy,
    completion,
    breakdown: {
      bySkill,
      byUnit,
      byGrammar,
    },
    itemResults,
  };
}
