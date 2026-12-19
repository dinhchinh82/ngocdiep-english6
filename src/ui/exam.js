import { escapeHtml } from '../utils/sanitize.js';
import { SKILL_LABELS } from '../domain/question-bank.js';
import { generateBlueprintExam, buildCustomMiniTest } from '../domain/exam-generator.js';
import { filterQuestions, selectPracticeQuestions } from '../domain/filters.js';
import { randomSeedString } from '../utils/rng.js';
import { showToast, renderActiveSessionBanner, bindActiveSessionBanner } from './components.js';

const genConfig = {
  seed: '',
  sourceId: 'all',
  unitId: 'all',
  shuffleOptions: true,
  audioPolicy: 'unlimited',
  prioritizeUnseen: true,
};

const miniConfig = {
  skill: 'all',
  unitId: 'all',
  count: 10,
  durationMinutes: 15,
};

export function renderExam(container, ctx) {
  const { bank, state, clock } = ctx;
  const bp = bank.blueprintsById['term1-40q-v1'];

  // Preview generator feasibility
  const preview = generateBlueprintExam({
    blueprintId: 'term1-40q-v1',
    filters: {
      sourceId: genConfig.sourceId,
      unitId: genConfig.unitId,
    },
    seed: genConfig.seed || 'preview',
    shuffleOptions: genConfig.shuffleOptions,
    audioPolicy: genConfig.audioPolicy,
    prioritizeUnseen: genConfig.prioritizeUnseen,
  }, bank, state);

  const miniPool = filterQuestions(bank.allGraded, {
    skill: miniConfig.skill,
    unitId: miniConfig.unitId,
    includeSupplemental: false,
    kinds: ['mcq', 'tf'],
  }, state, clock);

  container.innerHTML = `
    <h1>Trung tâm Thi thử</h1>
    <p class="muted">Cấu trúc đề chuẩn học kỳ I (40 câu · 60 phút · thang 10 · 0,25 điểm/câu). Không hiện đáp án hay transcript trước khi nộp bài.</p>

    ${renderActiveSessionBanner(state, bank)}

    <h2>1. Bộ ${bank.exams.length} đề thi thử theo lộ trình độ khó</h2>
    <div class="two mb-2">
      ${bank.exams.map((ex, i) => `
        <div class="card">
          <div class="row between">
            <div class="row">
              <span class="tag">ĐỀ ${String(i + 1).padStart(2, '0')}</span>
              ${ex.difficultyLabel ? `<span class="badge ${escapeHtml(ex.difficultyBadgeClass || '')}">${escapeHtml(ex.difficultyLabel)}</span>` : ''}
            </div>
            <span class="muted">60 phút · 40 câu</span>
          </div>
          <h3 class="mt-2" style="font-size:20px">${escapeHtml(ex.title)}</h3>
          <p class="muted">${escapeHtml(ex.subtitle)}</p>
          <button type="button" class="primary mt-1" data-start-fixed="${escapeHtml(ex.id)}">Bắt đầu ${escapeHtml(ex.title)} →</button>
        </div>
      `).join('')}
    </div>

    <div class="card row between mb-2">
      <div>
        <h3>Đề tổng hợp trộn phần (V1 legacy)</h3>
        <p class="muted">Chọn ngẫu nhiên từng phần (8 nghe, 6 âm, 12 ngữ pháp, 8 đọc, 6 viết) từ hai đề thử, bảo toàn nguyên nhóm bài đọc/nghe.</p>
      </div>
      <button type="button" class="primary" id="start-mixed-v1">Tạo đề trộn V1 →</button>
    </div>

    <h2>2. Sinh đề theo blueprint (V2 Engine)</h2>
    <div class="card mb-2">
      <p class="muted"><strong>Blueprint:</strong> ${bp.sections.map((s) => `${s.code}. ${s.count} ${s.skill}`).join(' · ')} = 40 câu / 10 điểm. Không bao giờ lấy câu từ vựng thế chỗ ngữ pháp hay lặp ID.</p>

      <div class="controls mt-2">
        <label class="field">Mã seed (để tái lập đúng đề)
          <input type="text" id="gen-seed" placeholder="Để trống = ngẫu nhiên" value="${escapeHtml(genConfig.seed)}">
        </label>
        <label class="field">Nguồn câu hỏi
          <select id="gen-source">
            <option value="all" ${genConfig.sourceId === 'all' ? 'selected' : ''}>Tất cả nguồn đủ chuẩn thi</option>
            <option value="mock" ${genConfig.sourceId === 'mock' ? 'selected' : ''}>Chỉ bộ ${bank.exams.length} đề thi thử (Test 1–${bank.exams.length})</option>
            <option value="school" ${genConfig.sourceId === 'school' ? 'selected' : ''}>Chỉ đề cương trường (kiểm tra thiếu nguồn)</option>
          </select>
        </label>
        <label class="field">Lọc theo Unit
          <select id="gen-unit">
            <option value="all" ${genConfig.unitId === 'all' ? 'selected' : ''}>Tất cả Unit</option>
            ${bank.units.map((u) => `<option value="${u.id}" ${genConfig.unitId === u.id ? 'selected' : ''}>Unit ${u.number}: ${escapeHtml(u.title)}</option>`).join('')}
          </select>
        </label>
        <label class="field">Chính sách phát âm thanh
          <select id="gen-audio-policy">
            <option value="unlimited" ${genConfig.audioPolicy === 'unlimited' ? 'selected' : ''}>Không giới hạn lượt nghe (như V1)</option>
            <option value="two-starts" ${genConfig.audioPolicy === 'two-starts' ? 'selected' : ''}>Tối đa 2 lượt bắt đầu / đoạn</option>
          </select>
        </label>
      </div>

      <div class="row mt-1">
        <label class="checkbox-label">
          <input type="checkbox" id="gen-shuffle" ${genConfig.shuffleOptions ? 'checked' : ''}>
          <span>Trộn thứ tự đáp án A/B/C/D (giữ nguyên đáp án gốc)</span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" id="gen-unseen" ${genConfig.prioritizeUnseen ? 'checked' : ''}>
          <span>Ưu tiên câu chưa làm</span>
        </label>
      </div>

      ${preview.ok ? `
        <div class="banner green mt-2" id="gen-status">
          <strong>✓ Đủ ngân hàng để sinh đề chuẩn 40 câu / 60 phút / 10 điểm!</strong><br>
          Audio: ${genConfig.audioPolicy === 'two-starts' ? 'Giới hạn 2 lượt bắt đầu mỗi đoạn (lưu qua reload).' : 'Nghe lại không giới hạn.'}
        </div>
        <div class="row">
          <button type="button" class="primary" id="start-generated">Sinh đề &amp; Bắt đầu thi →</button>
          <button type="button" class="outline" id="random-seed-btn">Tạo mã seed mới</button>
        </div>
      ` : `
        <div class="banner red mt-2" id="gen-status">
          <strong>⚠ ${escapeHtml(preview.error)}</strong>
          <ul class="mt-1 mb-1">
            ${(preview.shortages || []).map((s) => `<li><strong>${escapeHtml(s.label)}:</strong> có ${s.available}/${s.required} câu — ${escapeHtml(s.reason)}</li>`).join('')}
          </ul>
          <small>Hệ thống KHÔNG tự giảm quota hay lặp câu. Bạn có thể chọn đề cố định, đề trộn V1, bỏ bộ lọc, hoặc tạo Mini test bên dưới.</small>
        </div>
        <div class="row">
          <button type="button" class="outline" id="gen-reset-filters">Đặt lại bộ lọc</button>
          <button type="button" class="primary" data-start-fixed="fixed-test-1">Làm Practice Test 1</button>
        </div>
      `}
    </div>

    <h2>3. Mini test tùy chỉnh (không phải full exam 40 câu)</h2>
    <div class="card">
      <div class="controls">
        <label class="field">Kỹ năng
          <select id="mini-skill">
            <option value="all" ${miniConfig.skill === 'all' ? 'selected' : ''}>Tất cả kỹ năng</option>
            ${['listening', 'phonetics', 'grammar', 'reading', 'writing', 'vocabulary'].map((k) => `<option value="${k}" ${miniConfig.skill === k ? 'selected' : ''}>${escapeHtml(SKILL_LABELS[k])}</option>`).join('')}
          </select>
        </label>
        <label class="field">Unit
          <select id="mini-unit">
            <option value="all" ${miniConfig.unitId === 'all' ? 'selected' : ''}>Tất cả Unit</option>
            ${bank.units.map((u) => `<option value="${u.id}" ${miniConfig.unitId === u.id ? 'selected' : ''}>Unit ${u.number}: ${escapeHtml(u.title)}</option>`).join('')}
          </select>
        </label>
        <label class="field">Số câu
          <select id="mini-count">
            ${[10, 15, 20].map((n) => `<option value="${n}" ${miniConfig.count === n ? 'selected' : ''}>${n} câu</option>`).join('')}
          </select>
        </label>
        <label class="field">Thời gian (phút)
          <select id="mini-time">
            ${[0, 10, 15, 20, 30].map((m) => `<option value="${m}" ${miniConfig.durationMinutes === m ? 'selected' : ''}>${m === 0 ? 'Không giới hạn' : m + ' phút'}</option>`).join('')}
          </select>
        </label>
      </div>
      <p class="muted mt-2">Đủ điều kiện: <strong>${miniPool.length}</strong> câu. Điểm tính theo thang /10 của riêng bài mini test.</p>
      <button type="button" class="primary" id="start-mini-test" ${miniPool.length ? '' : 'disabled'}>Bắt đầu Mini test →</button>
    </div>
  `;

  bindActiveSessionBanner(container, ctx);

  container.querySelectorAll('[data-start-fixed]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.startFixedExam(btn.dataset.startFixed));
  });

  container.querySelector('#start-mixed-v1')?.addEventListener('click', () => ctx.startMixedExam());

  container.querySelector('#gen-seed')?.addEventListener('input', (e) => { genConfig.seed = e.target.value; });
  container.querySelector('#gen-source')?.addEventListener('change', (e) => { genConfig.sourceId = e.target.value; renderExam(container, ctx); });
  container.querySelector('#gen-unit')?.addEventListener('change', (e) => { genConfig.unitId = e.target.value; renderExam(container, ctx); });
  container.querySelector('#gen-audio-policy')?.addEventListener('change', (e) => { genConfig.audioPolicy = e.target.value; renderExam(container, ctx); });
  container.querySelector('#gen-shuffle')?.addEventListener('change', (e) => { genConfig.shuffleOptions = e.target.checked; });
  container.querySelector('#gen-unseen')?.addEventListener('change', (e) => { genConfig.prioritizeUnseen = e.target.checked; });

  container.querySelector('#random-seed-btn')?.addEventListener('click', () => {
    genConfig.seed = randomSeedString('exam');
    renderExam(container, ctx);
  });

  container.querySelector('#gen-reset-filters')?.addEventListener('click', () => {
    genConfig.sourceId = 'all';
    genConfig.unitId = 'all';
    renderExam(container, ctx);
  });

  container.querySelector('#start-generated')?.addEventListener('click', () => {
    const built = generateBlueprintExam({
      blueprintId: 'term1-40q-v1',
      filters: { sourceId: genConfig.sourceId, unitId: genConfig.unitId },
      seed: genConfig.seed || randomSeedString('exam'),
      shuffleOptions: genConfig.shuffleOptions,
      audioPolicy: genConfig.audioPolicy,
      prioritizeUnseen: genConfig.prioritizeUnseen,
    }, bank, state);
    if (!built.ok) {
      showToast(built.error);
      renderExam(container, ctx);
      return;
    }
    ctx.startBuiltSession(built);
  });

  container.querySelector('#mini-skill')?.addEventListener('change', (e) => { miniConfig.skill = e.target.value; renderExam(container, ctx); });
  container.querySelector('#mini-unit')?.addEventListener('change', (e) => { miniConfig.unitId = e.target.value; renderExam(container, ctx); });
  container.querySelector('#mini-count')?.addEventListener('change', (e) => { miniConfig.count = Number(e.target.value); });
  container.querySelector('#mini-time')?.addEventListener('change', (e) => { miniConfig.durationMinutes = Number(e.target.value); });

  container.querySelector('#start-mini-test')?.addEventListener('click', () => {
    const sel = selectPracticeQuestions(miniPool, { limit: miniConfig.count, randomize: true, preserveGroups: true }, bank);
    const built = buildCustomMiniTest({
      title: `Mini test (${sel.questions.length} câu)`,
      questions: sel.questions,
      durationMinutes: miniConfig.durationMinutes || null,
      shuffleOptions: true,
    }, bank);
    if (built.ok) ctx.startBuiltSession(built);
  });
}
