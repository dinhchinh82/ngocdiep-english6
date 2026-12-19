import { escapeHtml } from '../utils/sanitize.js';
import { SKILL_LABELS, SKILL_ICONS, EXERCISE_NAMES } from '../domain/question-bank.js';
import { filterQuestions, selectPracticeQuestions } from '../domain/filters.js';
import { buildCustomMiniTest } from '../domain/exam-generator.js';
import { showToast, renderActiveSessionBanner, bindActiveSessionBanner } from './components.js';

const filterState = {
  skill: 'all',
  unitId: 'all',
  topicId: 'all',
  grammarId: 'all',
  exercise: 'all',
  sourceId: 'all',
  phoneticsSubskill: 'all',
  status: 'all',
  limit: '10',
  mode: 'practice',
  randomize: true,
  includeSupplemental: true,
};

export function renderPractice(container, ctx) {
  const { bank, state, clock } = ctx;
  if (ctx.query?.skill) {
    filterState.skill = ctx.query.skill;
    ctx.query.skill = null;
  }

  const computePool = () => filterQuestions(bank.allGraded, {
    skill: filterState.skill,
    unitId: filterState.unitId,
    topicId: filterState.topicId,
    grammarId: filterState.grammarId,
    exercise: filterState.exercise === 'all' ? 'all' : Number(filterState.exercise),
    sourceId: filterState.sourceId,
    phoneticsSubskill: filterState.skill === 'phonetics' ? filterState.phoneticsSubskill : 'all',
    status: filterState.status,
    includeSupplemental: filterState.includeSupplemental,
  }, state, clock);

  const pool = computePool();
  const groupCount = new Set(pool.map((q) => q.groupId).filter(Boolean)).size;
  const reqLimit = filterState.limit === 'all' ? pool.length : Number(filterState.limit);
  const actualEstimate = Math.min(pool.length, reqLimit);

  container.innerHTML = `
    <h1>Luyện tập theo bộ lọc</h1>
    <p class="muted">Lọc kết hợp nhiều chiều (AND giữa các bộ lọc). Giữ nguyên ngữ cảnh bài đọc/bài nghe, không lặp lại ID câu hỏi.</p>

    ${renderActiveSessionBanner(state, bank)}

    <div class="card">
      <h2>Thiết lập bài luyện</h2>
      <div class="controls">
        <label class="field">Kỹ năng
          <select id="f-skill">
            <option value="all" ${filterState.skill === 'all' ? 'selected' : ''}>Tất cả kỹ năng</option>
            ${['listening', 'phonetics', 'grammar', 'reading', 'writing', 'vocabulary'].map((k) => `<option value="${k}" ${filterState.skill === k ? 'selected' : ''}>${escapeHtml(SKILL_LABELS[k])}</option>`).join('')}
          </select>
        </label>
        <label class="field">Unit
          <select id="f-unit">
            <option value="all" ${filterState.unitId === 'all' ? 'selected' : ''}>Tất cả Unit</option>
            ${bank.units.map((u) => `<option value="${u.id}" ${filterState.unitId === u.id ? 'selected' : ''}>Unit ${u.number}: ${escapeHtml(u.title)}</option>`).join('')}
          </select>
        </label>
        <label class="field">Chủ đề
          <select id="f-topic">
            <option value="all" ${filterState.topicId === 'all' ? 'selected' : ''}>Tất cả chủ đề</option>
            ${bank.topics.themes.map((t) => `<option value="${t.id}" ${filterState.topicId === t.id ? 'selected' : ''}>${escapeHtml(t.label)}</option>`).join('')}
          </select>
        </label>
        <label class="field">Chủ điểm ngữ pháp
          <select id="f-grammar">
            <option value="all" ${filterState.grammarId === 'all' ? 'selected' : ''}>Tất cả chủ điểm</option>
            ${bank.topics.grammarTopics.map((g) => `<option value="${g.id}" ${filterState.grammarId === g.id ? 'selected' : ''}>${escapeHtml(g.titleVi)}</option>`).join('')}
          </select>
        </label>
        ${filterState.skill === 'phonetics' ? `
          <label class="field">Dạng phát âm
            <select id="f-phon">
              <option value="all" ${filterState.phoneticsSubskill === 'all' ? 'selected' : ''}>Cả phát âm &amp; trọng âm</option>
              <option value="sound" ${filterState.phoneticsSubskill === 'sound' ? 'selected' : ''}>Phát âm phần gạch chân</option>
              <option value="stress" ${filterState.phoneticsSubskill === 'stress' ? 'selected' : ''}>Trọng âm từ</option>
            </select>
          </label>
        ` : ''}
        <label class="field">Exercise (đề cương)
          <select id="f-exercise">
            <option value="all" ${filterState.exercise === 'all' ? 'selected' : ''}>Mọi Exercise</option>
            ${Object.entries(EXERCISE_NAMES).map(([n, t]) => `<option value="${n}" ${String(filterState.exercise) === n ? 'selected' : ''}>Ex.${n} · ${escapeHtml(t)}</option>`).join('')}
          </select>
        </label>
        <label class="field">Nguồn
          <select id="f-source">
            <option value="all" ${filterState.sourceId === 'all' ? 'selected' : ''}>Mọi nguồn</option>
            <option value="school" ${filterState.sourceId === 'school' ? 'selected' : ''}>Đề cương trường</option>
            <option value="mock" ${filterState.sourceId === 'mock' ? 'selected' : ''}>Bộ ${bank.exams.length} đề thi thử (Test 1–${bank.exams.length})</option>
            <option value="supp" ${filterState.sourceId === 'supp' ? 'selected' : ''}>Từ vựng &amp; ngữ pháp bổ trợ</option>
            <option value="v2-practice" ${filterState.sourceId === 'v2-practice' ? 'selected' : ''}>Bài luyện V2 bổ sung</option>
          </select>
        </label>
        <label class="field">Trạng thái
          <select id="f-status">
            <option value="all" ${filterState.status === 'all' ? 'selected' : ''}>Tất cả câu</option>
            <option value="unseen" ${filterState.status === 'unseen' ? 'selected' : ''}>Chưa làm (unseen)</option>
            <option value="wrong" ${filterState.status === 'wrong' ? 'selected' : ''}>Cần ôn / sai (wrong)</option>
            <option value="due" ${filterState.status === 'due' ? 'selected' : ''}>Đến hạn ôn (due)</option>
          </select>
        </label>
        <label class="field">Chế độ
          <select id="f-mode">
            <option value="practice" ${filterState.mode === 'practice' ? 'selected' : ''}>Luyện tập (giải thích ngay)</option>
            <option value="mini_test" ${filterState.mode === 'mini_test' ? 'selected' : ''}>Mini test (chấm cuối lượt)</option>
          </select>
        </label>
        <label class="field">Số câu
          <select id="f-limit">
            ${['5', '10', '20', '40', 'all'].map((v) => `<option value="${v}" ${filterState.limit === v ? 'selected' : ''}>${v === 'all' ? 'Tất cả' : v + ' câu'}</option>`).join('')}
          </select>
        </label>
      </div>

      <div class="row mt-1">
        <label class="checkbox-label">
          <input type="checkbox" id="f-random" ${filterState.randomize ? 'checked' : ''}>
          <span>Trộn ngẫu nhiên (không lặp)</span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" id="f-supp" ${filterState.includeSupplemental ? 'checked' : ''}>
          <span>Kèm bài luyện V2 (điền từ / sắp xếp / dictation / tự viết)</span>
        </label>
      </div>

      <div class="banner ${pool.length ? '' : 'amber'} mt-2" id="f-preview">
        Đủ điều kiện: <strong>${pool.length} câu</strong>${groupCount ? ` (gồm ${groupCount} nhóm bài đọc/nghe)` : ''}.
        ${pool.length ? `Sẽ tạo lượt khoảng <strong>${actualEstimate} câu</strong>${pool.length < reqLimit ? ' (ít hơn mức yêu cầu, không lặp ID)' : ''}.` : 'Không có câu hỏi phù hợp — vui lòng nới rộng bộ lọc.'}
      </div>

      <div class="row">
        <button type="button" class="primary" id="f-start" ${pool.length ? '' : 'disabled'}>Bắt đầu luyện →</button>
        <button type="button" class="outline" id="f-reset">Xóa bộ lọc</button>
      </div>
    </div>

    <h2 class="mt-3">Luyện nhanh theo kỹ năng</h2>
    <div class="grid">
      ${['listening', 'phonetics', 'grammar', 'reading', 'writing', 'vocabulary'].map((k) => {
        const cnt = bank.allGraded.filter((q) => q.skill === k).length;
        return `
          <button type="button" class="tile" data-quick-skill="${k}">
            <span class="icon" aria-hidden="true">${SKILL_ICONS[k]}</span>
            <strong>${escapeHtml(SKILL_LABELS[k])}</strong>
            <span class="desc">Tối đa 20 câu ngẫu nhiên</span>
            <span class="badge">${cnt} câu</span>
          </button>
        `;
      }).join('')}
    </div>

    <h2 class="mt-3">Đề cương trường theo Exercise</h2>
    <div class="grid">
      ${Object.entries(EXERCISE_NAMES).map(([n, t]) => {
        const cnt = bank.v1Baseline.filter((q) => q.exercise === Number(n)).length;
        return `
          <button type="button" class="tile" data-ex="${n}">
            <strong>Ex. ${n}</strong>
            <span class="desc">${escapeHtml(t)}</span>
            <span class="badge">${cnt} câu</span>
          </button>
        `;
      }).join('')}
    </div>
    <p class="muted">Ex.15 câu 3 bị mờ và Ex.17–18 thiếu audio gốc nên được tách sang danh sách chờ (<code>pending.json</code>), không đưa vào chấm điểm.</p>
  `;

  bindActiveSessionBanner(container, ctx);

  const bindSelect = (id, key) => {
    container.querySelector(id)?.addEventListener('change', (e) => {
      filterState[key] = e.target.value;
      renderPractice(container, ctx);
    });
  };
  bindSelect('#f-skill', 'skill');
  bindSelect('#f-unit', 'unitId');
  bindSelect('#f-topic', 'topicId');
  bindSelect('#f-grammar', 'grammarId');
  bindSelect('#f-phon', 'phoneticsSubskill');
  bindSelect('#f-exercise', 'exercise');
  bindSelect('#f-source', 'sourceId');
  bindSelect('#f-status', 'status');
  bindSelect('#f-mode', 'mode');
  bindSelect('#f-limit', 'limit');

  container.querySelector('#f-random')?.addEventListener('change', (e) => { filterState.randomize = e.target.checked; });
  container.querySelector('#f-supp')?.addEventListener('change', (e) => {
    filterState.includeSupplemental = e.target.checked;
    renderPractice(container, ctx);
  });

  container.querySelector('#f-reset')?.addEventListener('click', () => {
    Object.assign(filterState, {
      skill: 'all', unitId: 'all', topicId: 'all', grammarId: 'all', exercise: 'all',
      sourceId: 'all', phoneticsSubskill: 'all', status: 'all', limit: '10',
      mode: 'practice', randomize: true, includeSupplemental: true,
    });
    renderPractice(container, ctx);
  });

  container.querySelector('#f-start')?.addEventListener('click', () => {
    const chosenPool = computePool();
    if (!chosenPool.length) { showToast('Không có câu hỏi phù hợp.'); return; }
    const sel = selectPracticeQuestions(chosenPool, {
      limit: filterState.limit === 'all' ? 'all' : Number(filterState.limit),
      randomize: filterState.randomize,
      preserveGroups: true,
    }, bank);
    if (sel.notice) showToast(sel.notice, 3500);
    const title = filterState.skill === 'all' ? 'Luyện tập tổng hợp' : SKILL_LABELS[filterState.skill];
    if (filterState.mode === 'mini_test') {
      const gradable = sel.questions.filter((q) => q.kind !== 'self_assess');
      if (!gradable.length) { showToast('Mini test cần ít nhất 1 câu chấm tự động.'); return; }
      const built = buildCustomMiniTest({
        title: `Mini test · ${title}`,
        questions: gradable,
        durationMinutes: Math.max(5, Math.ceil(gradable.length * 1.2)),
        shuffleOptions: false,
      }, bank);
      if (built.ok) ctx.startBuiltSession(built);
    } else {
      ctx.startSessionFromQuestions(title, sel.questions, 'practice');
    }
  });

  container.querySelectorAll('[data-quick-skill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const skill = btn.dataset.quickSkill;
      const p = filterQuestions(bank.allGraded, { skill }, state, clock);
      const sel = selectPracticeQuestions(p, { limit: 20, randomize: true, preserveGroups: true }, bank);
      ctx.startSessionFromQuestions(SKILL_LABELS[skill], sel.questions, 'practice');
    });
  });

  container.querySelectorAll('[data-ex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ex = Number(btn.dataset.ex);
      const qs = bank.v1Baseline.filter((q) => q.exercise === ex);
      ctx.startSessionFromQuestions(`Ex. ${ex} · ${EXERCISE_NAMES[ex]}`, qs, 'practice');
    });
  });
}
