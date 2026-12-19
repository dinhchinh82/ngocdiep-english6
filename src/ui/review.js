import { escapeHtml, stripHtml } from '../utils/sanitize.js';
import { SKILL_LABELS } from '../domain/question-bank.js';
import { getDueQuestionIds, getWrongQuestionIds, getDueWordIds } from '../domain/mastery.js';
import { showToast, renderActiveSessionBanner, bindActiveSessionBanner } from './components.js';

const rvFilter = {
  queue: 'due', // due | wrong | unanswered
  unitId: 'all',
  grammarId: 'all',
  skill: 'all',
  limit: '20',
};

export function renderReview(container, ctx) {
  const { bank, state, clock } = ctx;
  const dueQIds = getDueQuestionIds(state, bank, clock);
  const wrongQIds = getWrongQuestionIds(state, bank);
  const unansweredIds = Object.entries(state.questionStats || {})
    .filter(([qid, st]) => bank.byId[qid] && (st.unansweredCount || 0) > 0)
    .map(([qid]) => qid);
  const dueWIds = getDueWordIds(state, bank, clock);

  const baseIds = rvFilter.queue === 'wrong'
    ? wrongQIds
    : rvFilter.queue === 'unanswered'
      ? unansweredIds
      : dueQIds;

  const filteredIds = baseIds.filter((qid) => {
    const q = bank.byId[qid];
    if (!q) return false;
    if (rvFilter.unitId !== 'all' && !(q.unitIds || []).includes(rvFilter.unitId)) return false;
    if (rvFilter.grammarId !== 'all' && !(q.grammarIds || []).includes(rvFilter.grammarId)) return false;
    if (rvFilter.skill !== 'all' && q.skill !== rvFilter.skill) return false;
    return true;
  });

  const limitNum = rvFilter.limit === 'all' ? filteredIds.length : Number(rvFilter.limit);
  const plannedIds = filteredIds.slice(0, limitNum);

  container.innerHTML = `
    <h1>Ôn lỗi &amp; Lịch ôn đến hạn</h1>
    <p class="muted">Câu trả lời sai sẽ tự động được lên lịch ôn ngày hôm sau. Để gỡ khỏi danh sách cần ôn, cần trả lời đúng <strong>2 lần liên tiếp ở 2 lượt khác nhau</strong>.</p>

    ${renderActiveSessionBanner(state, bank)}

    <div class="stats-grid">
      <div class="card stat-card"><strong>${dueQIds.length}</strong><small>Câu đến hạn ôn</small></div>
      <div class="card stat-card"><strong>${wrongQIds.length}</strong><small>Câu sai / cần ôn</small></div>
      <div class="card stat-card"><strong>${unansweredIds.length}</strong><small>Câu từng bỏ trống</small></div>
      <div class="card stat-card"><strong>${dueWIds.length}</strong><small>Từ vựng đến hạn</small></div>
    </div>

    <div class="card mb-2">
      <h2>Lọc danh sách ôn tập</h2>
      <div class="controls">
        <label class="field">Hàng đợi
          <select id="rv-queue">
            <option value="due" ${rvFilter.queue === 'due' ? 'selected' : ''}>Đến hạn ôn (quá hạn trước)</option>
            <option value="wrong" ${rvFilter.queue === 'wrong' ? 'selected' : ''}>Tất cả câu sai / cần ôn</option>
            <option value="unanswered" ${rvFilter.queue === 'unanswered' ? 'selected' : ''}>Từng bỏ trống trong bài thi</option>
          </select>
        </label>
        <label class="field">Kỹ năng
          <select id="rv-skill">
            <option value="all" ${rvFilter.skill === 'all' ? 'selected' : ''}>Tất cả</option>
            ${['listening', 'phonetics', 'grammar', 'reading', 'writing', 'vocabulary'].map((k) => `<option value="${k}" ${rvFilter.skill === k ? 'selected' : ''}>${escapeHtml(SKILL_LABELS[k])}</option>`).join('')}
          </select>
        </label>
        <label class="field">Unit
          <select id="rv-unit">
            <option value="all" ${rvFilter.unitId === 'all' ? 'selected' : ''}>Tất cả Unit</option>
            ${bank.units.map((u) => `<option value="${u.id}" ${rvFilter.unitId === u.id ? 'selected' : ''}>Unit ${u.number}: ${escapeHtml(u.title)}</option>`).join('')}
          </select>
        </label>
        <label class="field">Chủ điểm ngữ pháp
          <select id="rv-grammar">
            <option value="all" ${rvFilter.grammarId === 'all' ? 'selected' : ''}>Tất cả</option>
            ${bank.topics.grammarTopics.map((g) => `<option value="${g.id}" ${rvFilter.grammarId === g.id ? 'selected' : ''}>${escapeHtml(g.titleVi)}</option>`).join('')}
          </select>
        </label>
        <label class="field">Số câu
          <select id="rv-limit">
            ${['10', '20', 'all'].map((v) => `<option value="${v}" ${rvFilter.limit === v ? 'selected' : ''}>${v === 'all' ? 'Tất cả' : v + ' câu'}</option>`).join('')}
          </select>
        </label>
      </div>

      <div class="row between mt-2">
        <span class="muted">Tìm thấy <strong>${filteredIds.length}</strong> câu phù hợp · Sẽ ôn <strong>${plannedIds.length}</strong> câu.</span>
        <button type="button" class="primary" id="rv-start" ${plannedIds.length ? '' : 'disabled'}>Bắt đầu ôn ${plannedIds.length} câu →</button>
      </div>
    </div>

    ${dueWIds.length ? `
      <div class="banner row between">
        <div><strong>Có ${dueWIds.length} từ vựng đến hạn ôn!</strong><br>Ôn nhanh bằng flashcard spaced repetition.</div>
        <a class="btn primary" href="#/vocab?due=1">Ôn Flashcard →</a>
      </div>
    ` : ''}

    <div class="card">
      <h2>Xem trước danh sách (${Math.min(20, filteredIds.length)}/${filteredIds.length} câu đầu)</h2>
      ${filteredIds.length ? `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Mã</th><th>Kỹ năng</th><th>Nội dung</th><th>Đúng liên tiếp</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${filteredIds.slice(0, 20).map((qid) => {
                const q = bank.byId[qid];
                const st = state.questionStats?.[qid];
                return `
                  <tr>
                    <td><code>${escapeHtml(qid)}</code></td>
                    <td>${escapeHtml(SKILL_LABELS[q.skill] || q.skill)}</td>
                    <td>${escapeHtml(stripHtml(q.prompt).slice(0, 68))}</td>
                    <td>${st ? `${st.consecutiveCorrect || 0}/2` : 'V1'}</td>
                    <td><button type="button" class="outline small-btn" data-rv-one="${escapeHtml(qid)}">Làm lại</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      ` : '<p class="muted">Tuyệt vời! Chưa có câu nào cần ôn trong mục này.</p>'}
    </div>
  `;

  const bind = (id, key) => {
    container.querySelector(id)?.addEventListener('change', (e) => {
      rvFilter[key] = e.target.value;
      renderReview(container, ctx);
    });
  };
  bind('#rv-queue', 'queue');
  bind('#rv-skill', 'skill');
  bind('#rv-unit', 'unitId');
  bind('#rv-grammar', 'grammarId');
  bind('#rv-limit', 'limit');

  bindActiveSessionBanner(container, ctx);

  container.querySelector('#rv-start')?.addEventListener('click', () => {
    const qs = plannedIds.map((id) => bank.byId[id]).filter(Boolean);
    if (!qs.length) { showToast('Không có câu nào để ôn.'); return; }
    ctx.startSessionFromQuestions('Ôn lỗi & câu đến hạn', qs, 'practice');
  });

  container.querySelectorAll('[data-rv-one]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = bank.byId[btn.dataset.rvOne];
      if (!q) return;
      ctx.startSessionFromQuestions(`Ôn lại câu ${q.id}`, [q], 'practice');
    });
  });
}
