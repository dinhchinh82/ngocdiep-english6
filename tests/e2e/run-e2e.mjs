/**
 * Zero-dependency real-browser E2E test runner using Node 23 + Chrome DevTools Protocol.
 * Serves the app STRICTLY under subpath /ngocdiep-english6/ (404 outside it) to verify GitHub Pages hosting.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const ARGS = process.argv.slice(2);
const rootArgIdx = ARGS.indexOf('--root');
const SERVE_ROOT = path.resolve(rootArgIdx >= 0 && ARGS[rootArgIdx + 1] ? ARGS[rootArgIdx + 1] : process.cwd());
const SMOKE_ONLY = ARGS.includes('--smoke');
const BASE_PATH = '/ngocdiep-english6';
const CHROME_BIN = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const failedRequests = [];
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      if (!urlPath.startsWith(BASE_PATH + '/') && urlPath !== BASE_PATH) {
        failedRequests.push({ status: 404, url: urlPath, reason: 'outside subpath' });
        res.writeHead(404);
        res.end('Not found (outside subpath)');
        return;
      }
      if (urlPath === BASE_PATH) {
        res.writeHead(302, { Location: BASE_PATH + '/' });
        res.end();
        return;
      }
      let rel = urlPath.slice(BASE_PATH.length + 1);
      if (!rel || rel.endsWith('/')) rel += 'index.html';
      const full = path.resolve(SERVE_ROOT, rel);
      if (!full.startsWith(SERVE_ROOT)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        failedRequests.push({ status: 404, url: urlPath, reason: 'missing file' });
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(full).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port, baseUrl: `http://127.0.0.1:${addr.port}${BASE_PATH}/`, failedRequests });
    });
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function launchChrome() {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chip-e2e-chrome-'));
  const proc = spawn(CHROME_BIN, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  let wsUrl = null;
  let stderrBuf = '';
  const deadline = Date.now() + 15000;

  proc.stderr.on('data', (chunk) => {
    const text = chunk.toString();
    stderrBuf += text;
    const m = text.match(/DevTools listening on (ws:\/\/[^\s]+)/);
    if (m) wsUrl = m[1];
  });

  while (!wsUrl && Date.now() < deadline) {
    if (proc.exitCode !== null) {
      throw new Error(`Chrome exited early (${proc.exitCode}): ${stderrBuf}`);
    }
    await sleep(100);
  }
  if (!wsUrl) {
    proc.kill('SIGKILL');
    throw new Error(`Timed out waiting for Chrome DevTools WS. stderr: ${stderrBuf}`);
  }
  return { proc, wsUrl, userDataDir };
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 1;
    this.pending = new Map();
    this.events = [];
    this.eventHandlers = new Map();
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`CDP error: ${JSON.stringify(msg.error)}`));
        else resolve(msg.result);
      } else if (msg.method) {
        const handlers = this.eventHandlers.get(msg.method) || [];
        for (const fn of handlers) fn(msg.params);
      }
    });
  }
  async open() {
    if (this.ws.readyState === WebSocket.OPEN) return;
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
  }
  on(method, fn) {
    if (!this.eventHandlers.has(method)) this.eventHandlers.set(method, []);
    this.eventHandlers.get(method).push(fn);
  }
  send(method, params = {}, sessionId = undefined) {
    const id = this.id++;
    const payload = { id, method, params, ...(sessionId ? { sessionId } : {}) };
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
    });
  }
  close() {
    try { this.ws.close(); } catch { /* ignore */ }
  }
}

async function main() {
  const { server, baseUrl, failedRequests } = await startStaticServer();
  const { proc, wsUrl, userDataDir } = await launchChrome();
  const cdp = new CdpClient(wsUrl);
  const exceptions = [];
  const results = [];

  const pass = (name, detail = '') => {
    results.push({ name, ok: true, detail });
    console.log(`  PASS  ${name}${detail ? ' — ' + detail : ''}`);
  };

  try {
    await cdp.open();
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Runtime.enable', {}, sessionId);
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Log.enable', {}, sessionId);

    cdp.on('Runtime.exceptionThrown', (p) => {
      exceptions.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'Unknown exception');
    });

    const evalJs = async (expr) => {
      const res = await cdp.send('Runtime.evaluate', {
        expression: expr,
        awaitPromise: true,
        returnByValue: true,
      }, sessionId);
      if (res.exceptionDetails) {
        throw new Error(`Eval error: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`);
      }
      return res.result?.value;
    };

    const waitFor = async (expr, timeoutMs = 8000) => {
      const end = Date.now() + timeoutMs;
      while (Date.now() < end) {
        const val = await evalJs(expr);
        if (val) return val;
        await sleep(80);
      }
      throw new Error(`Timed out waiting for: ${expr}`);
    };

    const goto = async (url) => {
      await cdp.send('Page.navigate', { url }, sessionId);
      await waitFor(`document.readyState === 'complete' && !document.querySelector('.loading-state')`);
    };

    const setViewport = async (width, height) => {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width, height, deviceScaleFactor: 1, mobile: width < 768,
      }, sessionId);
      await sleep(80);
    };

    // 1. DEP-01: Subpath load + routes + reload
    await setViewport(1280, 800);
    await goto(baseUrl);
    const homeTitle = await evalJs(`document.querySelector('h1')?.textContent`);
    assert.ok(homeTitle && homeTitle.includes('Chào Chíp'), `Unexpected home title: ${homeTitle}`);
    pass('DEP-01', `Loaded at subpath ${BASE_PATH}/`);

    if (SMOKE_ONLY) {
      await goto(baseUrl + '#/units');
      await waitFor(`document.querySelectorAll('a[href^="#/unit/u"]').length === 6`);
      await goto(baseUrl + '#/exam');
      await waitFor(`document.getElementById('start-generated')`);
      await goto(baseUrl + '#/progress');
      await waitFor(`document.body.textContent.includes('Tiến độ học tập')`);
      await cdp.send('Page.reload', {}, sessionId);
      await waitFor(`!document.querySelector('.loading-state')`);
      assert.equal(failedRequests.length, 0, `404/failed requests: ${JSON.stringify(failedRequests)}`);
      assert.equal(exceptions.length, 0, `JS exceptions: ${JSON.stringify(exceptions)}`);
      pass('SMOKE', 'dist-pages/ clean under subpath with 0 404s and 0 JS errors');
      return;
    }

    // 2. MIG-01 & MIG-02: Real localStorage V1 -> V2 migration + expired exam auto-submit
    await evalJs(`
      localStorage.clear();
      const v1 = {
        history: [{
          title: 'Practice Test 1 (V1)', mode: 'exam',
          ids: ['t1-1','t1-2','t1-3','t1-4'], answers: {'t1-1':1,'t1-2':2}, marks: {'t1-3':true},
          started: Date.now() - 9000000, deadline: Date.now() - 5400000,
          correct: 2, missing: 2, score: 5, date: Date.now() - 8000000, seconds: 1000,
          breakdown: { listening: { correct: 2, total: 4 } }
        }],
        wrong: { 'e3-1': true },
        seen: { 'e3-1': true, 't1-1': true },
        session: {
          title: 'Expired V1 Exam', mode: 'exam',
          ids: ['t2-1','t2-2','t2-3','t2-4'],
          answers: { 't2-1': 2, 't2-2': 0 },
          marks: {}, index: 0,
          started: Date.now() - 7200000,
          deadline: Date.now() - 60000
        }
      };
      localStorage.setItem('chip-english6-v1', JSON.stringify(v1));
      window.__rawV1Before = localStorage.getItem('chip-english6-v1');
    `);
    await cdp.send('Page.reload', {}, sessionId);
    await waitFor(`!document.querySelector('.loading-state') && document.body.textContent.includes('Expired V1 Exam')`);
    const migCheck = await evalJs(`(() => {
      const v1After = localStorage.getItem('chip-english6-v1');
      const v2 = JSON.parse(localStorage.getItem('chip-english6-v2'));
      return {
        v1Unchanged: Boolean(v1After) && JSON.parse(v1After).session.title === 'Expired V1 Exam',
        histLen: v2.history.length,
        activeCleared: v2.activeSession === null,
        expiredAutoSubmitted: v2.history[0].autoSubmitted === true,
        expiredScore: v2.history[0].score,
        legacyWrong: v2.legacyWrongIds,
      };
    })()`);
    assert.equal(migCheck.v1Unchanged, true);
    assert.equal(migCheck.histLen, 2);
    assert.equal(migCheck.activeCleared, true);
    assert.equal(migCheck.expiredAutoSubmitted, true);
    assert.equal(migCheck.expiredScore, 5); // 2/4 = 5.0
    assert.deepEqual(migCheck.legacyWrong, ['e3-1']);
    pass('MIG-01 & MIG-02', 'V1 preserved untouched; expired exam auto-submitted ONCE (5.0)');

    // Clean start for subsequent UI tests
    await evalJs(`localStorage.clear();`);
    await goto(baseUrl + '#/home');

    // 3. VOC-01: Flashcards lock rating before flip, save wordStats across reload
    await goto(baseUrl + '#/vocab');
    await waitFor(`document.getElementById('flip-card')`);
    const rateDisabledBefore = await evalJs(`document.querySelector('[data-rate="good"]').disabled`);
    assert.equal(rateDisabledBefore, true);
    await evalJs(`document.getElementById('flip-card').click()`);
    await waitFor(`!document.querySelector('[data-rate="good"]').disabled`);
    await evalJs(`document.querySelector('[data-rate="good"]').click()`);
    await cdp.send('Page.reload', {}, sessionId);
    await waitFor(`!document.querySelector('.loading-state')`);
    const wStatsCount = await evalJs(`Object.keys(JSON.parse(localStorage.getItem('chip-english6-v2')).wordStats).length`);
    assert.equal(wStatsCount, 1);
    pass('VOC-01', 'Flashcard flip guard + wordStats persisted across reload');

    // 4. GRM-01: All 10 grammar topics rendered + open topic drill
    await goto(baseUrl + '#/grammar');
    const gCards = await evalJs(`document.querySelectorAll('a[href^="#/grammar/g"]').length`);
    assert.equal(gCards, 10);
    await goto(baseUrl + '#/grammar/g1');
    await waitFor(`document.querySelector('[data-g-practice]')`);
    pass('GRM-01', '10 grammar topics rendered with detail drill');

    // 5. PRA-01: Practice locks answer and shows explanation immediately
    await goto(baseUrl + '#/practice');
    await waitFor(`document.getElementById('f-start')`);
    await evalJs(`document.getElementById('f-start').click()`);
    await waitFor(`document.querySelector('[data-opt-id], #text-answer-input, [data-reorder-add]')`);
    // Ensure a deterministic MCQ practice session via Ex.1
    await goto(baseUrl + '#/practice');
    await waitFor(`document.querySelector('[data-ex="1"]')`);
    await evalJs(`document.querySelector('[data-ex="1"]').click()`);
    await sleep(150);
    if (await evalJs(`Boolean(document.querySelector('[data-modal-ok]'))`)) {
      await evalJs(`document.querySelector('[data-modal-ok]').click()`);
    }
    await waitFor(`document.querySelector('[data-opt-id]')`);
    await evalJs(`document.querySelectorAll('[data-opt-id]')[0].click()`);
    await waitFor(`document.querySelector('.feedback')`);
    const lockedAfter = await evalJs(`document.querySelectorAll('[data-opt-id]')[0].disabled`);
    assert.equal(lockedAfter, true);
    pass('PRA-01', 'Practice answer locked & explanation displayed immediately');

    // 6. EXAM-01, EXAM-02, EXAM-04, EXAM-05, LIST-01, LIST-02
    await goto(baseUrl + '#/exam');
    await waitFor(`document.getElementById('gen-source')`);
    // Shortage detection when filtered to school only
    await evalJs(`
      const sel = document.getElementById('gen-source');
      sel.value = 'school';
      sel.dispatchEvent(new Event('change'));
    `);
    await waitFor(`document.getElementById('gen-status').textContent.includes('Không đủ ngân hàng')`);
    pass('EXAM-04 (shortage)', 'Shortage reported honestly without silently lowering quota');

    // Reset filter and test two-starts fixed/generated exam
    await evalJs(`document.getElementById('gen-reset-filters').click()`);
    await waitFor(`document.getElementById('start-generated')`);
    await evalJs(`
      const p = document.getElementById('gen-audio-policy');
      p.value = 'two-starts';
      p.dispatchEvent(new Event('change'));
    `);
    await waitFor(`document.getElementById('start-generated')`);
    await evalJs(`document.getElementById('start-generated').click()`);
    await sleep(150);
    if (await evalJs(`Boolean(document.querySelector('[data-modal-ok]'))`)) {
      await evalJs(`document.querySelector('[data-modal-ok]').click()`);
    }
    await waitFor(`document.getElementById('session-timer')`);

    // Check exam privacy: NO .feedback, NO transcript before submit
    const privacy = await evalJs(`({
      hasFeedback: Boolean(document.querySelector('.feedback')),
      hasTranscript: document.body.textContent.includes('peach blossom tree') && document.body.textContent.includes('Transcript'),
      totalPaletteButtons: document.querySelectorAll('[data-jump]').length,
    })`);
    assert.equal(privacy.hasFeedback, false);
    assert.equal(privacy.hasTranscript, false);
    assert.equal(privacy.totalPaletteButtons, 40);
    pass('EXAM-02', 'Exam hides feedback/transcript before submit (40q)');

    // Check audio element persistence across Q1 -> Q2 in same listening group (LIST-01)
    const audioPersistent = await evalJs(`(() => {
      const a1 = document.querySelector('#audio-mount audio');
      if (!a1) return { hasAudio: false };
      window.__firstAudio = a1;
      document.getElementById('q-next').click();
      return { hasAudio: true };
    })()`);
    await sleep(120);
    const sameAudioEl = await evalJs(`window.__firstAudio === document.querySelector('#audio-mount audio')`);
    assert.equal(audioPersistent.hasAudio, true);
    assert.equal(sameAudioEl, true);
    pass('LIST-01', 'Same <audio> element reused across questions in same listening group');

    // Submit -> Cancel preserves session; Confirm double-click submits ONCE (EXAM-05)
    const histBefore = await evalJs(`JSON.parse(localStorage.getItem('chip-english6-v2')).history.length`);
    await evalJs(`document.getElementById('btn-submit-exam').click()`);
    await waitFor(`document.querySelector('[data-modal-cancel]')`);
    await evalJs(`document.querySelector('[data-modal-cancel]').click()`);
    await waitFor(`!document.querySelector('[data-modal-cancel]')`);
    assert.equal(await evalJs(`Boolean(JSON.parse(localStorage.getItem('chip-english6-v2')).activeSession)`), true);

    await evalJs(`document.getElementById('btn-submit-exam').click()`);
    await waitFor(`document.querySelector('[data-modal-ok]')`);
    await evalJs(`
      const btn = document.querySelector('[data-modal-ok]');
      btn.click();
      btn.click();
    `);
    await waitFor(`location.hash === '#/result'`);
    const histAfter = await evalJs(`JSON.parse(localStorage.getItem('chip-english6-v2')).history.length`);
    assert.equal(histAfter, histBefore + 1);
    pass('EXAM-05', 'Cancel preserves session; double-click submit writes exactly 1 history entry');

    // 6b. EXAM-06: All 8 fixed exams rendered with progressive difficulty badges + new audio loads cleanly
    await goto(baseUrl + '#/exam');
    await waitFor(`document.querySelectorAll('[data-start-fixed]').length === 8`);
    const examBadges = await evalJs(`({
      count: document.querySelectorAll('[data-start-fixed]').length,
      hasPlus10: document.body.textContent.includes('+10% độ khó'),
      hasPlus20: document.body.textContent.includes('+20% độ khó'),
    })`);
    assert.equal(examBadges.count, 8);
    assert.equal(examBadges.hasPlus10, true);
    assert.equal(examBadges.hasPlus20, true);

    // Launch Practice Test 8 (+10% tier), verify 40q palette and new t8-1.mp3 audio loads with 0 404s
    await evalJs(`document.querySelector('[data-start-fixed="fixed-test-8"]').click()`);
    await waitFor(`document.getElementById('session-timer') && document.body.textContent.includes('Practice Test 8')`);
    const t8AudioCheck = await evalJs(`(async () => {
      const a = document.querySelector('#audio-mount audio');
      if (!a) return { ok: false, reason: 'no audio element' };
      const res = await fetch(a.getAttribute('src'));
      const res7 = await fetch('./assets/audio/t7-1.mp3');
      return {
        ok: res.ok && res7.ok,
        status: res.status,
        status7: res7.status,
        paletteCount: document.querySelectorAll('[data-jump]').length,
      };
    })()`);
    assert.equal(t8AudioCheck.ok, true);
    assert.equal(t8AudioCheck.status, 200);
    assert.equal(t8AudioCheck.status7, 200);
    assert.equal(t8AudioCheck.paletteCount, 40);

    // Discard active Practice Test 8 cleanly so subsequent tests start without modal prompt
    await goto(baseUrl + '#/listening');
    await waitFor(`document.querySelectorAll('[data-listen-group]').length === 16`);
    await goto(baseUrl + '#/exam');
    await waitFor(`document.querySelector('[data-discard-session]')`);
    await evalJs(`document.querySelector('[data-discard-session]').click()`);
    await waitFor(`document.querySelector('[data-modal-ok]')`);
    await evalJs(`document.querySelector('[data-modal-ok]').click()`);
    await waitFor(`!document.querySelector('[data-active-session-banner]')`);
    pass('EXAM-06', 'All 8 fixed exams (+10%/+20% tiers), 16 listening groups, and new MP3 assets verified');

    // 7. READ-01: Verify sign image loads on Ex.15
    await goto(baseUrl + '#/practice');
    await waitFor(`document.querySelector('[data-ex="15"]')`);
    await evalJs(`document.querySelector('[data-ex="15"]').click()`);
    await waitFor(`document.querySelector('img.sign-img')`);
    const imgLoaded = await evalJs(`(() => {
      const img = document.querySelector('img.sign-img');
      return img.complete && img.naturalWidth > 0;
    })()`);
    assert.equal(imgLoaded, true);
    pass('READ-01', 'Sign image loads cleanly from relative ./assets/signs/');

    // 8. REV-02: Opening history detail does NOT increment attempts
    const attemptsBefore = await evalJs(`(() => {
      const st = JSON.parse(localStorage.getItem('chip-english6-v2')).questionStats;
      return Object.values(st).reduce((s, x) => s + (x.attempts || 0), 0);
    })()`);
    await goto(baseUrl + '#/progress');
    await waitFor(`document.querySelector('[data-open-hist="0"]')`);
    await evalJs(`document.querySelector('[data-open-hist="0"]').click()`);
    await waitFor(`location.hash === '#/result'`);
    const attemptsAfter = await evalJs(`(() => {
      const st = JSON.parse(localStorage.getItem('chip-english6-v2')).questionStats;
      return Object.values(st).reduce((s, x) => s + (x.attempts || 0), 0);
    })()`);
    assert.equal(attemptsAfter, attemptsBefore);
    pass('REV-02', 'Viewing history detail does not increment stats');

    // 8b. REV-03: Review modal dismiss/cancel/confirm, active banner, per-question retry, and reorder draft lock
    await evalJs(`
      const st = JSON.parse(localStorage.getItem('chip-english6-v2'));
      st.questionStats = st.questionStats || {};
      st.questionStats['t1-35'] = {
        attempts: 1,
        correctCount: 0,
        incorrectCount: 1,
        unansweredCount: 0,
        consecutiveCorrect: 0,
        distinctCorrectSessions: 0,
        lastResult: 'incorrect',
        lastAttemptAt: Date.now() - 86400000,
        lastSessionId: 'seed-wrong-1',
        needsReview: true,
        nextReviewAt: Date.now() - 3600000,
        appliedSessionIds: ['seed-wrong-1'],
      };
      st.activeSession = {
        sessionId: 'seed-active-retry',
        mode: 'practice',
        isFullExam: false,
        blueprintId: null,
        title: 'Luyện lại câu chưa đúng',
        curriculumId: 'english6-term1',
        config: { audioPolicy: 'unlimited' },
        items: [{ questionId: 't1-35', revision: 1, optionOrder: null, sectionSkill: 'writing' }],
        responses: {},
        lockedIds: [],
        marks: [],
        cursor: 0,
        startedAt: Date.now() - 60000,
        deadlineAt: null,
        status: 'in_progress',
        mediaState: {},
        seed: null,
      };
      localStorage.setItem('chip-english6-v2', JSON.stringify(st));
    `);
    await cdp.send('Page.reload', {}, sessionId);
    await goto(baseUrl + '#/review');
    await waitFor(`document.querySelector('[data-active-session-banner]') && document.querySelector('#rv-start')`);

    // Dismiss via ✕ button keeps user on #/review and preserves active session
    await evalJs(`document.getElementById('rv-start').click()`);
    await waitFor(`document.querySelector('[data-modal-dismiss]')`);
    await evalJs(`document.querySelector('[data-modal-dismiss]').click()`);
    await waitFor(`!document.querySelector('[data-modal-dismiss]')`);
    assert.equal(await evalJs(`location.hash`), '#/review');
    assert.equal(await evalJs(`JSON.parse(localStorage.getItem('chip-english6-v2')).activeSession?.title`), 'Luyện lại câu chưa đúng');

    // Cancel ("Quay lại bài cũ") navigates directly to #/session with old session
    await evalJs(`document.getElementById('rv-start').click()`);
    await waitFor(`document.querySelector('[data-modal-cancel]')`);
    await evalJs(`document.querySelector('[data-modal-cancel]').click()`);
    await waitFor(`location.hash === '#/session' && document.body.textContent.includes('Luyện lại câu chưa đúng')`);

    // Confirm ("Bỏ bài cũ & Bắt đầu mới") replaces session with review session
    await goto(baseUrl + '#/review');
    await waitFor(`document.getElementById('rv-start')`);
    await evalJs(`document.getElementById('rv-start').click()`);
    await waitFor(`document.querySelector('[data-modal-ok]')`);
    await evalJs(`document.querySelector('[data-modal-ok]').click()`);
    await waitFor(`location.hash === '#/session' && document.body.textContent.includes('Ôn lỗi & câu đến hạn')`);

    // Discard active session from #/review banner, then retry single question via [data-rv-one="t1-35"]
    await goto(baseUrl + '#/review');
    await waitFor(`document.querySelector('[data-discard-session]')`);
    await evalJs(`document.querySelector('[data-discard-session]').click()`);
    await waitFor(`document.querySelector('[data-modal-ok]')`);
    await evalJs(`document.querySelector('[data-modal-ok]').click()`);
    await waitFor(`!document.querySelector('[data-active-session-banner]')`);
    assert.equal(await evalJs(`JSON.parse(localStorage.getItem('chip-english6-v2')).activeSession`), null);

    await waitFor(`document.querySelector('[data-rv-one="t1-35"]')`);
    await evalJs(`document.querySelector('[data-rv-one="t1-35"]').click()`);
    await waitFor(`location.hash === '#/session' && document.body.textContent.includes('Ôn lại câu t1-35')`);

    // Verify reorder question (v2-wr-1) does not lock on first word click in practice mode
    await evalJs(`
      const st = JSON.parse(localStorage.getItem('chip-english6-v2'));
      st.activeSession = {
        sessionId: 'seed-reorder-test',
        mode: 'practice',
        isFullExam: false,
        blueprintId: null,
        title: 'Test reorder',
        curriculumId: 'english6-term1',
        config: { audioPolicy: 'unlimited' },
        items: [{ questionId: 'v2-wr-1', revision: 1, optionOrder: null, sectionSkill: 'writing' }],
        responses: {},
        lockedIds: [],
        marks: [],
        cursor: 0,
        startedAt: Date.now() - 1000,
        deadlineAt: null,
        status: 'in_progress',
        mediaState: {},
        seed: null,
      };
      localStorage.setItem('chip-english6-v2', JSON.stringify(st));
    `);
    await cdp.send('Page.reload', {}, sessionId);
    await waitFor(`document.querySelector('[data-reorder-add="t4"]')`);
    await evalJs(`document.querySelector('[data-reorder-add="t4"]').click()`);
    await waitFor(`document.querySelector('[data-reorder-remove="t4"]')`);
    const reorderAfterOne = await evalJs(`({
      hasFeedback: Boolean(document.querySelector('.feedback')),
      remainingEnabled: !document.querySelector('[data-reorder-add="t1"]').disabled,
      submitDisabled: document.getElementById('reorder-submit').disabled,
    })`);
    assert.equal(reorderAfterOne.hasFeedback, false);
    assert.equal(reorderAfterOne.remainingEnabled, true);
    assert.equal(reorderAfterOne.submitDisabled, true);
    await evalJs(`document.querySelector('[data-reorder-add="t1"]').click()`);
    await waitFor(`document.querySelector('[data-reorder-remove="t1"]')`);
    await evalJs(`document.querySelector('[data-reorder-add="t3"]').click()`);
    await waitFor(`document.querySelector('[data-reorder-remove="t3"]')`);
    await evalJs(`document.querySelector('[data-reorder-add="t2"]').click()`);
    await waitFor(`!document.getElementById('reorder-submit').disabled`);
    await evalJs(`document.getElementById('reorder-submit').click()`);
    await waitFor(`document.querySelector('.feedback') && document.body.textContent.includes('Chính xác')`);
    pass('REV-03', 'Review modal dismiss/cancel/confirm, active banner discard, per-row retry, and reorder draft lock verified');

    // 9. SEC-01 & STO-02: Malicious backup import sanitized, no script execution
    await goto(baseUrl + '#/settings');
    await waitFor(`document.getElementById('import-paste')`);
    await evalJs(`
      window.__xss = undefined;
      const evil = {
        schemaVersion: 2,
        state: {
          settings: { displayName: '<script>window.__xss=1<\\/script><img src=x onerror="window.__xss=2">Chíp' },
          history: [],
          questionStats: {},
          wordStats: {}
        }
      };
      document.getElementById('import-paste').value = JSON.stringify(evil);
      document.getElementById('import-preview-btn').click();
    `);
    await waitFor(`document.getElementById('import-preview-box')`);
    await evalJs(`document.getElementById('import-apply-replace').click()`);
    await waitFor(`document.querySelector('[data-modal-ok]')`);
    await evalJs(`document.querySelector('[data-modal-ok]').click()`);
    await sleep(150);
    const xssCheck = await evalJs(`({
      xss: window.__xss,
      name: JSON.parse(localStorage.getItem('chip-english6-v2')).settings.displayName,
    })`);
    assert.equal(xssCheck.xss, undefined);
    assert.equal(xssCheck.name, 'Chíp');
    pass('SEC-01 & STO-02', 'XSS backup sanitized; no script executed');

    // 10. UI-01: Responsive overflow check at 360, 390, 768, 1280 across key views
    const viewports = [[360, 800], [390, 844], [768, 1024], [1280, 800]];
    const routes = ['#/home', '#/units', '#/vocab', '#/grammar', '#/listening', '#/practice', '#/exam', '#/review', '#/progress', '#/settings'];
    for (const [w, h] of viewports) {
      await setViewport(w, h);
      for (const r of routes) {
        await goto(baseUrl + r);
        const overflow = await evalJs(`document.documentElement.scrollWidth - window.innerWidth`);
        assert.ok(overflow <= 1, `Horizontal overflow ${overflow}px at ${w}x${h} on ${r}`);
      }
    }
    pass('UI-01', 'Zero horizontal overflow across 360/390/768/1280px on all 10 routes');

    // Check 0 404s and 0 JS exceptions
    assert.equal(failedRequests.length, 0, `Failed HTTP requests: ${JSON.stringify(failedRequests)}`);
    assert.equal(exceptions.length, 0, `Uncaught JS exceptions: ${JSON.stringify(exceptions)}`);
    pass('RUNTIME', '0 uncaught JS errors and 0 404/failed asset requests');
  } finally {
    cdp.close();
    proc.kill('SIGTERM');
    server.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

main().catch((err) => {
  console.error('E2E FAILED:', err);
  process.exit(1);
});
