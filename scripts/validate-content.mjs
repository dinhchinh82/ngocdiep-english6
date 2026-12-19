import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const errors = [];
const warnings = [];
const fail = (msg) => errors.push(msg);

const readJson = (rel) => {
  const full = path.join(ROOT, rel.replace(/^\.\//, ''));
  if (!fs.existsSync(full)) {
    fail(`Missing required JSON file: ${rel}`);
    return null;
  }
  return JSON.parse(fs.readFileSync(full, 'utf8'));
};

const normOpt = (s) => String(s ?? '').normalize('NFC').replace(/<[^>]*>/g, '').trim().replace(/\s+/g, ' ').toLowerCase();

const baselineManifest = readJson('BASELINE_MANIFEST.json');
const manifest = readJson('data/manifest.json');
if (!manifest || !baselineManifest) {
  console.error('Fatal errors:\n' + errors.join('\n'));
  process.exit(1);
}

const curriculum = readJson(manifest.files.curriculum);
const topics = readJson(manifest.files.topics);
const groups = readJson(manifest.files.groups);
const words = readJson(manifest.files.words);
const lessons = readJson(manifest.files.lessons);
const blueprints = readJson(manifest.files.blueprints);
const exams = readJson(manifest.files.exams);
const pending = readJson(manifest.files.pending);

const allQuestions = [];
for (const qFile of manifest.files.questions) {
  const arr = readJson(qFile);
  if (Array.isArray(arr)) allQuestions.push(...arr);
}

// 1. Verify assets on disk match manifest.json and BASELINE_MANIFEST.json
const assetById = new Map();
for (const asset of manifest.assets) {
  if (assetById.has(asset.id)) fail(`Duplicate asset id: ${asset.id}`);
  assetById.set(asset.id, asset);
  const full = path.join(ROOT, asset.path.replace(/^\.\//, ''));
  if (!fs.existsSync(full)) {
    fail(`Missing asset file: ${asset.path}`);
    continue;
  }
  const buf = fs.readFileSync(full);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  if (asset.bytes !== undefined && buf.length !== asset.bytes) {
    fail(`Manifest size mismatch for ${asset.id}: ${buf.length} != ${asset.bytes}`);
  }
  if (asset.sha256 && sha !== asset.sha256) {
    fail(`Manifest SHA-256 mismatch for ${asset.id}`);
  }
  const exp = baselineManifest.assets_embedded_in_index_html[asset.id];
  if (exp) {
    if (buf.length !== exp.bytes) fail(`Baseline asset size mismatch for ${asset.id}: ${buf.length} != ${exp.bytes}`);
    if (sha !== exp.sha256) fail(`Baseline asset SHA-256 mismatch for ${asset.id}`);
    if (asset.mime !== exp.mime) fail(`Baseline asset MIME mismatch for ${asset.id}: ${asset.mime} != ${exp.mime}`);
  }
  if (asset.path.startsWith('/')) fail(`Asset path must be relative, not root-relative: ${asset.path}`);
}
for (const baseAssetId of Object.keys(baselineManifest.assets_embedded_in_index_html)) {
  if (!assetById.has(baseAssetId)) fail(`Missing V1 baseline asset: ${baseAssetId}`);
}
if (manifest.assets.length !== 20) fail(`Expected 20 assets (8 V1 baseline + 12 V2 exam audio), got ${manifest.assets.length}`);

// 2. Verify ID uniqueness & baseline counts
const qById = new Map();
const validUnits = new Set(curriculum.units.map((u) => u.id));
const validGrammar = new Set(topics.grammarTopics.map((g) => g.id));
const validThemes = new Set(topics.themes.map((t) => t.id));
const validGroups = new Map(groups.map((g) => [g.id, g]));
const validSkills = new Set(['listening', 'phonetics', 'grammar', 'reading', 'writing', 'vocabulary', 'speaking']);

for (const q of allQuestions) {
  if (!q.id || typeof q.id !== 'string') fail(`Question missing id`);
  if (qById.has(q.id)) fail(`Duplicate question id: ${q.id}`);
  qById.set(q.id, q);
  if (!validSkills.has(q.skill)) fail(`Invalid skill '${q.skill}' on ${q.id}`);
  if (q.status !== 'reviewed') fail(`Non-reviewed question '${q.id}' (status=${q.status}) found in graded pool`);
  if (!q.provenance?.origin) fail(`Missing provenance.origin on ${q.id}`);

  for (const uid of q.unitIds || []) {
    if (!validUnits.has(uid)) fail(`Invalid unitId '${uid}' on ${q.id}`);
  }
  for (const tid of q.topicIds || []) {
    if (!validThemes.has(tid)) fail(`Invalid topicId '${tid}' on ${q.id}`);
  }
  for (const gid of q.grammarIds || []) {
    if (!validGrammar.has(gid)) fail(`Invalid grammarId '${gid}' on ${q.id}`);
  }
  if (q.groupId && !validGroups.has(q.groupId)) fail(`Dangling groupId '${q.groupId}' on ${q.id}`);
  if (q.audioRef && !assetById.has(q.audioRef)) fail(`Dangling audioRef '${q.audioRef}' on ${q.id}`);
  if (q.imageRef && !assetById.has(q.imageRef)) fail(`Dangling imageRef '${q.imageRef}' on ${q.id}`);

  // Answer spec checks
  if (q.kind === 'mcq' || q.kind === 'tf') {
    if (!Array.isArray(q.options) || q.options.length < 2) {
      fail(`Choice question ${q.id} must have >=2 options`);
    } else {
      const optIds = new Set();
      const optTexts = new Set();
      for (const o of q.options) {
        if (!o.id) fail(`Option missing id on ${q.id}`);
        if (optIds.has(o.id)) fail(`Duplicate option id '${o.id}' on ${q.id}`);
        optIds.add(o.id);
        const nt = normOpt(o.text);
        if (optTexts.has(nt)) fail(`Duplicate normalized option text '${o.text}' on ${q.id}`);
        optTexts.add(nt);
      }
      if (!q.answerSpec || q.answerSpec.type !== 'choice' || !Array.isArray(q.answerSpec.acceptedOptionIds) || !q.answerSpec.acceptedOptionIds.length) {
        fail(`Invalid choice answerSpec on ${q.id}`);
      } else {
        for (const aid of q.answerSpec.acceptedOptionIds) {
          if (!optIds.has(aid)) fail(`acceptedOptionId '${aid}' not found in options of ${q.id}`);
        }
      }
    }
    if (q.skill === 'phonetics' && q.phoneticsSubskill === 'sound') {
      const hasUnderline = q.options.some((o) => o.text.includes('<u>') && o.text.includes('</u>'));
      if (!hasUnderline) warnings.push(`Phonetics sound question ${q.id} has no <u> underline markup`);
    }
  } else if (q.kind === 'reorder') {
    if (!Array.isArray(q.tokens) || q.tokens.length < 2) fail(`Reorder question ${q.id} must have tokens`);
    const tids = new Set((q.tokens || []).map((t) => t.id));
    for (const seq of q.answerSpec?.acceptedSequences || []) {
      for (const tid of seq) {
        if (!tids.has(tid)) fail(`Reorder token '${tid}' not found in ${q.id}`);
      }
    }
  } else if (q.kind === 'fill' || q.kind === 'dictation') {
    if (!Array.isArray(q.answerSpec?.accepted) || !q.answerSpec.accepted.length) {
      fail(`Text question ${q.id} must have non-empty accepted[]`);
    }
    if (!['exact', 'casefold-trim', 'sentence-basic'].includes(q.answerSpec?.normalization)) {
      fail(`Invalid normalization '${q.answerSpec?.normalization}' on ${q.id}`);
    }
  } else if (q.kind === 'self_assess') {
    if (q.examEligible) fail(`Open self_assess question ${q.id} must not be examEligible`);
    if (q.maxPoints !== 0) fail(`Open self_assess question ${q.id} must have maxPoints=0`);
  }
}

// 3. Pending questions must NOT collide with graded pool
for (const pq of pending) {
  if (qById.has(pq.id)) fail(`Pending question ${pq.id} collides with graded pool`);
  if (pq.examEligible !== false) fail(`Pending question ${pq.id} must have examEligible=false`);
}
if (pending.length !== 10) fail(`Expected 10 pending excluded items (Ex.15-3 + Ex.17-1..4 + Ex.18-1..5), got ${pending.length}`);

// Ensure Ex.15-3, Ex.17, Ex.18 never leaked into graded pool
for (const q of allQuestions) {
  if (q.sourceId === 'school' && (q.exercise === 17 || q.exercise === 18)) {
    fail(`Missing-audio exercise question ${q.id} leaked into graded pool`);
  }
  if (q.sourceId === 'school' && q.exercise === 15 && q.sourceNumber === 3) {
    fail(`Unclear sign e15-3 leaked into graded pool`);
  }
}

// 4. Exact V1 baseline counts & V2 mock exam counts
const V1_BASELINE_SOURCES = new Set(['school', 'test1', 'test2', 'vocab', 'extra']);
const V2_MOCK_SOURCES = new Set(['test3', 'test4', 'test5', 'test6', 'test7', 'test8']);
const v1 = allQuestions.filter((q) => V1_BASELINE_SOURCES.has(q.sourceId));
if (v1.length !== 275) fail(`Expected 275 V1 baseline questions, got ${v1.length}`);
const v2Mocks = allQuestions.filter((q) => V2_MOCK_SOURCES.has(q.sourceId));
if (v2Mocks.length !== 240) fail(`Expected 240 V2 mock exam questions (Tests 3-8), got ${v2Mocks.length}`);

const bySrc = {};
const byCat = {};
for (const q of v1) {
  bySrc[q.sourceId] = (bySrc[q.sourceId] || 0) + 1;
  byCat[q.skill] = (byCat[q.skill] || 0) + 1;
}
for (const [k, v] of Object.entries(baselineManifest.questions_by_source)) {
  if (bySrc[k] !== v) fail(`V1 source count mismatch for ${k}: got ${bySrc[k]}, expected ${v}`);
}
for (const [k, v] of Object.entries(baselineManifest.questions_by_category)) {
  if (byCat[k] !== v) fail(`V1 category count mismatch for ${k}: got ${byCat[k]}, expected ${v}`);
}

// 5. Verify e10-6 dual accepted answers
const e106 = qById.get('e10-6');
if (!e106) {
  fail('Missing e10-6');
} else {
  const acc = [...e106.answerSpec.acceptedOptionIds].sort();
  if (JSON.stringify(acc) !== JSON.stringify(['e10-6:opt2', 'e10-6:opt3'])) {
    fail(`e10-6 acceptedOptionIds mismatch: ${JSON.stringify(acc)}`);
  }
}

// 6. Verify groups integrity
const seenGroupIds = new Set();
for (const g of groups) {
  if (seenGroupIds.has(g.id)) fail(`Duplicate group id: ${g.id}`);
  seenGroupIds.add(g.id);
  if (!Array.isArray(g.questionIds) || !g.questionIds.length) fail(`Empty group: ${g.id}`);
  for (const qid of g.questionIds) {
    const q = qById.get(qid);
    if (!q) fail(`Group ${g.id} references missing question ${qid}`);
    else if (q.groupId !== g.id) fail(`Question ${qid} groupId (${q.groupId}) != ${g.id}`);
  }
  if (g.audioRef && !assetById.has(g.audioRef)) fail(`Group ${g.id} dangling audioRef ${g.audioRef}`);
}

// 7. Verify words uniqueness & links
const seenWordIds = new Set();
for (const w of words) {
  if (seenWordIds.has(w.id)) fail(`Duplicate word id: ${w.id}`);
  seenWordIds.add(w.id);
  if (!qById.has(w.linkedQuestionId)) fail(`Word ${w.id} dangling linkedQuestionId ${w.linkedQuestionId}`);
}
if (words.length !== 63) fail(`Expected 63 words, got ${words.length}`);

// 8. Verify fixed exams & blueprint
const bp = blueprints.find((b) => b.id === 'term1-40q-v1');
if (!bp) fail('Missing blueprint term1-40q-v1');
if (exams.length !== 8) fail(`Expected 8 fixed exams (Tests 1-8), got ${exams.length}`);
for (const exam of exams) {
  if (exam.orderedQuestionIds.length !== 40) fail(`Exam ${exam.id} expected 40 questions, got ${exam.orderedQuestionIds.length}`);
  const uniq = new Set(exam.orderedQuestionIds);
  if (uniq.size !== 40) fail(`Exam ${exam.id} contains duplicate question IDs`);
  const sectionCounts = {};
  for (const qid of exam.orderedQuestionIds) {
    const q = qById.get(qid);
    if (!q) { fail(`Exam ${exam.id} missing question ${qid}`); continue; }
    if (!q.examEligible) fail(`Exam ${exam.id} contains non-examEligible question ${qid}`);
    sectionCounts[q.skill] = (sectionCounts[q.skill] || 0) + 1;
  }
  for (const sec of bp.sections) {
    if (sectionCounts[sec.skill] !== sec.count) {
      fail(`Exam ${exam.id} section ${sec.skill} count=${sectionCounts[sec.skill]} != ${sec.count}`);
    }
  }
}

// 9. Verify lessons structure
if (lessons.grammarLessons.length !== 10) fail(`Expected 10 grammar lessons, got ${lessons.grammarLessons.length}`);
if (lessons.speakingTopics.length !== 3) fail(`Expected 3 speaking topics, got ${lessons.speakingTopics.length}`);

if (warnings.length) {
  console.warn('Warnings:\n' + warnings.map((w) => '  - ' + w).join('\n'));
}
if (errors.length) {
  console.error('Validation FAILED:\n' + errors.map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}

const suppCount = allQuestions.filter((q) => q.sourceId === 'v2-practice').length;
console.log('Validation PASSED!');
console.log(`  V1 Baseline questions : ${v1.length} (${Object.entries(bySrc).map(([k, v]) => `${k}:${v}`).join(', ')})`);
console.log(`  V2 Mock Tests 3-8     : ${v2Mocks.length} (6 exams × 40q, examEligible:true)`);
console.log(`  V2 Supplemental       : ${suppCount} (reviewed, examEligible:false)`);
console.log(`  Pending excluded      : ${pending.length} (Ex.15-3, Ex.17, Ex.18)`);
console.log(`  Content groups        : ${groups.length}`);
console.log(`  Vocabulary words      : ${words.length}`);
console.log(`  Verified binary assets: ${manifest.assets.length} (SHA-256 matched)`);
console.log(`  Grammar lessons       : ${lessons.grammarLessons.length}`);
console.log(`  Fixed exams           : ${exams.length} (all 40q 8/6/12/8/6)`);
