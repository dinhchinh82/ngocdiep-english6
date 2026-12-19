import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const BASELINE_HTML = path.join(ROOT, 'baseline', 'v1-index.html');
const MANIFEST_PATH = path.join(ROOT, 'BASELINE_MANIFEST.json');

const baselineManifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const html = fs.readFileSync(BASELINE_HTML, 'utf8');
const htmlHash = crypto.createHash('sha256').update(html).digest('hex');
if (htmlHash !== baselineManifest.files['index.html'].sha256) {
  throw new Error(`baseline/v1-index.html SHA-256 mismatch: got ${htmlHash}`);
}

const match = html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
if (!match) {
  throw new Error('Could not find <script id="data" type="application/json"> in baseline/v1-index.html');
}
const D = JSON.parse(match[1]);

const ensureDir = (p) => fs.mkdirSync(p, { recursive: true });
const writeJson = (rel, obj) => {
  const full = path.join(ROOT, rel);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, JSON.stringify(obj, null, 2) + '\n', 'utf8');
};

// 1. Extract assets and verify SHA-256 & byte size
ensureDir(path.join(ROOT, 'assets', 'signs'));
ensureDir(path.join(ROOT, 'assets', 'audio'));

const ASSET_META = {
  'sign1.png': { id: 'sign1.png', type: 'image', path: './assets/signs/sign1.png', alt: 'Biển báo rửa tay bằng xà phòng', origin: 'school-outline-scan' },
  'sign2.png': { id: 'sign2.png', type: 'image', path: './assets/signs/sign2.png', alt: 'Biển báo cấm hái hoa', origin: 'school-outline-scan' },
  'sign4.png': { id: 'sign4.png', type: 'image', path: './assets/signs/sign4.png', alt: 'Biển báo lối thoát hiểm EXIT', origin: 'school-outline-scan' },
  'hours.png': { id: 'hours.png', type: 'image', path: './assets/signs/hours.png', alt: 'Thông báo giờ mở cửa 8:00 - 16:00', origin: 'school-outline-scan' },
  't1-1.mp3': { id: 't1-1.mp3', type: 'audio', path: './assets/audio/t1-1.mp3', title: 'Test 1 · Listening 1 (Lan – Tet Holiday)', origin: 'mock-test-1-synthetic-tts', synthetic: true },
  't1-2.mp3': { id: 't1-2.mp3', type: 'audio', path: './assets/audio/t1-2.mp3', title: 'Test 1 · Listening 2 (Minh – New School)', origin: 'mock-test-1-synthetic-tts', synthetic: true },
  't2-1.mp3': { id: 't2-1.mp3', type: 'audio', path: './assets/audio/t2-1.mp3', title: 'Test 2 · Listening 1 (Nam – His House)', origin: 'mock-test-2-synthetic-tts', synthetic: true },
  't2-2.mp3': { id: 't2-2.mp3', type: 'audio', path: './assets/audio/t2-2.mp3', title: 'Test 2 · Listening 2 (Mai – Neighbourhood)', origin: 'mock-test-2-synthetic-tts', synthetic: true },
};

const assets = [];
for (const [name, dataUri] of Object.entries(D.assets)) {
  const m = dataUri.match(/^data:([^;]+);base64,([\s\S]+)$/);
  if (!m) throw new Error(`Invalid data URI for asset ${name}`);
  const mime = m[1];
  const buf = Buffer.from(m[2], 'base64');
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  const expected = baselineManifest.assets_embedded_in_index_html[name];
  if (!expected || buf.length !== expected.bytes || sha256 !== expected.sha256 || mime !== expected.mime) {
    throw new Error(`Asset verification failed for ${name}: bytes=${buf.length} sha=${sha256}`);
  }
  const meta = ASSET_META[name];
  const outPath = path.join(ROOT, meta.path.replace(/^\.\//, ''));
  fs.writeFileSync(outPath, buf);
  assets.push({
    ...meta,
    mime,
    bytes: buf.length,
    sha256,
  });
}

// 2. Topics mapping (preserving V1 numeric tags 1..11)
const GRAMMAR_TAG_MAP = {
  1: 'g1',
  2: 'g2',
  3: 'g3',
  4: 'g4',
  5: 'g5',
  6: 'g6',
  7: 'g7',
  8: 'g8',
  9: 'g9',
  10: 'g10',
  11: 'vocab-dialogue',
};

const topics = {
  legacyNumericMap: GRAMMAR_TAG_MAP,
  grammarTopics: [
    { id: 'g1', legacyTag: 1, title: 'Present simple', titleVi: 'Hiện tại đơn', unitIds: ['u1'], isCoreGrammar: true },
    { id: 'g2', legacyTag: 2, title: 'Adverbs of frequency', titleVi: 'Trạng từ tần suất', unitIds: ['u1'], isCoreGrammar: true },
    { id: 'g3', legacyTag: 3, title: 'Possessive case', titleVi: 'Sở hữu cách', unitIds: ['u2'], isCoreGrammar: true },
    { id: 'g4', legacyTag: 4, title: 'Prepositions of place', titleVi: 'Giới từ chỉ vị trí', unitIds: ['u2'], isCoreGrammar: true },
    { id: 'g5', legacyTag: 5, title: 'Present continuous', titleVi: 'Hiện tại tiếp diễn', unitIds: ['u3'], isCoreGrammar: true },
    { id: 'g6', legacyTag: 6, title: 'Comparative adjectives', titleVi: 'So sánh hơn', unitIds: ['u4'], isCoreGrammar: true },
    { id: 'g7', legacyTag: 7, title: 'Countable & uncountable nouns', titleVi: 'Danh từ đếm được & lượng từ', unitIds: ['u5'], isCoreGrammar: true },
    { id: 'g8', legacyTag: 8, title: 'Must / Mustn’t', titleVi: 'Bắt buộc / Cấm đoán', unitIds: ['u5'], isCoreGrammar: true },
    { id: 'g9', legacyTag: 9, title: 'Should / Shouldn’t', titleVi: 'Lời khuyên (nên / không nên)', unitIds: ['u6'], isCoreGrammar: true },
    { id: 'g10', legacyTag: 10, title: 'Some / Any', titleVi: 'Lượng từ some / any', unitIds: ['u6', 'u5'], isCoreGrammar: true },
    { id: 'vocab-dialogue', legacyTag: 11, title: 'Vocabulary & Dialogue', titleVi: 'Từ vựng & giao tiếp', unitIds: ['u1', 'u3', 'u4', 'u5', 'u6'], isCoreGrammar: false },
  ],
  subtopics: [
    { id: 'prepositions-of-time', title: 'Prepositions of time', titleVi: 'Giới từ thời gian (at/on/in/from...to)' },
    { id: 'there-is-are', title: 'There is / There are', titleVi: 'Cấu trúc There is / There are' },
    { id: 'have-has', title: 'Have / Has', titleVi: 'Động từ have / has' },
    { id: 'collocations', title: 'Verb collocations & phrases', titleVi: 'Cụm động từ / tính từ cố định' },
    { id: 'adjective-order', title: 'Adjective order', titleVi: 'Trật tự tính từ (dài/màu sắc)' },
    { id: 'short-responses', title: 'Short responses', titleVi: 'Đáp lại lời chúc / giao tiếp' },
  ],
  themes: [
    { id: 'school', label: 'Trường học', labelEn: 'School' },
    { id: 'house', label: 'Nhà cửa', labelEn: 'House & Rooms' },
    { id: 'friends', label: 'Bạn bè', labelEn: 'Friends' },
    { id: 'places', label: 'Khu phố & nơi chốn', labelEn: 'Places' },
    { id: 'travel', label: 'Thiên nhiên & du lịch', labelEn: 'Travel & Wonders' },
    { id: 'tet', label: 'Tết & lễ hội', labelEn: 'Tet Holiday' },
    { id: 'signs', label: 'Biển báo & thông báo', labelEn: 'Signs & Notices' },
    { id: 'daily-routines', label: 'Sinh hoạt hằng ngày', labelEn: 'Daily Routines' },
  ],
};

// 3. Build Content Groups (exact 22 V1 groups, never merging distinct passages)
const groups = [];
const questionGroupMap = new Map();

const GROUP_DEFS = [
  { id: 'grp-e4', kind: 'notice', title: 'Ex.4 · School announcement (Ha Long Bay trip)', ids: ['e4-1', 'e4-2', 'e4-3', 'e4-4'] },
  { id: 'grp-e5', kind: 'notice', title: 'Ex.5 · English Club announcement', ids: ['e5-1', 'e5-2', 'e5-3', 'e5-4'] },
  { id: 'grp-e6', kind: 'passage', title: 'Ex.6 · Phong Nha – Ke Bang National Park', ids: ['e6-1', 'e6-2', 'e6-3', 'e6-4', 'e6-5', 'e6-6'] },
  { id: 'grp-e7', kind: 'passage', title: 'Ex.7 · Linh’s school', ids: ['e7-1', 'e7-2', 'e7-3', 'e7-4', 'e7-5', 'e7-6'] },
  { id: 'grp-e8', kind: 'passage', title: 'Ex.8 · Nick’s house (email)', ids: ['e8-1', 'e8-2', 'e8-3', 'e8-4', 'e8-5'] },
  { id: 'grp-e9', kind: 'cloze', title: 'Ex.9 · My best friend (cloze)', ids: ['e9-1', 'e9-2', 'e9-3', 'e9-4', 'e9-5', 'e9-6'] },
  { id: 'grp-e10', kind: 'cloze', title: 'Ex.10 · Tet holiday (cloze)', ids: ['e10-1', 'e10-2', 'e10-3', 'e10-4', 'e10-5', 'e10-6'] },
  { id: 'grp-e11', kind: 'sequence', title: 'Ex.11 · Camping trip (sắp xếp đoạn)', ids: ['e11-1', 'e11-2'] },
  { id: 'grp-e12', kind: 'sequence', title: 'Ex.12 · Busy morning before school (sắp xếp đoạn)', ids: ['e12-1', 'e12-2'] },
  { id: 'grp-e13', kind: 'cloze', title: 'Ex.13 · My neighbourhood (điền cụm/câu)', ids: ['e13-1', 'e13-2', 'e13-3', 'e13-4'] },
  { id: 'grp-e14', kind: 'cloze', title: 'Ex.14 · Stilt house (điền cụm/câu)', ids: ['e14-1', 'e14-2', 'e14-3', 'e14-4'] },
  { id: 'grp-e16-2', kind: 'notice', title: 'Ex.16 · Flower sign notice', ids: ['e16-2'] },
  { id: 'grp-e16-3', kind: 'notice', title: 'Ex.16 · Tet holiday shop notice', ids: ['e16-3'] },
  { id: 'grp-e16-4', kind: 'notice', title: 'Ex.16 · Message from Mum', ids: ['e16-4'] },
  { id: 'grp-t1-l1', kind: 'listening', title: 'Test 1 · Listening 1 (Lan – Tet holiday)', ids: ['t1-1', 't1-2', 't1-3', 't1-4'], unitIds: ['u6'], topicIds: ['tet'] },
  { id: 'grp-t1-l2', kind: 'listening', title: 'Test 1 · Listening 2 (Minh – New school)', ids: ['t1-5', 't1-6', 't1-7', 't1-8'], unitIds: ['u1'], topicIds: ['school', 'daily-routines'] },
  { id: 'grp-t1-r1', kind: 'notice', title: 'Test 1 · English Club announcement', ids: ['t1-27', 't1-28'] },
  { id: 'grp-t1-r2', kind: 'passage', title: 'Test 1 · Hoa’s new neighbourhood', ids: ['t1-29', 't1-30', 't1-31', 't1-32'] },
  { id: 'grp-t2-l1', kind: 'listening', title: 'Test 2 · Listening 1 (Nam – His house)', ids: ['t2-1', 't2-2', 't2-3', 't2-4'], unitIds: ['u2'], topicIds: ['house'] },
  { id: 'grp-t2-l2', kind: 'listening', title: 'Test 2 · Listening 2 (Mai – Neighbourhood)', ids: ['t2-5', 't2-6', 't2-7', 't2-8'], unitIds: ['u4'], topicIds: ['places'] },
  { id: 'grp-t2-r1', kind: 'notice', title: 'Test 2 · School trip announcement (Ha Long Bay)', ids: ['t2-27', 't2-28'] },
  { id: 'grp-t2-r2', kind: 'passage', title: 'Test 2 · Visit to Ha Long Bay', ids: ['t2-29', 't2-30', 't2-31', 't2-32'] },
];

const qById = new Map(D.questions.map((q) => [q.id, q]));
for (const def of GROUP_DEFS) {
  const firstQ = qById.get(def.ids[0]);
  if (!firstQ) throw new Error(`Missing question ${def.ids[0]} for group ${def.id}`);
  const group = {
    id: def.id,
    kind: def.kind,
    title: def.title,
    text: firstQ.context || undefined,
    audioRef: firstQ.audio || undefined,
    transcript: firstQ.transcript || undefined,
    questionIds: def.ids,
    atomic: true,
    ordered: true,
    ...(def.unitIds ? { unitIds: def.unitIds } : {}),
    ...(def.topicIds ? { topicIds: def.topicIds } : {}),
  };
  groups.push(group);
  for (const qid of def.ids) {
    questionGroupMap.set(qid, def.id);
  }
}

// 4. Grounded Unit, Topic, Grammar & Phonetics tagging
const QUESTION_TAGS = {
  // Ex.1 sound pairs mapped per curriculum page 1
  'e1-1': { u: ['u1'], t: ['school'], p: 'sound', sp: '/ɑː/-/ʌ/' },
  'e1-2': { u: ['u1'], t: ['school'], p: 'sound', sp: '/ɑː/-/ʌ/' },
  'e1-3': { u: ['u2'], t: ['school'], p: 'sound', sp: '/s/-/z/-/ɪz/' },
  'e1-4': { u: ['u2'], t: ['house'], p: 'sound', sp: '/s/-/z/-/ɪz/' },
  'e1-5': { u: ['u3'], t: ['school'], p: 'sound', sp: '/b/-/p/' },
  'e1-6': { u: ['u3'], t: ['house'], p: 'sound', sp: '/b/-/p/' },
  'e1-7': { u: ['u4'], t: ['places'], p: 'sound', sp: '/ɪ/-/iː/' },
  'e1-8': { u: ['u4'], t: ['places'], p: 'sound', sp: '/ɪ/-/iː/' },
  'e1-9': { u: ['u5'], t: ['travel'], p: 'sound', sp: '/t/-/d/' },
  'e1-10': { u: ['u6'], t: ['tet'], p: 'sound', sp: '/s/-/ʃ/' },
  'e1-11': { u: ['u2'], t: ['house'], p: 'sound', sp: '/s/-/z/-/ɪz/' },
  'e1-12': { u: ['u2', 'u6'], t: ['tet'], p: 'sound', sp: '/s/-/z/-/ɪz/' },
  'e1-13': { u: ['u2', 'u5'], t: ['travel'], p: 'sound', sp: '/s/-/z/-/ɪz/' },
  'e1-14': { u: ['u2'], t: ['house'], p: 'sound', sp: '/s/-/z/-/ɪz/' },
  'e1-15': { u: ['u2'], t: ['places'], p: 'sound', sp: '/s/-/z/-/ɪz/' },
  // Ex.3 grounded unit/topic/subtopic tags
  'e3-1': { u: ['u1'], t: ['school', 'daily-routines'] },
  'e3-2': { u: ['u1'], t: ['school', 'daily-routines'] },
  'e3-3': { u: ['u2'], t: ['house'] },
  'e3-4': { u: ['u2'], t: ['house'] },
  'e3-5': { u: ['u3'], t: ['friends', 'places'] },
  'e3-6': { u: ['u3'], t: ['school'] },
  'e3-7': { u: ['u2', 'u4'], t: ['house'] },
  'e3-8': { u: ['u4'], t: ['places'] },
  'e3-9': { u: ['u5'], t: ['travel'] },
  'e3-10': { u: ['u5'], t: ['travel'] },
  'e3-11': { u: ['u6'], t: ['tet'] },
  'e3-12': { u: ['u6'], t: ['tet'] },
  'e3-13': { u: ['u1'], t: ['daily-routines'] },
  'e3-14': { u: ['u3'], t: ['friends'] },
  'e3-15': { u: ['u6'], t: ['tet'] },
  'e3-16': { u: ['u5'], t: ['daily-routines'] },
  'e3-17': { u: ['u3', 'u5'], t: ['friends'] },
  'e3-18': { u: ['u5'], t: ['daily-routines'] },
  'e3-19': { u: ['u1', 'u5'], t: ['school'] },
  'e3-20': { u: ['u3'], t: ['friends'], sub: ['have-has'] },
  'e3-21': { u: ['u2'], t: ['house'], sub: ['there-is-are'] },
  'e3-22': { u: ['u4'], t: ['places'] },
  'e3-23': { u: ['u5'], t: ['travel'] },
  'e3-24': { u: ['u6'], t: ['tet'], sub: ['short-responses'] },
  'e3-25': { u: ['u4'], t: ['school'] },
  // Ex.4 - Ex.20
  'e4-1': { u: ['u5'], t: ['school', 'travel', 'signs'], g: [], sub: ['prepositions-of-time'] },
  'e4-2': { u: ['u5'], t: ['school', 'travel', 'signs'], g: [], sub: ['prepositions-of-time'] },
  'e4-3': { u: ['u5'], t: ['school', 'travel', 'signs'], g: ['g10'] },
  'e4-4': { u: ['u5'], t: ['school', 'travel', 'signs'], g: ['g8'] },
  'e5-1': { u: ['u1'], t: ['school', 'signs'], sub: ['prepositions-of-time'] },
  'e5-2': { u: ['u1', 'u2'], t: ['school', 'signs'], g: ['g4'] },
  'e5-3': { u: ['u1'], t: ['school', 'signs'], sub: ['collocations'] },
  'e5-4': { u: ['u1', 'u6'], t: ['school', 'signs'], g: ['g10'] },
  'e15-1': { u: ['u5'], t: ['signs'] },
  'e15-2': { u: ['u5'], t: ['signs'] },
  'e15-4': { u: ['u4'], t: ['signs'] },
  'e16-1': { u: ['u4'], t: ['signs', 'places'] },
  'e16-2': { u: ['u5'], t: ['signs'] },
  'e16-3': { u: ['u6'], t: ['signs', 'tet'] },
  'e16-4': { u: ['u2'], t: ['signs', 'house'] },
  'e19-1': { u: ['u4'], t: ['house'], g: ['g6'] },
  'e19-2': { u: ['u5'], t: ['school', 'signs'], g: ['g8'] },
  'e19-3': { u: ['u2'], t: ['school'], g: ['g3'] },
  'e19-4': { u: ['u6'], t: ['tet'], g: ['g9'] },
  'e19-5': { u: ['u1', 'u5'], t: ['school'], g: ['g7'], sub: ['there-is-are', 'have-has'] },
  'e19-6': { u: ['u1', 'u2'], t: ['school'], g: ['g7'], sub: ['there-is-are', 'have-has'] },
  'e20-1': { u: ['u6'], t: ['tet'], g: ['g9'] },
  'e20-2': { u: ['u1'], t: ['daily-routines'], g: ['g1', 'g2'] },
  'e20-3': { u: ['u5', 'u6'], t: ['house'], g: ['g7', 'g10'], sub: ['there-is-are'] },
  'e20-4': { u: ['u1'], t: ['daily-routines'], g: ['g1'], sub: ['prepositions-of-time'] },
  'e20-5': { u: ['u4'], t: ['places'], g: ['g6'] },
  'e20-6': { u: ['u3'], t: ['daily-routines'], g: ['g5'] },
  // Extra grammar g1..g9
  'g1': { u: ['u1'], t: ['daily-routines'] },
  'g2': { u: ['u1'], t: ['school', 'daily-routines'] },
  'g3': { u: ['u2'], t: ['house'] },
  'g4': { u: ['u2'], t: ['house'] },
  'g5': { u: ['u5'], t: ['daily-routines'] },
  'g6': { u: ['u5'], t: ['house'] },
  'g7': { u: ['u6'], t: ['school'] },
  'g8': { u: ['u6'], t: ['daily-routines'] },
  'g9': { u: ['u6'], t: ['daily-routines'] },
  // Test 1
  't1-9': { u: ['u1'], t: ['school'], p: 'sound', sp: '/ɑː/-/ʌ/' },
  't1-10': { u: ['u2'], t: ['school'], p: 'sound', sp: '/s/-/z/-/ɪz/' },
  't1-11': { u: ['u3'], t: ['travel'], p: 'sound', sp: '/b/-/p/' },
  't1-12': { u: ['u4'], t: ['places'], p: 'sound', sp: '/ɪ/-/iː/' },
  't1-13': { u: ['u1'], p: 'stress' },
  't1-14': { u: ['u5'], p: 'stress' },
  't1-15': { u: ['u1'], t: ['daily-routines'] },
  't1-16': { u: ['u1'], t: ['school', 'daily-routines'] },
  't1-17': { u: ['u2'], t: ['house'] },
  't1-18': { u: ['u2', 'u4'], t: ['places'] },
  't1-19': { u: ['u3'], t: ['daily-routines'] },
  't1-20': { u: ['u4'], t: ['places'] },
  't1-21': { u: ['u5'], t: ['daily-routines'] },
  't1-22': { u: ['u5'], t: ['places'] },
  't1-23': { u: ['u6'], t: ['tet'] },
  't1-24': { u: ['u5'], t: ['travel'] },
  't1-25': { u: ['u3'], t: ['friends'] },
  't1-26': { u: ['u3'], t: ['friends'], sub: ['collocations'] },
  't1-27': { u: ['u1'], t: ['school', 'signs'], sub: ['prepositions-of-time'] },
  't1-28': { u: ['u1', 'u6'], t: ['school', 'signs'], g: ['g10'] },
  't1-29': { u: ['u4'], t: ['places'] },
  't1-30': { u: ['u4'], t: ['places'] },
  't1-31': { u: ['u4'], t: ['places'] },
  't1-32': { u: ['u4'], t: ['places'] },
  't1-33': { u: ['u1', 'u5'], t: ['school', 'signs'], g: ['g8'] },
  't1-34': { u: ['u1'], t: ['school', 'daily-routines'] },
  't1-35': { u: ['u4'], t: ['house'], g: ['g6'] },
  't1-36': { u: ['u5', 'u6'], t: ['travel'], g: ['g9'] },
  't1-37': { u: ['u2'], t: ['friends'], g: ['g3'] },
  't1-38': { u: ['u1'], t: ['daily-routines'], g: ['g1', 'g2'] },
  't1-39': { u: ['u5', 'u6'], t: ['daily-routines'], g: ['g7', 'g10'], sub: ['there-is-are'] },
  't1-40': { u: ['u3'], t: ['daily-routines'], g: ['g5'] },
  // Test 2
  't2-9': { u: ['u1'], t: ['school'], p: 'sound', sp: '/ɑː/-/ʌ/' },
  't2-10': { u: ['u2'], t: ['house'], p: 'sound', sp: '/s/-/z/-/ɪz/' },
  't2-11': { u: ['u4'], t: ['places'], p: 'sound', sp: '/ɪ/-/iː/' },
  't2-12': { u: ['u6'], t: ['daily-routines'], p: 'sound', sp: '/s/-/ʃ/' },
  't2-13': { u: ['u3'], p: 'stress' },
  't2-14': { u: ['u4', 'u6'], p: 'stress' },
  't2-15': { u: ['u1'], t: ['daily-routines'] },
  't2-16': { u: ['u3'], t: ['daily-routines'] },
  't2-17': { u: ['u2'], t: ['house'] },
  't2-18': { u: ['u4'], t: ['places'] },
  't2-19': { u: ['u4'], t: ['school'] },
  't2-20': { u: ['u5'], t: ['daily-routines'] },
  't2-21': { u: ['u1', 'u5'], t: ['school'] },
  't2-22': { u: ['u6'], t: ['house'] },
  't2-23': { u: ['u5'], t: ['travel'] },
  't2-24': { u: ['u6'], t: ['tet'] },
  't2-25': { u: ['u5'], t: ['travel'] },
  't2-26': { u: ['u6'], t: ['tet'], sub: ['short-responses'] },
  't2-27': { u: ['u5'], t: ['school', 'travel', 'signs'], sub: ['prepositions-of-time'] },
  't2-28': { u: ['u5'], t: ['school', 'travel', 'signs'], g: ['g10'] },
  't2-29': { u: ['u5'], t: ['travel'] },
  't2-30': { u: ['u5'], t: ['travel'] },
  't2-31': { u: ['u5'], t: ['travel'] },
  't2-32': { u: ['u5'], t: ['travel'] },
  't2-33': { u: ['u6'], t: ['signs', 'tet'] },
  't2-34': { u: ['u2', 'u3'], t: ['daily-routines'] },
  't2-35': { u: ['u1', 'u2'], t: ['school'], g: ['g7'], sub: ['there-is-are', 'have-has'] },
  't2-36': { u: ['u5'], t: ['places', 'signs'], g: ['g8'] },
  't2-37': { u: ['u1', 'u5'], t: ['school'], g: ['g7'], sub: ['there-is-are', 'have-has'] },
  't2-38': { u: ['u3'], t: ['friends'], sub: ['have-has', 'adjective-order'] },
  't2-39': { u: ['u1', 'u6'], t: ['school'], g: ['g7', 'g10'], sub: ['there-is-are'] },
  't2-40': { u: ['u6'], t: ['tet'], g: ['g9'] },
};

const EXERCISE_DEFAULTS = {
  2: { p: 'stress', u: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'] },
  6: { u: ['u5'], t: ['travel'] },
  7: { u: ['u1'], t: ['school', 'daily-routines'] },
  8: { u: ['u2'], t: ['house'] },
  9: { u: ['u3'], t: ['friends'] },
  10: { u: ['u6'], t: ['tet'] },
  11: { u: ['u5'], t: ['travel'] },
  12: { u: ['u1'], t: ['school', 'daily-routines'] },
  13: { u: ['u4'], t: ['places'] },
  14: { u: ['u2'], t: ['house'] },
};

const UNIT_THEMES = {
  1: ['school', 'daily-routines'],
  2: ['house'],
  3: ['friends'],
  4: ['places'],
  5: ['travel'],
  6: ['tet'],
};

const ORIGIN_MAP = {
  school: 'school-outline-typed',
  test1: 'mock-test-1',
  test2: 'mock-test-2',
  vocab: 'vocab-supplement',
  extra: 'grammar-supplement',
};

const convertQuestion = (q) => {
  const tag = QUESTION_TAGS[q.id] || {};
  const exDef = q.exercise ? (EXERCISE_DEFAULTS[q.exercise] || {}) : {};
  const groupId = questionGroupMap.get(q.id);

  let unitIds = tag.u || (q.unit ? [`u${q.unit}`] : exDef.u || []);
  let topicIds = tag.t || (q.unit ? UNIT_THEMES[q.unit] || [] : exDef.t || []);
  const grammarIds = [];
  if (Array.isArray(q.topics)) {
    for (const num of q.topics) {
      const mapped = GRAMMAR_TAG_MAP[num];
      if (mapped && !grammarIds.includes(mapped)) grammarIds.push(mapped);
    }
  }
  if (Array.isArray(tag.g)) {
    for (const gid of tag.g) {
      if (!grammarIds.includes(gid)) grammarIds.push(gid);
    }
  }
  // Listening group unit/topic inheritance
  if (groupId) {
    const grp = GROUP_DEFS.find((g) => g.id === groupId);
    if (grp?.unitIds && !unitIds.length) unitIds = grp.unitIds;
    if (grp?.topicIds && !topicIds.length) topicIds = grp.topicIds;
  }

  const options = q.options.map((text, idx) => ({
    id: `${q.id}:opt${idx}`,
    text,
  }));
  const acceptedIndices = [q.answer, ...(q.also || [])];
  const acceptedOptionIds = [...new Set(acceptedIndices.map((idx) => `${q.id}:opt${idx}`))];

  const locator = q.exercise
    ? `Ex.${q.exercise} Q${q.number}`
    : q.unit
      ? `Unit ${q.unit} · #${q.number}`
      : q.source === 'test1'
        ? `Practice Test 1 · Q${q.number}`
        : q.source === 'test2'
          ? `Practice Test 2 · Q${q.number}`
          : `Extra · ${q.id}`;

  const result = {
    id: q.id,
    revision: 1,
    curriculumId: 'english6-term1',
    sourceId: q.source,
    sourceNumber: q.number,
    ...(q.exercise != null ? { exercise: q.exercise } : {}),
    skill: q.category,
    kind: q.options.length === 2 ? 'tf' : 'mcq',
    unitIds: [...new Set(unitIds)],
    topicIds: [...new Set(topicIds)],
    grammarIds,
    ...(tag.sub ? { subtopicIds: tag.sub } : {}),
    ...(q.unit ? { wordIds: [`w-u${q.unit}-${q.number}`] } : {}),
    ...(tag.p || exDef.p ? { phoneticsSubskill: tag.p || exDef.p } : {}),
    ...(tag.sp ? { soundPair: tag.sp } : {}),
    difficulty: 'unknown',
    prompt: q.q,
    options,
    answerSpec: {
      type: 'choice',
      acceptedOptionIds,
    },
    explanationVi: q.why,
    ...(groupId ? { groupId } : {}),
    ...(q.context && !groupId ? { inlineContext: q.context } : {}),
    ...(q.image ? { imageRef: q.image } : {}),
    ...(q.audio ? { audioRef: q.audio } : {}),
    maxPoints: 0.25,
    status: 'reviewed',
    examEligible: true,
    provenance: {
      origin: ORIGIN_MAP[q.source],
      locator,
      note: 'Đáp án tham khảo (không phải đáp án chính thức của nhà trường).',
    },
  };
  return result;
};

const school = D.questions.filter((q) => q.source === 'school').map(convertQuestion);
const mock01 = D.questions.filter((q) => q.source === 'test1').map(convertQuestion);
const mock02 = D.questions.filter((q) => q.source === 'test2').map(convertQuestion);
const vocabulary = D.questions.filter((q) => q.source === 'vocab').map(convertQuestion);
const extra = D.questions.filter((q) => q.source === 'extra').map(convertQuestion);

// 5. Pending questions (Ex.15-3 unclear, Ex.17-18 missing school audio) - EXCLUDED from graded pool
const pending = [
  {
    id: 'pending-e15-3',
    sourceId: 'school',
    exercise: 15,
    sourceNumber: 3,
    skill: 'reading',
    prompt: 'What does Sign 3 mean?',
    status: 'needs_source',
    examEligible: false,
    reason: 'Ảnh biển báo gốc quá mờ trong bản scan đề cương, không đủ căn cứ để chấm điểm.',
    provenance: { origin: 'school-outline-typed', locator: 'Ex.15 Q3' },
  },
  ...['Mi\'s dad usually buys before Tet?', 'Who makes banh chung with Mi\'s mum?', 'Where does Mi\'s family go on the second day of Tet?', 'What is Mi\'s family doing on New Year\'s Eve this year?'].map((prompt, idx) => ({
    id: `pending-e17-${idx + 1}`,
    sourceId: 'school',
    exercise: 17,
    sourceNumber: idx + 1,
    skill: 'listening',
    prompt,
    status: 'needs_source',
    examEligible: false,
    reason: 'Đề cương nhà trường không kèm audio hoặc transcript cho Ex.17 (Mi talking about Tet).',
    provenance: { origin: 'school-outline-typed', locator: `Ex.17 Q${idx + 1}` },
  })),
  ...[
    'Duy\'s school has a computer room.',
    'Duy goes to school by bus.',
    'Classes finish at 11:30.',
    'Duy\'s favourite subject is History.',
    'Duy does judo on Fridays.',
  ].map((prompt, idx) => ({
    id: `pending-e18-${idx + 1}`,
    sourceId: 'school',
    exercise: 18,
    sourceNumber: idx + 1,
    skill: 'listening',
    prompt,
    status: 'needs_source',
    examEligible: false,
    reason: 'Đề cương nhà trường không kèm audio hoặc transcript cho Ex.18 (Duy talking about his new school).',
    provenance: { origin: 'school-outline-typed', locator: `Ex.18 Q${idx + 1}` },
  })),
];

// 6. Enrich 63 vocabulary words with POS, IPA, examples (grounded in Grade 6 Term 1 curriculum)
const WORD_ENRICH = {
  // Unit 1: My New School (10)
  'subject': { pos: 'n', ipa: '/ˈsʌbdʒɪkt/', exEn: 'My favourite subject is English.', exVi: 'Môn học yêu thích của em là Tiếng Anh.' },
  'uniform': { pos: 'n', ipa: '/ˈjuːnɪfɔːm/', exEn: 'Students wear uniforms from Monday to Friday.', exVi: 'Học sinh mặc đồng phục từ thứ Hai đến thứ Sáu.' },
  'lesson': { pos: 'n', ipa: '/ˈlesn/', exEn: 'Her lessons are always interesting.', exVi: 'Các tiết học của cô ấy luôn thú vị.' },
  'canteen': { pos: 'n', ipa: '/kænˈtiːn/', exEn: 'We have lunch in the school canteen.', exVi: 'Chúng em ăn trưa ở căng tin trường.' },
  'library': { pos: 'n', ipa: '/ˈlaɪbrəri/', exEn: 'My school has a big library.', exVi: 'Trường em có một thư viện lớn.' },
  'schoolyard': { pos: 'n', ipa: '/ˈskuːljɑːd/', exEn: 'Look! Mai is riding her bike in the schoolyard.', exVi: 'Nhìn kìa! Mai đang đạp xe trong sân trường.' },
  'calculator': { pos: 'n', ipa: '/ˈkælkjuleɪtə(r)/', exEn: 'I bring a calculator to Maths class.', exVi: 'Em mang máy tính cầm tay đến tiết Toán.' },
  'do judo': { pos: 'phr', ipa: '/duː ˈdʒuːdəʊ/', exEn: 'How often does your brother do judo?', exVi: 'Anh trai bạn tập judo bao lâu một lần?' },
  'play badminton': { pos: 'phr', ipa: '/pleɪ ˈbædmɪntən/', exEn: 'My sister often plays badminton after school.', exVi: 'Chị gái em thường chơi cầu lông sau giờ học.' },
  'after-school activities': { pos: 'phr', ipa: '/ˈɑːftə skuːl ækˈtɪvətiz/', exEn: 'In the afternoon, I join after-school activities.', exVi: 'Buổi chiều, em tham gia các hoạt động sau giờ học.' },
  // Unit 2: My House (10)
  'town house': { pos: 'n', ipa: '/ˈtaʊn haʊs/', exEn: 'A town house is often smaller than a villa.', exVi: 'Một ngôi nhà phố thường nhỏ hơn biệt thự.' },
  'villa': { pos: 'n', ipa: '/ˈvɪlə/', exEn: 'They live in a big villa with a garden.', exVi: 'Họ sống trong một biệt thự lớn có vườn.' },
  'apartment': { pos: 'n', ipa: '/əˈpɑːtmənt/', exEn: 'Do you live in a town house or an apartment?', exVi: 'Bạn sống ở nhà phố hay căn hộ?' },
  'stilt house': { pos: 'n', ipa: '/stɪlt haʊs/', exEn: 'Hoa lives with her family in a stilt house in Lao Cai.', exVi: 'Hoa sống cùng gia đình trong một ngôi nhà sàn ở Lào Cai.' },
  'bedroom': { pos: 'n', ipa: '/ˈbedruːm/', exEn: 'My favourite room is my bedroom.', exVi: 'Căn phòng yêu thích của em là phòng ngủ.' },
  'cupboard': { pos: 'n', ipa: '/ˈkʌbəd/', exEn: 'There are dishes in the cupboard.', exVi: 'Có bát đĩa trong tủ đựng đồ.' },
  'bookshelf': { pos: 'n', ipa: '/ˈbʊkʃelf/', exEn: 'There is a bookshelf next to my desk.', exVi: 'Có một giá sách cạnh bàn học của em.' },
  'wardrobe': { pos: 'n', ipa: '/ˈwɔːdrəʊb/', exEn: 'My clothes are in the wardrobe.', exVi: 'Quần áo của em ở trong tủ quần áo.' },
  'balcony': { pos: 'n', ipa: '/ˈbælkəni/', exEn: 'I can see the mountains from the balcony.', exVi: 'Em có thể ngắm núi từ ban công.' },
  'ground floor': { pos: 'n', ipa: '/ˌɡraʊnd ˈflɔː(r)/', exEn: 'The kitchen is on the ground floor.', exVi: 'Nhà bếp ở tầng trệt.' },
  // Unit 3: My Friends (10)
  'helpful': { pos: 'adj', ipa: '/ˈhelpfl/', exEn: 'My best friend is very helpful.', exVi: 'Bạn thân của em rất hay giúp đỡ.' },
  'clever': { pos: 'adj', ipa: '/ˈklevə(r)/', exEn: 'She is clever and good at Maths.', exVi: 'Bạn ấy thông minh và giỏi Toán.' },
  'patient': { pos: 'adj', ipa: '/ˈpeɪʃnt/', exEn: 'Our English teacher is very patient.', exVi: 'Cô giáo tiếng Anh của chúng em rất kiên nhẫn.' },
  'polite': { pos: 'adj', ipa: '/pəˈlaɪt/', exEn: 'Nam is polite to everyone.', exVi: 'Nam lịch sự với mọi người.' },
  'confident': { pos: 'adj', ipa: '/ˈkɒnfɪdənt/', exEn: 'She is confident when speaking English.', exVi: 'Bạn ấy tự tin khi nói tiếng Anh.' },
  'talkative': { pos: 'adj', ipa: '/ˈtɔːkətɪv/', exEn: 'My classmate is funny and talkative.', exVi: 'Bạn cùng lớp em vui tính và hay nói.' },
  'shy': { pos: 'adj', ipa: '/ʃaɪ/', exEn: 'He is a little shy with new friends.', exVi: 'Bạn ấy hơi nhút nhát với bạn mới.' },
  'funny': { pos: 'adj', ipa: '/ˈfʌni/', exEn: 'Mai is funny; she always makes everyone laugh.', exVi: 'Mai hài hước; bạn ấy luôn làm mọi người cười.' },
  'creative': { pos: 'adj', ipa: '/kriˈeɪtɪv/', exEn: 'She is creative and loves drawing.', exVi: 'Bạn ấy sáng tạo và thích vẽ.' },
  'long black hair': { pos: 'phr', ipa: '/lɒŋ blæk heə(r)/', exEn: 'My friend has long black hair.', exVi: 'Bạn của em có mái tóc đen dài.' },
  // Unit 4: My Neighbourhood (10)
  'neighbourhood': { pos: 'n', ipa: '/ˈneɪbəhʊd/', exEn: 'I live in a peaceful neighbourhood.', exVi: 'Em sống ở một khu phố yên bình.' },
  'historic': { pos: 'adj', ipa: '/hɪˈstɒrɪk/', exEn: 'My neighbourhood is very historic with old houses.', exVi: 'Khu phố của em rất có tính lịch sử với những ngôi nhà cổ.' },
  'narrow': { pos: 'adj', ipa: '/ˈnærəʊ/', exEn: 'This street is narrower than that street.', exVi: 'Con phố này hẹp hơn con phố kia.' },
  'noisy': { pos: 'adj', ipa: '/ˈnɔɪzi/', exEn: 'My street is noisy because there are lots of cars.', exVi: 'Đường nhà em ồn ào vì có nhiều xe.' },
  'peaceful': { pos: 'adj', ipa: '/ˈpiːsfl/', exEn: 'I like the park because it is peaceful.', exVi: 'Em thích công viên vì nơi đó yên bình.' },
  'crowded': { pos: 'adj', ipa: '/ˈkraʊdɪd/', exEn: 'The market is often crowded at weekends.', exVi: 'Chợ thường đông đúc vào cuối tuần.' },
  'temple': { pos: 'n', ipa: '/ˈtempl/', exEn: 'There is a temple near the park.', exVi: 'Có một ngôi đền gần công viên.' },
  'market': { pos: 'n', ipa: '/ˈmɑːkɪt/', exEn: 'There is a market near my house.', exVi: 'Có một khu chợ gần nhà em.' },
  'city centre': { pos: 'n', ipa: '/ˈsɪti ˈsentə(r)/', exEn: 'My school is in the city centre.', exVi: 'Trường em ở trung tâm thành phố.' },
  'go for a walk': { pos: 'phr', ipa: '/ɡəʊ fɔːr ə wɔːk/', exEn: 'My grandparents go for a walk in the park.', exVi: 'Ông bà em đi dạo trong công viên.' },
  // Unit 5: Natural Wonders (12)
  'natural wonder': { pos: 'n', ipa: '/ˈnætʃrəl ˈwʌndə(r)/', exEn: 'Ha Long Bay is a famous natural wonder.', exVi: 'Vịnh Hạ Long là một kỳ quan thiên nhiên nổi tiếng.' },
  'cave': { pos: 'n', ipa: '/keɪv/', exEn: 'Son Doong Cave is very large.', exVi: 'Hang Sơn Đoòng rất lớn.' },
  'waterfall': { pos: 'n', ipa: '/ˈwɔːtəfɔːl/', exEn: 'We saw a beautiful waterfall in the forest.', exVi: 'Chúng em thấy một thác nước đẹp trong rừng.' },
  'island': { pos: 'n', ipa: '/ˈaɪlənd/', exEn: 'Visitors can take a boat trip to see the islands.', exVi: 'Du khách có thể đi thuyền để ngắm các hòn đảo.' },
  'forest': { pos: 'n', ipa: '/ˈfɒrɪst/', exEn: 'There is a forest inside Son Doong Cave.', exVi: 'Có một khu rừng bên trong hang Sơn Đoòng.' },
  'desert': { pos: 'n', ipa: '/ˈdezət/', exEn: 'It is very hot and dry in a desert.', exVi: 'Ở sa mạc rất nóng và khô.' },
  'compass': { pos: 'n', ipa: '/ˈkʌmpəs/', exEn: 'We use a compass to find the right direction.', exVi: 'Chúng ta dùng la bàn để tìm đúng phương hướng.' },
  'plaster': { pos: 'n', ipa: '/ˈplɑːstə(r)/', exEn: 'Take some plasters on your camping trip.', exVi: 'Hãy mang theo vài miếng băng cá nhân khi đi cắm trại.' },
  'torch': { pos: 'n', ipa: '/tɔːtʃ/', exEn: 'You should bring a torch to explore the caves.', exVi: 'Em nên mang đèn pin khi khám phá hang động.' },
  'sun cream': { pos: 'n', ipa: '/ˈsʌn kriːm/', exEn: 'Please bring a hat and some sun cream.', exVi: 'Vui lòng mang theo mũ và một ít kem chống nắng.' },
  'sleeping bag': { pos: 'n', ipa: '/ˈsliːpɪŋ bæɡ/', exEn: 'He puts a sleeping bag in his backpack.', exVi: 'Cậu ấy bỏ túi ngủ vào ba lô.' },
  'tour guide': { pos: 'n', ipa: '/ˈtʊə ɡaɪd/', exEn: 'Visitors must stay with the tour guide.', exVi: 'Du khách phải đi cùng hướng dẫn viên.' },
  // Unit 6: Our Tet Holiday (11)
  'peach blossom': { pos: 'n', ipa: '/ˈpiːtʃ blɒsəm/', exEn: 'My father buys a peach blossom tree before Tet.', exVi: 'Bố em mua một cây hoa đào trước Tết.' },
  'kumquat tree': { pos: 'n', ipa: '/ˈkʌmkwɒt triː/', exEn: 'People buy kumquat trees to decorate their houses.', exVi: 'Mọi người mua cây quất để trang trí nhà.' },
  'lucky money': { pos: 'n', ipa: '/ˈlʌki ˈmʌni/', exEn: 'Children receive lucky money in red envelopes.', exVi: 'Trẻ em nhận tiền lì xì trong phong bao đỏ.' },
  'red envelope': { pos: 'n', ipa: '/red ˈenvələʊp/', exEn: 'Lucky money is in red envelopes.', exVi: 'Tiền lì xì được để trong phong bao đỏ.' },
  'fireworks': { pos: 'n', ipa: '/ˈfaɪəwɜːks/', exEn: 'We are watching fireworks on New Year’s Eve.', exVi: 'Chúng em sẽ xem pháo hoa vào đêm giao thừa.' },
  'decorate': { pos: 'v', ipa: '/ˈdekəreɪt/', exEn: 'Before Tet, people clean and decorate their houses.', exVi: 'Trước Tết, mọi người dọn dẹp và trang trí nhà cửa.' },
  'relatives': { pos: 'n', ipa: '/ˈrelətɪvz/', exEn: 'We visit our relatives at Tet.', exVi: 'Chúng em thăm họ hàng vào dịp Tết.' },
  'grandparents': { pos: 'n', ipa: '/ˈɡrænpeərənts/', exEn: 'We are visiting our grandparents next Sunday.', exVi: 'Chúng em sẽ thăm ông bà vào Chủ nhật tới.' },
  'pagoda': { pos: 'n', ipa: '/pəˈɡəʊdə/', exEn: 'On the first day of Tet, my family goes to the pagoda.', exVi: 'Vào mùng Một Tết, gia đình em đi chùa.' },
  'New Year’s Eve': { pos: 'n', ipa: '/ˌnjuː jɪəz ˈiːv/', exEn: 'We watch fireworks on New Year’s Eve.', exVi: 'Chúng em xem pháo hoa vào đêm giao thừa.' },
  'good luck': { pos: 'n', ipa: '/ɡʊd lʌk/', exEn: 'Tet wishes bring good luck and happiness.', exVi: 'Lời chúc Tết mang lại may mắn và hạnh phúc.' },
};

const words = [];
D.vocab.forEach((v, uIdx) => {
  const unitNum = uIdx + 1;
  v.words.forEach(([en, vi], wIdx) => {
    const enrich = WORD_ENRICH[en] || {};
    words.push({
      id: `w-u${unitNum}-${wIdx + 1}`,
      unitIds: [`u${unitNum}`],
      en,
      vi,
      pos: enrich.pos || '',
      ipa: enrich.ipa || '',
      exampleEn: enrich.exEn || '',
      exampleVi: enrich.exVi || '',
      linkedQuestionId: `v${unitNum}-${wIdx + 1}`,
      status: 'reviewed',
      origin: 'vocab-supplement-v1',
    });
  });
});

const usefulPhrases = [
  { en: 'do homework / do judo', vi: 'làm bài tập / tập judo' },
  { en: 'play football / play games', vi: 'chơi bóng đá / chơi trò chơi' },
  { en: 'be good at drawing', vi: 'giỏi vẽ' },
  { en: 'from Monday to Friday', vi: 'từ thứ Hai đến thứ Sáu' },
  { en: 'next to the library', vi: 'bên cạnh thư viện' },
  { en: 'on Saturday / at 7 a.m. / in January', vi: 'vào thứ Bảy / lúc 7 giờ sáng / vào tháng Một' },
  { en: 'Happy New Year! – The same to you!', vi: 'Chúc mừng năm mới! – Bạn cũng vậy nhé!' },
];

const synonymsAntonyms = [
  { expr: 'peaceful ≈ quiet, calm (yên tĩnh) ↔ noisy (ồn ào)', unitIds: ['u4'] },
  { expr: 'amazing ≈ wonderful (tuyệt vời)', unitIds: ['u5'] },
  { expr: 'interesting (thú vị) ↔ boring (nhàm chán)', unitIds: ['u1'] },
  { expr: 'big (lớn) ↔ small (nhỏ); narrow (hẹp) ↔ wide (rộng)', unitIds: ['u4'] },
];

// 7. Curriculum (Units 1-6)
const curriculum = {
  id: 'english6-term1',
  title: 'Tiếng Anh 6 · Học kỳ I (2026–2027)',
  shortTitle: 'English 6 · Term 1',
  units: [
    {
      id: 'u1',
      number: 1,
      title: 'My New School',
      titleVi: 'Ngôi trường mới của em',
      grammarIds: ['g1', 'g2'],
      soundFocus: '/ɑː/ – /ʌ/',
      soundExamples: 'smart, park, scarf – mother, brother, Monday',
      themes: ['school', 'daily-routines'],
      speakingIds: [],
    },
    {
      id: 'u2',
      number: 2,
      title: 'My House',
      titleVi: 'Ngôi nhà của em',
      grammarIds: ['g3', 'g4'],
      soundFocus: '/s/ – /z/ – /ɪz/',
      soundExamples: 'books /s/; bags /z/; watches /ɪz/',
      themes: ['house'],
      speakingIds: [],
    },
    {
      id: 'u3',
      number: 3,
      title: 'My Friends',
      titleVi: 'Những người bạn của em',
      grammarIds: ['g5'],
      soundFocus: '/b/ – /p/',
      soundExamples: 'beach, bathroom – palace, ponytail (câm: climb, cupboard)',
      themes: ['friends'],
      speakingIds: ['sp-friends'],
    },
    {
      id: 'u4',
      number: 4,
      title: 'My Neighbourhood',
      titleVi: 'Khu phố của em',
      grammarIds: ['g6'],
      soundFocus: '/ɪ/ – /iː/',
      soundExamples: 'cinema, historic – cheap, street, peaceful',
      themes: ['places'],
      speakingIds: ['sp-neighbourhood'],
    },
    {
      id: 'u5',
      number: 5,
      title: 'Natural Wonders of Viet Nam',
      titleVi: 'Kỳ quan thiên nhiên Việt Nam',
      grammarIds: ['g7', 'g8'],
      soundFocus: '/t/ – /d/',
      soundExamples: 'travel, forest – day, door (câm: listen)',
      themes: ['travel'],
      speakingIds: [],
    },
    {
      id: 'u6',
      number: 6,
      title: 'Our Tet Holiday',
      titleVi: 'Tết của chúng em',
      grammarIds: ['g9', 'g10'],
      soundFocus: '/s/ – /ʃ/',
      soundExamples: 'sweep, sticky, special – sugar, shop',
      themes: ['tet'],
      speakingIds: ['sp-tet'],
    },
  ],
};

// 8. Structured Lessons (from V1 study + PDF 01)
const GRAMMAR_STRUCTURED = {
  g1: {
    formula: 'S + V(s/es) · Phủ định: S + don’t/doesn’t + V · Hỏi: Do/Does + S + V? · Be: am/is/are',
    examples: [
      { en: 'My brother plays football every day.', vi: 'Anh trai em chơi bóng đá mỗi ngày.' },
      { en: 'Does she play football? — Yes, she does.', vi: 'Bạn ấy có chơi bóng đá không? — Có.' },
    ],
    commonTraps: [
      'Không dùng do/does cùng với động từ to be (am/is/are).',
      'Sau does/doesn’t phải dùng động từ nguyên mẫu (không thêm -s/-es).',
    ],
    unitIds: ['u1'],
  },
  g2: {
    formula: 'always → usually → often → sometimes → rarely → never (trước V thường, sau be)',
    examples: [
      { en: 'She often reads books after school.', vi: 'Bạn ấy thường đọc sách sau giờ học.' },
      { en: 'He is never late for school.', vi: 'Cậu ấy không bao giờ đi học muộn.' },
    ],
    commonTraps: [
      'Đặt trạng từ SAU am/is/are ("is never"), KHÔNG viết "never is".',
      'Hỏi tần suất dùng "How often...?", trả lời "Twice a week".',
    ],
    unitIds: ['u1'],
  },
  g3: {
    formula: '1 người: Mai’s pencil case · Số nhiều tận cùng -s: sisters’ room · Bất quy tắc: children’s toys',
    examples: [
      { en: 'This is my two sisters’ bedroom.', vi: 'Đây là phòng ngủ của hai chị gái em.' },
      { en: 'These are the children’s toys.', vi: 'Đây là đồ chơi của bọn trẻ.' },
    ],
    commonTraps: [
      'Phân biệt số ít ("my sister’s room") và số nhiều ("my two sisters’ room").',
      'Đừng nhầm sở hữu cách với danh từ số nhiều thông thường (brothers).',
    ],
    unitIds: ['u2'],
  },
  g4: {
    formula: 'in (trong) · on (trên bề mặt) · under (dưới) · next to (cạnh) · behind · in front of · between A and B · opposite',
    examples: [
      { en: 'The picture is on the wall.', vi: 'Bức tranh ở trên tường.' },
      { en: 'The cat is between the sofa and the TV cabinet.', vi: 'Con mèo ở giữa ghế sofa và kệ TV.' },
    ],
    commonTraps: [
      'Nhớ cặp từ "between A and B" (giữa hai vật).',
      'Không viết "behind of" (chỉ có "in front of").',
    ],
    unitIds: ['u2'],
  },
  g5: {
    formula: 'S + am/is/are + V-ing · Phủ định: S + am/is/are + not + V-ing',
    examples: [
      { en: 'Look! Mai is riding her bike.', vi: 'Nhìn kìa! Mai đang đi xe đạp.' },
      { en: 'We are visiting our grandparents next Sunday.', vi: 'Chủ nhật tới chúng em sẽ thăm ông bà.' },
    ],
    commonTraps: [
      'Chú ý chính tả: ride → riding, swim → swimming, play → playing.',
      'Dùng cho cả việc đang diễn ra (now, Look!, Listen!) và kế hoạch đã sắp xếp.',
    ],
    unitIds: ['u3'],
  },
  g6: {
    formula: 'S + be + adj-er / more + adj + than + ... (Bất quy tắc: good → better; bad → worse)',
    examples: [
      { en: 'Ha Noi is bigger than Hue.', vi: 'Hà Nội lớn hơn Huế.' },
      { en: 'Life in the city is more exciting than life in the countryside.', vi: 'Cuộc sống ở thành phố sôi động hơn ở nông thôn.' },
    ],
    commonTraps: [
      'Không dùng "more smaller" hoặc "gooder".',
      'Tính từ 2 âm tiết tận cùng -y đổi thành -ier (noisy → noisier).',
    ],
    unitIds: ['u4'],
  },
  g7: {
    formula: 'Đếm được (C): many, a few, How many · Không đếm được (U): much, a little, How much',
    examples: [
      { en: 'There are some books. How many students are there?', vi: 'Có vài quyển sách. Có bao nhiêu học sinh?' },
      { en: 'There isn’t much milk. Can I have a little water?', vi: 'Không có nhiều sữa. Em xin một ít nước được không?' },
    ],
    commonTraps: [
      'milk, water, money, sun cream, food (nói chung) là không đếm được.',
      'Không dùng "many" hoặc "a few" trước danh từ không đếm được.',
    ],
    unitIds: ['u5'],
  },
  g8: {
    formula: 'S + must / mustn’t + V nguyên mẫu (bắt buộc / cấm đoán)',
    examples: [
      { en: 'You must follow the rules.', vi: 'Em phải tuân thủ nội quy.' },
      { en: 'You mustn’t swim here.', vi: 'Cấm bơi ở đây.' },
    ],
    commonTraps: [
      'Mustn’t nghĩa là "CẤM", không phải "không cần".',
      'Sau must/mustn’t không thêm "to", "-s" hay "-ing".',
    ],
    unitIds: ['u5'],
  },
  g9: {
    formula: 'S + should / shouldn’t + V nguyên mẫu (lời khuyên: nên / không nên)',
    examples: [
      { en: 'You should visit your grandparents at Tet.', vi: 'Em nên thăm ông bà vào dịp Tết.' },
      { en: 'You shouldn’t break things.', vi: 'Em không nên làm vỡ đồ đạc.' },
    ],
    commonTraps: [
      'Không thêm "to", "-s" hoặc "-ing" sau should/shouldn’t.',
      'Không dùng "don’t should".',
    ],
    unitIds: ['u6'],
  },
  g10: {
    formula: 'some: câu khẳng định, lời mời/yêu cầu lịch sự · any: câu phủ định & câu hỏi',
    examples: [
      { en: 'We need some sun cream and a sleeping bag.', vi: 'Chúng ta cần ít kem chống nắng và một túi ngủ.' },
      { en: 'There isn’t any milk. / Can I have some water, please?', vi: 'Không còn sữa. / Cho em xin ít nước được không ạ?' },
    ],
    commonTraps: [
      'Lời mời/yêu cầu lịch sự ("Can I have...?", "Would you like...?") dùng SOME, không dùng any.',
      'Trong câu phủ định ("There aren’t... / There isn’t...") dùng ANY.',
    ],
    unitIds: ['u6', 'u5'],
  },
};

const grammarLessons = D.study
  .filter((s) => s.section.startsWith('Grammar') && /^\d+\./.test(s.title))
  .map((s) => {
    const num = Number(s.title.match(/^(\d+)\./)[1]);
    const id = `g${num}`;
    const st = GRAMMAR_STRUCTURED[id];
    return {
      id,
      number: num,
      title: s.title,
      bodyHtml: s.body,
      formula: st.formula,
      examples: st.examples,
      commonTraps: st.commonTraps,
      unitIds: st.unitIds,
      practiceFilter: { grammarIds: [id] },
    };
  });

const bonusGrammarTip = D.study.find((s) => s.section.startsWith('Grammar') && !/^\d+\./.test(s.title));
const phoneticsLessons = D.study.filter((s) => s.section.startsWith('Pronunciation')).map((s, idx) => ({
  id: `phon-${idx + 1}`,
  title: s.title,
  bodyHtml: s.body,
}));

const speakingTopics = [
  {
    id: 'sp-friends',
    title: '1. My best friend',
    titleVi: 'Bạn thân của em',
    unitIds: ['u3'],
    outline: 'name → age/appearance → personality → activities → why you like your friend.',
    sampleEn: 'My best friend is Mai. She is twelve years old. She is tall and has long black hair. She is friendly and helpful. We often do our homework together and play badminton after school. I like her because she always helps me when I have a problem.',
    guidingQuestions: [
      'What is your best friend like?',
      'What do you often do together?',
      'Why do you like your friend?',
    ],
    checklist: [
      'Nói đủ 5–7 câu theo dàn ý (không đọc giấy)',
      'Dùng đúng thì hiện tại đơn & động từ have/has',
      'Dùng ít nhất 2 từ vựng tính cách / ngoại hình Unit 3',
      'Nói rõ ràng, liền mạch trong khoảng 60 giây',
    ],
  },
  {
    id: 'sp-neighbourhood',
    title: '2. My neighbourhood',
    titleVi: 'Khu phố của em',
    unitIds: ['u4'],
    outline: 'location → places → likes/dislikes → comparison.',
    sampleEn: 'I live in a neighbourhood in Ha Noi. There is a park, a market and a school near my house. I like the park because it is peaceful. I often go for a walk there with my family. My street is sometimes noisy because there are many cars, but I really like my neighbourhood.',
    guidingQuestions: [
      'Where do you live?',
      'What is near your house?',
      'What do you like or dislike about your neighbourhood?',
    ],
    checklist: [
      'Nói đủ 5–7 câu theo dàn ý (không đọc giấy)',
      'Dùng đúng there is / there are và so sánh hơn (nếu có)',
      'Dùng ít nhất 2 từ vựng khu phố Unit 4 (peaceful, noisy, market...)',
      'Nói rõ ràng, liền mạch trong khoảng 60 giây',
    ],
  },
  {
    id: 'sp-tet',
    title: '3. My Tet holiday',
    titleVi: 'Ngày Tết của em',
    unitIds: ['u6'],
    outline: 'before Tet → during Tet → food → advice/feelings.',
    sampleEn: 'Tet is my favourite holiday. Before Tet, my family cleans and decorates our house. We buy peach blossoms and make banh chung. At Tet, I wear new clothes, visit my grandparents and get lucky money. We should wish everyone good health. We shouldn’t say bad words. I love Tet because my family spends time together.',
    guidingQuestions: [
      'What do you do before Tet?',
      'What food do you eat?',
      'What should or shouldn’t people do at Tet?',
    ],
    checklist: [
      'Nói đủ 5–7 câu theo dàn ý (không đọc giấy)',
      'Dùng đúng should / shouldn’t + V nguyên mẫu',
      'Dùng ít nhất 2 từ vựng ngày Tết Unit 6 (peach blossom, lucky money...)',
      'Nói rõ ràng, liền mạch trong khoảng 60 giây',
    ],
  },
];

const minimalPairs = [
  { pair: '/ɑː/ – /ʌ/', items: ['smart – mother', 'park – brother', 'scarf – Monday'], note: 'Lưu ý: warm (/ɔː/), homework (/əʊ/). UK English.' },
  { pair: '/s/ – /z/ – /ɪz/', items: ['books /s/ – bags /z/', 'maps /s/ – rulers /z/', 'watches /ɪz/ – dishes /ɪz/'], note: 'Xét âm cuối trước đuôi -s/-es.' },
  { pair: '/b/ – /p/', items: ['beach – palace', 'bathroom – ponytail'], note: 'Chữ b câm trong climb; p câm trong cupboard.' },
  { pair: '/ɪ/ – /iː/', items: ['cinema – cheap', 'historic – street', 'building – peaceful'], note: 'quiet có /aɪ/, breakfast có /e/.' },
  { pair: '/t/ – /d/', items: ['travel – day', 'forest – door'], note: 'Chữ t câm trong listen.' },
  { pair: '/s/ – /ʃ/', items: ['sweep – sugar', 'sticky – shop'], note: 'sugar bắt đầu bằng /ʃ/ dù viết bằng s.' },
];

const roadmap5Sessions = [
  { session: 1, title: 'Unit 1–2', tasks: 'Học hiện tại đơn, trạng từ tần suất, sở hữu cách, giới từ; làm Ex.1–3.' },
  { session: 2, title: 'Unit 3–4', tasks: 'Học hiện tại tiếp diễn, so sánh hơn; làm Ex.4–9.' },
  { session: 3, title: 'Unit 5–6', tasks: 'Học danh từ, some/any, must/should; làm Ex.10–16, 19–20.' },
  { session: 4, title: 'Đề thử 1', tasks: 'Bấm giờ 60 phút; nghe 2 lần; chữa lỗi sau khi làm.' },
  { session: 5, title: 'Đề thử 2 + Speaking', tasks: 'Làm đề, chữa lỗi, nói 3 chủ đề (mỗi chủ đề khoảng 1 phút).' },
];

const preExamChecklist = [
  'Em có thể nói 5–7 câu về mỗi chủ đề mà không đọc giấy.',
  'Em biết khi nào thêm -s/-es, khi nào dùng am/is/are + V-ing.',
  'Em phân biệt mustn’t và shouldn’t, many và much, some và any.',
  'Em đã làm ít nhất hai đề thử, chữa và làm lại câu sai.',
];

const lessons = {
  roadmap5Sessions,
  grammarLessons,
  bonusGrammarTip: bonusGrammarTip ? { title: bonusGrammarTip.title, bodyHtml: bonusGrammarTip.body } : null,
  phoneticsLessons,
  minimalPairs,
  speakingTopics,
  preExamChecklist,
  usefulPhrases,
  synonymsAntonyms,
};

// 9. Blueprints & Fixed Exams
const blueprints = [
  {
    id: 'term1-40q-v1',
    version: 1,
    title: 'Đề chuẩn học kỳ I (40 câu · 60 phút)',
    description: '8 nghe + 6 phát âm/trọng âm + 12 từ vựng & ngữ pháp + 8 đọc + 6 viết · mỗi câu 0,25 điểm · thang 10.',
    durationSeconds: 3600,
    totalScore: 10,
    sections: [
      { code: 'A', label: 'Listening · Nghe', skill: 'listening', count: 8, pointsPerQuestion: 0.25 },
      { code: 'B', label: 'Phonetics · Phát âm & Trọng âm', skill: 'phonetics', count: 6, pointsPerQuestion: 0.25 },
      { code: 'C', label: 'Vocabulary & Grammar', skill: 'grammar', count: 12, pointsPerQuestion: 0.25 },
      { code: 'D', label: 'Reading · Đọc hiểu', skill: 'reading', count: 8, pointsPerQuestion: 0.25 },
      { code: 'E', label: 'Writing · Viết', skill: 'writing', count: 6, pointsPerQuestion: 0.25 },
    ],
    audioPolicy: 'unlimited',
  },
];

const exams = [
  {
    id: 'fixed-test-1',
    title: 'Practice Test 1',
    subtitle: 'Đề thi thử cố định số 1 · 40 câu · 60 phút · có 2 bài nghe',
    blueprintId: 'term1-40q-v1',
    version: 1,
    orderedQuestionIds: mock01.map((q) => q.id),
    audioPolicy: 'unlimited',
    origin: 'mock-test-1',
  },
  {
    id: 'fixed-test-2',
    title: 'Practice Test 2',
    subtitle: 'Đề thi thử cố định số 2 · 40 câu · 60 phút · có 2 bài nghe',
    blueprintId: 'term1-40q-v1',
    version: 1,
    orderedQuestionIds: mock02.map((q) => q.id),
    audioPolicy: 'unlimited',
    origin: 'mock-test-2',
  },
];

// 10. Supplemental V2 practice items (29 reviewed items, examEligible: false)
// Strictly grounded in PDF 01 (So tay on tap) & PDF 04 (Transcripts)
const supplementalV2 = [
  // 6 Writing Reorder
  {
    id: 'v2-wr-1', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 1,
    skill: 'writing', kind: 'reorder', unitIds: ['u1'], topicIds: ['daily-routines'], grammarIds: ['g1', 'g2'],
    difficulty: 'basic',
    prompt: 'Sắp xếp các từ thành câu hoàn chỉnh:',
    tokens: [
      { id: 't1', text: 'often' }, { id: 't2', text: 'after school.' }, { id: 't3', text: 'plays badminton' }, { id: 't4', text: 'My sister' },
    ],
    answerSpec: { type: 'sequence', acceptedSequences: [['t4', 't1', 't3', 't2']] },
    explanationVi: 'Trạng từ tần suất "often" đứng trước động từ thường "plays". Câu đúng: My sister often plays badminton after school.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'Ex.20 Q2 / PDF 01', note: 'Bài tập sắp xếp từ bổ sung V2.' },
  },
  {
    id: 'v2-wr-2', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 2,
    skill: 'writing', kind: 'reorder', unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'],
    difficulty: 'basic',
    prompt: 'Sắp xếp các từ thành câu so sánh hơn:',
    tokens: [
      { id: 't1', text: 'than' }, { id: 't2', text: 'Hue.' }, { id: 't3', text: 'is bigger' }, { id: 't4', text: 'Ha Noi' },
    ],
    answerSpec: { type: 'sequence', acceptedSequences: [['t4', 't3', 't1', 't2']] },
    explanationVi: 'Cấu trúc so sánh hơn với tính từ ngắn: S + be + adj-er + than + ... Câu đúng: Ha Noi is bigger than Hue.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 6', note: 'Bài tập sắp xếp từ bổ sung V2.' },
  },
  {
    id: 'v2-wr-3', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 3,
    skill: 'writing', kind: 'reorder', unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g9'],
    difficulty: 'basic',
    prompt: 'Sắp xếp các từ thành câu khuyên bảo dịp Tết:',
    tokens: [
      { id: 't1', text: 'at Tet.' }, { id: 't2', text: 'your grandparents' }, { id: 't3', text: 'should visit' }, { id: 't4', text: 'You' },
    ],
    answerSpec: { type: 'sequence', acceptedSequences: [['t4', 't3', 't2', 't1']] },
    explanationVi: 'Sau should dùng động từ nguyên mẫu: You should visit your grandparents at Tet.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 9', note: 'Bài tập sắp xếp từ bổ sung V2.' },
  },
  {
    id: 'v2-wr-4', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 4,
    skill: 'writing', kind: 'reorder', unitIds: ['u5'], topicIds: ['travel'], grammarIds: ['g8'],
    difficulty: 'basic',
    prompt: 'Sắp xếp các từ thành câu nội quy:',
    tokens: [
      { id: 't1', text: 'in the caves.' }, { id: 't2', text: 'leave rubbish' }, { id: 't3', text: 'mustn’t' }, { id: 't4', text: 'Visitors' },
    ],
    answerSpec: { type: 'sequence', acceptedSequences: [['t4', 't3', 't2', 't1']] },
    explanationVi: 'mustn’t + V nguyên mẫu diễn đạt điều bị cấm: Visitors mustn’t leave rubbish in the caves.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 8', note: 'Bài tập sắp xếp từ bổ sung V2.' },
  },
  {
    id: 'v2-wr-5', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 5,
    skill: 'writing', kind: 'reorder', unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g4'],
    difficulty: 'basic',
    prompt: 'Sắp xếp các từ thành câu mô tả vị trí:',
    tokens: [
      { id: 't1', text: 'and the TV cabinet.' }, { id: 't2', text: 'between' }, { id: 't3', text: 'is' }, { id: 't4', text: 'the sofa' }, { id: 't5', text: 'The cat' },
    ],
    answerSpec: { type: 'sequence', acceptedSequences: [['t5', 't3', 't2', 't4', 't1']] },
    explanationVi: 'Cấu trúc between A and B: The cat is between the sofa and the TV cabinet.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 4', note: 'Bài tập sắp xếp từ bổ sung V2.' },
  },
  {
    id: 'v2-wr-6', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 6,
    skill: 'writing', kind: 'reorder', unitIds: ['u3'], topicIds: ['friends'], grammarIds: ['g5'],
    difficulty: 'standard',
    prompt: 'Sắp xếp các từ thành câu kế hoạch tương lai:',
    tokens: [
      { id: 't1', text: 'next Sunday.' }, { id: 't2', text: 'our grandparents' }, { id: 't3', text: 'are visiting' }, { id: 't4', text: 'We' },
    ],
    answerSpec: { type: 'sequence', acceptedSequences: [['t4', 't3', 't2', 't1']] },
    explanationVi: 'Hiện tại tiếp diễn cho kế hoạch đã sắp xếp: We are visiting our grandparents next Sunday.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 5', note: 'Bài tập sắp xếp từ bổ sung V2.' },
  },

  // 6 Writing Typed Short Sentence
  {
    id: 'v2-wt-1', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 7,
    skill: 'writing', kind: 'fill', unitIds: ['u4'], topicIds: ['house'], grammarIds: ['g6'],
    difficulty: 'standard',
    prompt: 'Viết lại câu sao cho nghĩa không đổi:<br>My house is bigger than Lan’s house.<br>→ Lan’s house is _____',
    answerSpec: {
      type: 'text',
      normalization: 'sentence-basic',
      accepted: ['smaller than my house', 'smaller than mine'],
    },
    explanationVi: 'Đảo ngược so sánh hơn: bigger → smaller. Đáp án: Lan’s house is smaller than my house.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'Ex.19 Q1', note: 'Gõ câu ngắn chấm tự động theo tập đáp án chấp nhận.' },
  },
  {
    id: 'v2-wt-2', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 8,
    skill: 'writing', kind: 'fill', unitIds: ['u2'], topicIds: ['school'], grammarIds: ['g3'],
    difficulty: 'basic',
    prompt: 'Viết lại câu dùng sở hữu cách:<br>This pencil case belongs to Mai.<br>→ This is _____',
    answerSpec: {
      type: 'text',
      normalization: 'sentence-basic',
      accepted: ["mai's pencil case"],
    },
    explanationVi: 'belong to Mai = Mai’s pencil case (sở hữu cách số ít thêm ’s).',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'Ex.19 Q3', note: 'Gõ câu ngắn bổ sung V2.' },
  },
  {
    id: 'v2-wt-3', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 9,
    skill: 'writing', kind: 'fill', unitIds: ['u5'], topicIds: ['signs', 'school'], grammarIds: ['g8'],
    difficulty: 'standard',
    prompt: 'Viết lại câu dùng <b>mustn’t</b>:<br>Don’t make a noise in the library.<br>→ You _____',
    answerSpec: {
      type: 'text',
      normalization: 'sentence-basic',
      accepted: ["mustn't make a noise in the library", 'must not make a noise in the library'],
    },
    explanationVi: 'Don’t... = You mustn’t... + V nguyên mẫu.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'Ex.19 Q2', note: 'Gõ câu ngắn bổ sung V2.' },
  },
  {
    id: 'v2-wt-4', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 10,
    skill: 'writing', kind: 'fill', unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g9'],
    difficulty: 'standard',
    prompt: 'Viết lại câu dùng <b>should</b>:<br>It’s a good idea to visit your grandparents at Tet.<br>→ You _____',
    answerSpec: {
      type: 'text',
      normalization: 'sentence-basic',
      accepted: ['should visit your grandparents at tet'],
    },
    explanationVi: 'It’s a good idea to... = You should + V nguyên mẫu.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'Ex.19 Q4', note: 'Gõ câu ngắn bổ sung V2.' },
  },
  {
    id: 'v2-wt-5', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 11,
    skill: 'writing', kind: 'fill', unitIds: ['u1', 'u2'], topicIds: ['school'], grammarIds: ['g7'], subtopicIds: ['there-is-are', 'have-has'],
    difficulty: 'standard',
    prompt: 'Viết lại câu bắt đầu bằng <b>There</b>:<br>My school has a big library.<br>→ _____',
    answerSpec: {
      type: 'text',
      normalization: 'sentence-basic',
      accepted: ['there is a big library in my school', "there's a big library in my school"],
    },
    explanationVi: 'a big library là số ít → dùng There is a big library in my school.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'Ex.19 Q6', note: 'Gõ câu ngắn bổ sung V2.' },
  },
  {
    id: 'v2-wt-6', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 12,
    skill: 'writing', kind: 'fill', unitIds: ['u5', 'u6'], topicIds: ['house'], grammarIds: ['g7', 'g10'], subtopicIds: ['there-is-are'],
    difficulty: 'standard',
    prompt: 'Tạo câu đầy đủ từ gợi ý:<br>There / not / any / milk / fridge.',
    answerSpec: {
      type: 'text',
      normalization: 'sentence-basic',
      accepted: ["there isn't any milk in the fridge", 'there is not any milk in the fridge'],
    },
    explanationVi: 'milk không đếm được → dùng There isn’t any milk in the fridge.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'Ex.20 Q3', note: 'Gõ câu ngắn bổ sung V2.' },
  },

  // 3 Writing Open Self-Assessment (maxPoints: 0, NOT auto-graded)
  {
    id: 'v2-wo-1', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 13,
    skill: 'writing', kind: 'self_assess', unitIds: ['u3'], topicIds: ['friends'], grammarIds: ['g1', 'g2'],
    difficulty: 'standard',
    prompt: 'Tự viết đoạn ngắn (4–6 câu) về người bạn thân của em (<i>My best friend</i>). Bài viết mở không chấm tự động.',
    answerSpec: {
      type: 'self-assessment',
      checklist: [
        'Có tên, tuổi và ngoại hình của bạn (dùng has/is)',
        'Có ít nhất 2 tính từ chỉ tính cách (helpful, funny, clever...)',
        'Có hoạt động thường làm cùng nhau (trạng từ tần suất)',
        'Có lý do vì sao em thích bạn',
      ],
    },
    modelAnswer: 'My best friend is Mai. She is twelve years old. She is tall and has long black hair. She is friendly and helpful. We often do our homework together and play badminton after school. I like her because she always helps me when I have a problem.',
    explanationVi: 'Tự kiểm tra bài viết theo rubric và đối chiếu bài mẫu (PDF 01). Không cộng vào điểm thi tự động.',
    maxPoints: 0, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Speaking/Writing 1', note: 'Tự đánh giá theo rubric.' },
  },
  {
    id: 'v2-wo-2', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 14,
    skill: 'writing', kind: 'self_assess', unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6', 'g7'],
    difficulty: 'standard',
    prompt: 'Tự viết đoạn ngắn (4–6 câu) giới thiệu khu phố của em (<i>My neighbourhood</i>). Bài viết mở không chấm tự động.',
    answerSpec: {
      type: 'self-assessment',
      checklist: [
        'Giới thiệu nơi em sống',
        'Dùng there is / there are để kể 2–3 địa điểm quanh nhà',
        'Nêu điều em thích / chưa thích (peaceful, noisy, crowded...)',
        'Có câu so sánh hơn hoặc cảm nhận chung',
      ],
    },
    modelAnswer: 'I live in a neighbourhood in Ha Noi. There is a park, a market and a school near my house. I like the park because it is peaceful. I often go for a walk there with my family. My street is sometimes noisy because there are many cars, but I really like my neighbourhood.',
    explanationVi: 'Tự kiểm tra bài viết theo rubric và đối chiếu bài mẫu (PDF 01). Không cộng vào điểm thi tự động.',
    maxPoints: 0, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Speaking/Writing 2', note: 'Tự đánh giá theo rubric.' },
  },
  {
    id: 'v2-wo-3', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 15,
    skill: 'writing', kind: 'self_assess', unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g9'],
    difficulty: 'standard',
    prompt: 'Tự viết đoạn ngắn (4–6 câu) về ngày Tết của em (<i>My Tet holiday</i>). Bài viết mở không chấm tự động.',
    answerSpec: {
      type: 'self-assessment',
      checklist: [
        'Kể việc gia đình làm trước Tết (clean, decorate, peach blossom...)',
        'Kể việc em làm trong Tết (visit grandparents, lucky money...)',
        'Có ít nhất 1 câu dùng should và 1 câu dùng shouldn’t',
        'Có câu kết bày tỏ cảm xúc',
      ],
    },
    modelAnswer: 'Tet is my favourite holiday. Before Tet, my family cleans and decorates our house. We buy peach blossoms and make banh chung. At Tet, I wear new clothes, visit my grandparents and get lucky money. We should wish everyone good health. We shouldn’t say bad words. I love Tet because my family spends time together.',
    explanationVi: 'Tự kiểm tra bài viết theo rubric và đối chiếu bài mẫu (PDF 01). Không cộng vào điểm thi tự động.',
    maxPoints: 0, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Speaking/Writing 3', note: 'Tự đánh giá theo rubric.' },
  },

  // 10 Grammar Fill-in-Blank (1 per g1..g10)
  {
    id: 'v2-gf-1', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 16,
    skill: 'grammar', kind: 'fill', unitIds: ['u1'], topicIds: ['daily-routines'], grammarIds: ['g1'], difficulty: 'basic',
    prompt: 'Chia động từ ở thì hiện tại đơn:<br>My brother _____ (play) football every day.',
    answerSpec: { type: 'text', normalization: 'casefold-trim', accepted: ['plays'] },
    explanationVi: 'Chủ ngữ ngôi thứ ba số ít "My brother" + "every day" → plays.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 1', note: 'Luyện điền dạng đúng V2.' },
  },
  {
    id: 'v2-gf-2', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 17,
    skill: 'grammar', kind: 'fill', unitIds: ['u1'], topicIds: ['school', 'daily-routines'], grammarIds: ['g2'], difficulty: 'basic',
    prompt: 'Điền 2 từ đúng thứ tự (be + never):<br>He _____ late for school.',
    answerSpec: { type: 'text', normalization: 'casefold-trim', accepted: ['is never'] },
    explanationVi: 'Trạng từ tần suất đứng SAU động từ to be: He is never late for school.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 2', note: 'Luyện điền dạng đúng V2.' },
  },
  {
    id: 'v2-gf-3', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 18,
    skill: 'grammar', kind: 'fill', unitIds: ['u2'], topicIds: ['school'], grammarIds: ['g3'], difficulty: 'basic',
    prompt: 'Điền dạng sở hữu cách của từ <b>Mai</b>:<br>This is _____ pencil case.',
    answerSpec: { type: 'text', normalization: 'sentence-basic', accepted: ["mai's"] },
    explanationVi: 'Sở hữu cách của 1 người thêm ’s → Mai’s.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 3', note: 'Luyện điền dạng đúng V2.' },
  },
  {
    id: 'v2-gf-4', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 19,
    skill: 'grammar', kind: 'fill', unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g4'], difficulty: 'basic',
    prompt: 'Điền giới từ chỉ vị trí thích hợp:<br>The picture is _____ the wall.',
    answerSpec: { type: 'text', normalization: 'casefold-trim', accepted: ['on'] },
    explanationVi: 'Ở trên bề mặt tường dùng giới từ "on".',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 4', note: 'Luyện điền dạng đúng V2.' },
  },
  {
    id: 'v2-gf-5', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 20,
    skill: 'grammar', kind: 'fill', unitIds: ['u3'], topicIds: ['daily-routines'], grammarIds: ['g5'], difficulty: 'basic',
    prompt: 'Chia động từ ở thì hiện tại tiếp diễn:<br>Look! Mai _____ (ride) her bike.',
    answerSpec: { type: 'text', normalization: 'casefold-trim', accepted: ['is riding', "'s riding"] },
    explanationVi: 'Dấu hiệu "Look!" → thì hiện tại tiếp diễn. Bỏ e trước khi thêm -ing: is riding.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 5', note: 'Luyện điền dạng đúng V2.' },
  },
  {
    id: 'v2-gf-6', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 21,
    skill: 'grammar', kind: 'fill', unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'basic',
    prompt: 'Điền dạng so sánh hơn của tính từ <b>noisy</b>:<br>The city is _____ than the countryside.',
    answerSpec: { type: 'text', normalization: 'casefold-trim', accepted: ['noisier'] },
    explanationVi: 'Tính từ 2 âm tiết tận cùng -y đổi y → ier: noisier.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 6', note: 'Luyện điền dạng đúng V2.' },
  },
  {
    id: 'v2-gf-7', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 22,
    skill: 'grammar', kind: 'fill', unitIds: ['u5'], topicIds: ['daily-routines'], grammarIds: ['g7'], difficulty: 'basic',
    prompt: 'Điền <b>many</b> hoặc <b>much</b>:<br>How _____ milk is there in the fridge?',
    answerSpec: { type: 'text', normalization: 'casefold-trim', accepted: ['much'] },
    explanationVi: 'milk là danh từ không đếm được → dùng How much.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 7', note: 'Luyện điền dạng đúng V2.' },
  },
  {
    id: 'v2-gf-8', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 23,
    skill: 'grammar', kind: 'fill', unitIds: ['u5'], topicIds: ['travel'], grammarIds: ['g8'], difficulty: 'basic',
    prompt: 'Điền <b>must</b> hoặc <b>mustn’t</b>:<br>You _____ swim here. It is very dangerous.',
    answerSpec: { type: 'text', normalization: 'sentence-basic', accepted: ["mustn't", 'must not'] },
    explanationVi: 'Nguy hiểm → cấm bơi: mustn’t.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 8', note: 'Luyện điền dạng đúng V2.' },
  },
  {
    id: 'v2-gf-9', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 24,
    skill: 'grammar', kind: 'fill', unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g9'], difficulty: 'basic',
    prompt: 'Điền <b>should</b> hoặc <b>shouldn’t</b>:<br>You _____ visit your grandparents at Tet.',
    answerSpec: { type: 'text', normalization: 'casefold-trim', accepted: ['should'] },
    explanationVi: 'Việc nên làm vào dịp Tết → should.',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 9', note: 'Luyện điền dạng đúng V2.' },
  },
  {
    id: 'v2-gf-10', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 25,
    skill: 'grammar', kind: 'fill', unitIds: ['u6', 'u5'], topicIds: ['daily-routines'], grammarIds: ['g10'], difficulty: 'basic',
    prompt: 'Điền <b>some</b> hoặc <b>any</b>:<br>Can I have _____ water, please?',
    answerSpec: { type: 'text', normalization: 'casefold-trim', accepted: ['some'] },
    explanationVi: 'Trong lời mời hoặc yêu cầu lịch sự, ta dùng "some".',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'v2-supplement-from-handbook', locator: 'PDF 01 Grammar 10', note: 'Luyện điền dạng đúng V2.' },
  },

  // 4 Listening Dictation (using verified mock test MP3s & transcript sentences from PDF 04)
  {
    id: 'v2-ld-1', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 26,
    skill: 'listening', kind: 'dictation', unitIds: ['u6'], topicIds: ['tet'], difficulty: 'standard',
    audioRef: 't1-1.mp3',
    transcript: qById.get('t1-1').transcript,
    prompt: 'Nghe đoạn ghi âm (Lan – Tết) và chép chính xác câu sau:<br><i>“Before Tet, my father usually buys a peach blossom tree.”</i> — Hoặc gõ lại câu đầu bạn nghe được bắt đầu bằng <b>Before Tet</b>:',
    answerSpec: {
      type: 'text',
      normalization: 'sentence-basic',
      accepted: ['before tet, my father usually buys a peach blossom tree', 'before tet my father usually buys a peach blossom tree'],
    },
    explanationVi: 'Nguyên văn trong transcript (PDF 04): “Before Tet, my father usually buys a peach blossom tree.” (Giọng đọc tổng hợp).',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'mock-test-1-dictation', locator: 'PDF 04 Test 1 Audio 1', note: 'Dictation dựa trên audio tổng hợp đề thử 1.' },
  },
  {
    id: 'v2-ld-2', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 27,
    skill: 'listening', kind: 'dictation', unitIds: ['u1'], topicIds: ['school', 'daily-routines'], difficulty: 'standard',
    audioRef: 't1-2.mp3',
    transcript: qById.get('t1-5').transcript,
    prompt: 'Nghe đoạn ghi âm (Minh – Trường mới) và chép lại câu bắt đầu bằng <b>I ride</b>:',
    answerSpec: {
      type: 'text',
      normalization: 'sentence-basic',
      accepted: ['i ride my bike to school every day'],
    },
    explanationVi: 'Nguyên văn trong transcript (PDF 04): “I ride my bike to school every day.” (Giọng đọc tổng hợp).',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'mock-test-1-dictation', locator: 'PDF 04 Test 1 Audio 2', note: 'Dictation dựa trên audio tổng hợp đề thử 1.' },
  },
  {
    id: 'v2-ld-3', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 28,
    skill: 'listening', kind: 'dictation', unitIds: ['u2'], topicIds: ['house'], difficulty: 'standard',
    audioRef: 't2-1.mp3',
    transcript: qById.get('t2-1').transcript,
    prompt: 'Nghe đoạn ghi âm (Nam – Ngôi nhà) và chép lại câu bắt đầu bằng <b>My favourite room</b>:',
    answerSpec: {
      type: 'text',
      normalization: 'sentence-basic',
      accepted: ['my favourite room is my bedroom', 'my favorite room is my bedroom'],
    },
    explanationVi: 'Nguyên văn trong transcript (PDF 04): “My favourite room is my bedroom.” (Giọng đọc tổng hợp).',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'mock-test-2-dictation', locator: 'PDF 04 Test 2 Audio 1', note: 'Dictation dựa trên audio tổng hợp đề thử 2.' },
  },
  {
    id: 'v2-ld-4', revision: 1, curriculumId: 'english6-term1', sourceId: 'v2-practice', sourceNumber: 29,
    skill: 'listening', kind: 'dictation', unitIds: ['u4'], topicIds: ['places'], difficulty: 'standard',
    audioRef: 't2-2.mp3',
    transcript: qById.get('t2-5').transcript,
    prompt: 'Nghe đoạn ghi âm (Mai – Khu phố) và chép lại câu bắt đầu bằng <b>There isn’t</b>:',
    answerSpec: {
      type: 'text',
      normalization: 'sentence-basic',
      accepted: ["there isn't a cinema in my neighbourhood", 'there is not a cinema in my neighbourhood', "there isn't a cinema in my neighborhood"],
    },
    explanationVi: 'Nguyên văn trong transcript (PDF 04): “There isn’t a cinema in my neighbourhood.” (Giọng đọc tổng hợp).',
    maxPoints: 0.25, status: 'reviewed', examEligible: false,
    provenance: { origin: 'mock-test-2-dictation', locator: 'PDF 04 Test 2 Audio 2', note: 'Dictation dựa trên audio tổng hợp đề thử 2.' },
  },
];

// Write prompt fix for v2-ld-1 so it doesn't leak the answer!
supplementalV2[25].prompt = 'Nghe đoạn ghi âm (Lan – Tết) và chép lại câu bắt đầu bằng <b>Before Tet</b>:';

const manifest = {
  schemaVersion: 2,
  contentVersion: '2.0.0',
  generatedFrom: 'baseline/v1-index.html',
  baselineSha256: htmlHash,
  counts: {
    v1BaselineQuestions: school.length + mock01.length + mock02.length + vocabulary.length + extra.length,
    bySource: {
      school: school.length,
      test1: mock01.length,
      test2: mock02.length,
      vocab: vocabulary.length,
      extra: extra.length,
    },
    supplementalV2Questions: supplementalV2.length,
    pendingExcludedQuestions: pending.length,
    groups: groups.length,
    words: words.length,
    assets: assets.length,
  },
  files: {
    curriculum: './data/curricula/english6-term1.json',
    topics: './data/topics.json',
    groups: './data/groups.json',
    words: './data/words.json',
    lessons: './data/lessons.json',
    blueprints: './data/blueprints.json',
    exams: './data/exams.json',
    pending: './data/questions/pending.json',
    questions: [
      './data/questions/school.json',
      './data/questions/mock01.json',
      './data/questions/mock02.json',
      './data/questions/vocabulary.json',
      './data/questions/extra.json',
      './data/questions/supplemental-v2.json',
    ],
  },
  assets,
};

writeJson('data/curricula/english6-term1.json', curriculum);
writeJson('data/topics.json', topics);
writeJson('data/groups.json', groups);
writeJson('data/words.json', words);
writeJson('data/lessons.json', lessons);
writeJson('data/blueprints.json', blueprints);
writeJson('data/exams.json', exams);
writeJson('data/questions/school.json', school);
writeJson('data/questions/mock01.json', mock01);
writeJson('data/questions/mock02.json', mock02);
writeJson('data/questions/vocabulary.json', vocabulary);
writeJson('data/questions/extra.json', extra);
writeJson('data/questions/supplemental-v2.json', supplementalV2);
writeJson('data/questions/pending.json', pending);
writeJson('data/manifest.json', manifest);

console.log('Migration complete:', JSON.stringify(manifest.counts, null, 2));
