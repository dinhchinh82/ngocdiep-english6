/**
 * Unified question bank accessor and shared display constants.
 */

export const SKILL_LABELS = {
  listening: 'Listening · Nghe',
  phonetics: 'Phonetics · Phát âm',
  grammar: 'Vocabulary & Grammar',
  reading: 'Reading · Đọc hiểu',
  writing: 'Writing · Viết',
  vocabulary: 'Vocabulary · Từ vựng',
  speaking: 'Speaking · Nói',
};

export const SKILL_SHORT = {
  listening: 'Nghe',
  phonetics: 'Phát âm',
  grammar: 'Ngữ pháp',
  reading: 'Đọc hiểu',
  writing: 'Viết',
  vocabulary: 'Từ vựng',
  speaking: 'Nói',
};

export const SKILL_ICONS = {
  listening: '🎧',
  phonetics: '🔤',
  grammar: '🧩',
  reading: '📚',
  writing: '✍️',
  vocabulary: '🗂️',
  speaking: '🗣️',
};

export const V1_BASELINE_SOURCES = new Set(['school', 'test1', 'test2', 'vocab', 'extra']);

export const SOURCE_LABELS = {
  school: 'Đề cương trường',
  test1: 'Đề thử 1',
  test2: 'Đề thử 2',
  test3: 'Đề thử 3',
  test4: 'Đề thử 4',
  test5: 'Đề thử 5',
  test6: 'Đề thử 6',
  test7: 'Đề thử 7',
  test8: 'Đề thử 8',
  vocab: 'Từ vựng bổ trợ',
  extra: 'Ngữ pháp bổ trợ',
  'v2-practice': 'Bài luyện V2 bổ sung',
};

export const EXERCISE_NAMES = {
  1: 'Phát âm',
  2: 'Trọng âm',
  3: 'Từ vựng & ngữ pháp',
  4: 'School announcement',
  5: 'English club',
  6: 'Phong Nha – Ke Bang',
  7: 'Linh’s school',
  8: 'Nick’s house',
  9: 'Best friend',
  10: 'Tet holiday',
  11: 'Sắp xếp đoạn 1',
  12: 'Sắp xếp đoạn 2',
  13: 'My neighbourhood',
  14: 'Stilt house',
  15: 'Biển báo',
  16: 'Thông báo & tin nhắn',
  19: 'Viết lại câu',
  20: 'Tạo câu từ gợi ý',
};

export function createQuestionBank(bundle) {
  const {
    manifest,
    curriculum,
    topics,
    groups,
    words,
    lessons,
    blueprints,
    exams,
    questions,
    pending = [],
  } = bundle;

  const allGraded = questions.filter((q) => q.status === 'reviewed');
  const v1Baseline = allGraded.filter((q) => V1_BASELINE_SOURCES.has(q.sourceId));
  const supplemental = allGraded.filter((q) => q.sourceId === 'v2-practice');
  const byId = Object.fromEntries(allGraded.map((q) => [q.id, q]));
  const groupsById = Object.fromEntries(groups.map((g) => [g.id, g]));
  const wordsById = Object.fromEntries(words.map((w) => [w.id, w]));
  const unitsById = Object.fromEntries(curriculum.units.map((u) => [u.id, u]));
  const grammarById = Object.fromEntries(topics.grammarTopics.map((g) => [g.id, g]));
  const themesById = Object.fromEntries(topics.themes.map((t) => [t.id, t]));
  const blueprintsById = Object.fromEntries(blueprints.map((b) => [b.id, b]));
  const examsById = Object.fromEntries(exams.map((e) => [e.id, e]));
  const assetsById = Object.fromEntries((manifest.assets || []).map((a) => [a.id, a]));

  const resolveGroup = (q) => (q?.groupId ? groupsById[q.groupId] || null : null);
  const resolveAudio = (q) => {
    const grp = resolveGroup(q);
    const ref = q?.audioRef || grp?.audioRef || null;
    return ref ? assetsById[ref] || null : null;
  };
  const resolveImage = (q) => {
    const ref = q?.imageRef || null;
    return ref ? assetsById[ref] || null : null;
  };
  const resolveContext = (q) => {
    const grp = resolveGroup(q);
    return q?.inlineContext || grp?.text || '';
  };
  const resolveTranscript = (q) => {
    const grp = resolveGroup(q);
    return q?.transcript || grp?.transcript || '';
  };
  const getOptionById = (q, optId) => (q?.options || []).find((o) => o.id === optId) || null;
  const getDisplayOptions = (q, optionOrder) => {
    const opts = q?.options || [];
    if (!Array.isArray(optionOrder) || optionOrder.length !== opts.length) return opts;
    const map = new Map(opts.map((o) => [o.id, o]));
    const ordered = optionOrder.map((id) => map.get(id)).filter(Boolean);
    return ordered.length === opts.length ? ordered : opts;
  };
  const getOptionIndex = (q, optId) => (q?.options || []).findIndex((o) => o.id === optId);

  return {
    manifest,
    contentVersion: manifest.contentVersion || '2.0.0',
    curriculum,
    units: curriculum.units,
    unitsById,
    topics,
    grammarById,
    themesById,
    groups,
    groupsById,
    words,
    wordsById,
    lessons,
    blueprints,
    blueprintsById,
    exams,
    examsById,
    assets: manifest.assets || [],
    assetsById,
    allGraded,
    v1Baseline,
    supplemental,
    pending,
    byId,
    resolveGroup,
    resolveAudio,
    resolveImage,
    resolveContext,
    resolveTranscript,
    getOptionById,
    getDisplayOptions,
    getOptionIndex,
  };
}
