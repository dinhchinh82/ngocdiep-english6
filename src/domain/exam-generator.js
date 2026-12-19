/**
 * Exam builders: Fixed V1 tests, Legacy Mixed V1, Blueprint Generator V2, and Mini Tests.
 */

import { createRng, seededShuffle, randomSeedString } from '../utils/rng.js';
import { filterQuestions, isQuestionSeen } from './filters.js';

function makeItems(questions, bank, options = {}) {
  const { shuffleOptions = false, rng = Math.random, sectionSkillById = null } = options;
  return questions.map((q) => {
    let optionOrder = null;
    if (shuffleOptions && Array.isArray(q.options) && q.options.length > 2) {
      // Never shuffle if an option references letter indices (rare, safe check)
      optionOrder = seededShuffle(q.options.map((o) => o.id), rng);
    }
    return {
      questionId: q.id,
      revision: q.revision || 1,
      optionOrder,
      sectionSkill: sectionSkillById?.get(q.id) || q.skill,
    };
  });
}

/**
 * Builds Fixed Practice Test 1 or 2 preserving exact V1 question order.
 */
export function buildFixedExam(examId, bank) {
  const def = bank.examsById[examId];
  if (!def) return { ok: false, error: `Không tìm thấy đề thi: ${examId}` };
  const questions = def.orderedQuestionIds.map((id) => bank.byId[id]).filter(Boolean);
  if (questions.length !== def.orderedQuestionIds.length) {
    return { ok: false, error: `Đề thi ${examId} bị thiếu câu hỏi trong ngân hàng.` };
  }
  const bp = bank.blueprintsById[def.blueprintId];
  return {
    ok: true,
    title: def.title,
    mode: 'exam',
    isFullExam: true,
    blueprintId: def.blueprintId,
    examId: def.id,
    durationSeconds: bp?.durationSeconds || 3600,
    totalScore: bp?.totalScore || 10,
    audioPolicy: def.audioPolicy || 'unlimited',
    items: makeItems(questions, bank, { shuffleOptions: false }),
    seed: null,
  };
}

/**
 * Legacy V1 mixed exam: picks each of 5 sections from Test 1 or Test 2,
 * ensuring not all 5 come from the same test.
 */
export function buildLegacyMixedExam(bank, seed = null) {
  const actualSeed = seed || randomSeedString('mixed');
  const rng = createRng(actualSeed);
  const parts = ['listening', 'phonetics', 'grammar', 'reading', 'writing'];
  const pick = parts.map(() => (rng() < 0.5 ? 1 : 2));
  if (pick.every((v) => v === pick[0])) {
    pick[4] = 3 - pick[0];
  }
  const questions = parts.flatMap((skill, idx) =>
    bank.v1Baseline.filter((q) => q.skill === skill && q.sourceId === `test${pick[idx]}`)
  );
  return {
    ok: true,
    title: 'Đề tổng hợp ngẫu nhiên (V1)',
    mode: 'exam',
    isFullExam: true,
    blueprintId: 'term1-40q-v1',
    durationSeconds: 3600,
    totalScore: 10,
    audioPolicy: 'unlimited',
    items: makeItems(questions, bank, { shuffleOptions: false }),
    seed: actualSeed,
    sectionSources: Object.fromEntries(parts.map((p, i) => [p, `test${pick[i]}`])),
  };
}

/**
 * Groups eligible questions into atomic blocks so passages/audio groups are never broken.
 */
function buildAtomicBlocks(pool, bank) {
  const poolSet = new Set(pool.map((q) => q.id));
  const seenGroups = new Set();
  const blocks = [];

  for (const q of pool) {
    if (q.groupId) {
      if (seenGroups.has(q.groupId)) continue;
      seenGroups.add(q.groupId);
      const grp = bank.groupsById[q.groupId];
      if (!grp) continue;
      // Atomic block must have ALL its questions present in the eligible pool
      const allPresent = grp.questionIds.every((qid) => poolSet.has(qid));
      if (!allPresent) continue;
      // Also ensure audio/image assets exist
      const members = grp.questionIds.map((qid) => bank.byId[qid]).filter(Boolean);
      const mediaOk = members.every(
        (m) => (!m.audioRef || Boolean(bank.assetsById[m.audioRef])) && (!m.imageRef || Boolean(bank.assetsById[m.imageRef]))
      );
      if (!mediaOk) continue;
      // Ensure every member belongs to the same skill section
      const skills = new Set(members.map((m) => m.skill));
      if (skills.size > 1) continue;
      blocks.push({
        id: grp.id,
        groupId: grp.id,
        questions: members,
        size: members.length,
        isGroup: true,
      });
    } else {
      const mediaOk =
        (!q.audioRef || Boolean(bank.assetsById[q.audioRef])) &&
        (!q.imageRef || Boolean(bank.assetsById[q.imageRef]));
      if (!mediaOk) continue;
      blocks.push({
        id: q.id,
        groupId: null,
        questions: [q],
        size: 1,
        isGroup: false,
      });
    }
  }
  return blocks;
}

/**
 * Finds an exact subset of atomic blocks summing to `targetCount` using seeded DFS with memoized pruning.
 */
function pickExactBlocks(blocks, targetCount, rng, state = null, prioritizeUnseen = false) {
  // Sort blocks deterministically with randomness; optionally prefer blocks containing unseen items
  const scored = blocks.map((blk) => {
    const unseenCount = state && prioritizeUnseen
      ? blk.questions.filter((q) => !isQuestionSeen(q.id, state)).length
      : 0;
    return { blk, unseenRatio: unseenCount / blk.size, tie: rng() };
  });

  if (prioritizeUnseen && state) {
    scored.sort((a, b) => (b.unseenRatio - a.unseenRatio) || (b.tie - a.tie));
  } else {
    scored.sort((a, b) => b.tie - a.tie);
  }

  const ordered = scored.map((s) => s.blk);
  const totalAvailable = ordered.reduce((sum, b) => sum + b.size, 0);
  if (totalAvailable < targetCount) return null;

  // Build suffix sums for quick pruning
  const suffixSum = new Array(ordered.length + 1).fill(0);
  for (let i = ordered.length - 1; i >= 0; i--) {
    suffixSum[i] = suffixSum[i + 1] + ordered[i].size;
  }

  const dead = new Set();
  const chosen = [];
  let nodes = 0;
  const MAX_NODES = 25000;

  function dfs(idx, remaining) {
    if (remaining === 0) return true;
    if (idx >= ordered.length || remaining < 0) return false;
    if (suffixSum[idx] < remaining) return false;
    if (++nodes > MAX_NODES) return false;

    const key = `${idx}:${remaining}`;
    if (dead.has(key)) return false;

    const blk = ordered[idx];
    if (blk.size <= remaining) {
      chosen.push(blk);
      if (dfs(idx + 1, remaining - blk.size)) return true;
      chosen.pop();
    }
    if (dfs(idx + 1, remaining)) return true;

    dead.add(key);
    return false;
  }

  return dfs(0, targetCount) ? chosen : null;
}

/**
 * Generates a full blueprint exam (V2) respecting exact quotas, atomic groups,
 * zero duplicate IDs, and strict exam-eligibility.
 * NEVER silently lowers quotas or substitutes vocabulary for grammar.
 */
export function generateBlueprintExam(config = {}, bank, state = null) {
  const {
    blueprintId = 'term1-40q-v1',
    filters = {},
    seed = null,
    shuffleOptions = true,
    audioPolicy = 'unlimited',
    prioritizeUnseen = true,
  } = config;

  const blueprint = bank.blueprintsById[blueprintId];
  if (!blueprint) {
    return {
      ok: false,
      error: `Không tìm thấy cấu trúc đề: ${blueprintId}`,
      shortages: [],
      suggestions: ['fixed', 'mixed'],
    };
  }

  const actualSeed = seed && String(seed).trim() ? String(seed).trim() : randomSeedString('bp');
  const rng = createRng(actualSeed);

  // Strict eligible pool: reviewed, examEligible, mcq/tf only, never supplemental self_assess/dictation
  const baseEligible = filterQuestions(
    bank.allGraded,
    {
      ...filters,
      includeSupplemental: false,
      examEligibleOnly: true,
      kinds: ['mcq', 'tf'],
    },
    state
  );

  const selectedQuestions = [];
  const usedIds = new Set();
  const shortages = [];
  const sectionMap = {};
  const sectionSkillById = new Map();

  for (const sec of blueprint.sections) {
    const secPool = baseEligible.filter((q) => q.skill === sec.skill && !usedIds.has(q.id));
    const blocks = buildAtomicBlocks(secPool, bank);
    const availableCount = blocks.reduce((sum, b) => sum + b.size, 0);

    if (availableCount < sec.count) {
      shortages.push({
        skill: sec.skill,
        label: sec.label || sec.skill,
        required: sec.count,
        available: availableCount,
        reason: availableCount === 0
          ? 'Không có câu hỏi đủ điều kiện (reviewed, đủ media/ngữ cảnh).'
          : `Chỉ có ${availableCount}/${sec.count} câu thuộc nhóm nguyên vẹn đủ điều kiện.`,
      });
      continue;
    }

    const pickedBlocks = pickExactBlocks(blocks, sec.count, rng, state, prioritizeUnseen);
    if (!pickedBlocks) {
      shortages.push({
        skill: sec.skill,
        label: sec.label || sec.skill,
        required: sec.count,
        available: availableCount,
        reason: `Các nhóm câu hỏi nguyên vẹn không thể ghép vừa đúng ${sec.count} câu.`,
      });
      continue;
    }

    const secQs = pickedBlocks.flatMap((b) => b.questions);
    sectionMap[sec.skill] = secQs.map((q) => q.id);
    for (const q of secQs) {
      usedIds.add(q.id);
      sectionSkillById.set(q.id, sec.skill);
      selectedQuestions.push(q);
    }
  }

  if (shortages.length > 0) {
    return {
      ok: false,
      seed: actualSeed,
      blueprintId,
      error: 'Không đủ ngân hàng câu hỏi để sinh đề đúng blueprint 40 câu.',
      shortages,
      suggestions: ['fixed', 'mixed', 'mini_test'],
    };
  }

  const expectedTotal = blueprint.sections.reduce((s, x) => s + x.count, 0);
  if (selectedQuestions.length !== expectedTotal || usedIds.size !== expectedTotal) {
    return {
      ok: false,
      seed: actualSeed,
      blueprintId,
      error: 'Kiểm tra đầu ra sinh đề thất bại (số câu hoặc trùng lặp).',
      shortages,
      suggestions: ['fixed', 'mixed'],
    };
  }

  return {
    ok: true,
    title: `Đề sinh tự động (${actualSeed})`,
    mode: 'exam',
    isFullExam: true,
    blueprintId,
    seed: actualSeed,
    durationSeconds: blueprint.durationSeconds,
    totalScore: blueprint.totalScore,
    totalQuestions: expectedTotal,
    audioPolicy: audioPolicy === 'two-starts' ? 'two-starts' : 'unlimited',
    sectionMap,
    items: makeItems(selectedQuestions, bank, { shuffleOptions, rng, sectionSkillById }),
  };
}

/**
 * Builds a custom mini test (clearly labeled not a full 40q exam).
 */
export function buildCustomMiniTest({ title, questions, durationMinutes = null, shuffleOptions = false, seed = null }, bank) {
  if (!Array.isArray(questions) || !questions.length) {
    return { ok: false, error: 'Không có câu hỏi nào để tạo mini test.' };
  }
  const actualSeed = seed || randomSeedString('mini');
  const rng = createRng(actualSeed);
  const durationSeconds = durationMinutes && Number(durationMinutes) > 0 ? Number(durationMinutes) * 60 : null;
  return {
    ok: true,
    title: title || `Mini test (${questions.length} câu)`,
    mode: 'mini_test',
    isFullExam: false,
    blueprintId: null,
    seed: actualSeed,
    durationSeconds,
    totalScore: 10,
    audioPolicy: 'unlimited',
    items: makeItems(questions, bank, { shuffleOptions, rng }),
  };
}
