import { escapeHtml, sanitizeHtml, stripHtml } from '../utils/sanitize.js';
import { formatDurationVi, formatLocalDateTime } from '../utils/time.js';
import { SKILL_LABELS } from '../domain/question-bank.js';
import { gradeQuestion, formatUserResponse, formatOptionText } from '../domain/grading.js';
import { renderEmptyState } from './components.js';

let reviewFilter = 'all'; // all | wrong | unanswered
let breakdownTab = 'skill'; // skill | unit | grammar

export function renderResult(container, ctx) {
  const { bank } = ctx;
  const r = ctx.lastResult;
  if (!r) {
    container.innerHTML = renderEmptyState('Chưa có kết quả bài làm', 'Hãy chọn một bài trong lịch sử hoặc bắt đầu làm bài mới.', '#/progress', 'Xem lịch sử');
    return;
  }

  const scoreStr = Number(r.score || 0).toFixed(2).replace(/\.00$/, '');
  const items = r.items || [];
  const incorrectIds = [];
  const reviewRows = items.map((it, idx) => {
    const q = bank.byId[it.questionId];
    if (!q) return null;
    const resp = r.responses?.[q.id];
    const outcome = gradeQuestion(q, resp);
    if (outcome.status !== 'correct' && outcome.status !== 'self_assess') {
      incorrectIds.push(q.id);
    }
    return { idx, q, resp, outcome };
  }).filter(Boolean);

  const visibleRows = reviewRows.filter((row) => {
    if (reviewFilter === 'wrong') return row.outcome.status === 'incorrect' || row.outcome.status === 'invalid';
    if (reviewFilter === 'unanswered') return row.outcome.status === 'unanswered';
    return true;
  });

  const renderBreakdownMap = (map, labelFn) => {
    const entries = Object.entries(map || {});
    if (!entries.length) return '<p class="muted">Không có dữ liệu phân tích chi tiết cho mục này.</p>';
    return entries.map(([k, v]) => `
      <div class="result-line">
        <span>${escapeHtml(labelFn(k))}</span>
        <strong>${v.correct}/${v.total} đúng ${v.unanswered ? `<small class="muted">(${v.unanswered} trống)</small>` : ''}</strong>
      </div>
    `).join('');
  };

  let breakdownHtml = '';
  if (breakdownTab === 'skill') {
    breakdownHtml = renderBreakdownMap(r.breakdown?.bySkill, (k) => SKILL_LABELS[k] || k);
  } else if (breakdownTab === 'unit') {
    breakdownHtml = renderBreakdownMap(r.breakdown?.byUnit, (k) => {
      const u = bank.unitsById[k];
      return u ? `Unit ${u.number}: ${u.title}` : k;
    });
  } else {
    breakdownHtml = renderBreakdownMap(r.breakdown?.byGrammar, (k) => {
      const g = bank.grammarById[k];
      return g ? g.titleVi : k;
    });
  }

  const encouragement = r.interrupted
    ? 'Bài bị gián đoạn (không tính sai câu nghe).'
    : r.score >= 8
      ? 'Làm rất tốt, Chíp ơi!'
      : r.score >= 5
        ? 'Cố gắng thêm một chút nhé!'
        : 'Ôn lại các câu sai rồi thử lại nhé!';

  container.innerHTML = `
    <div class="row between mb-1">
      <a href="#/progress">← Tiến độ &amp; Lịch sử</a>
      <small class="muted">${formatLocalDateTime(r.date)}</small>
    </div>
    <h1>Kết quả bài làm</h1>

    <div class="card mb-2">
      <div class="row between">
        <div>
          <div class="row mb-1">
            <span class="tag">${escapeHtml(r.title)}</span>
            ${r.mode === 'mini_test' || r.isFullExam === false && r.mode === 'exam' ? '<span class="badge amber">Mini test (không phải full 40 câu)</span>' : ''}
            ${r.autoSubmitted ? '<span class="badge red">Tự nộp khi hết giờ</span>' : ''}
            ${r.interrupted ? '<span class="badge amber">Gián đoạn media</span>' : ''}
          </div>
          <div class="result-score">${scoreStr}<small style="font-size:22px;color:var(--muted)"> / 10</small></div>
          <p class="muted mt-1">
            ✓ Đúng: <strong>${r.correct}</strong> ·
            ✗ Sai: <strong>${r.incorrect ?? 0}</strong> ·
            ○ Bỏ trống: <strong>${r.missing ?? 0}</strong> ·
            Thời gian: <strong>${formatDurationVi(r.seconds)}</strong>
            ${r.accuracy !== null && r.accuracy !== undefined ? ` · Độ chính xác (trừ bỏ trống): <strong>${r.accuracy}%</strong>` : ''}
          </p>
        </div>
        <div style="font-weight:800;font-size:18px;color:var(--blue)">${encouragement}</div>
      </div>

      <div class="tabs mt-2" style="margin-bottom:8px">
        <button type="button" class="${breakdownTab === 'skill' ? 'primary' : 'outline'} small-btn" data-bd-tab="skill">Theo kỹ năng</button>
        <button type="button" class="${breakdownTab === 'unit' ? 'primary' : 'outline'} small-btn" data-bd-tab="unit">Theo Unit</button>
        <button type="button" class="${breakdownTab === 'grammar' ? 'primary' : 'outline'} small-btn" data-bd-tab="grammar">Theo ngữ pháp</button>
      </div>
      <div>${breakdownHtml}</div>

      <div class="row mt-2">
        <button type="button" class="primary" id="retry-wrong-result" ${incorrectIds.length ? '' : 'disabled'}>Luyện lại ${incorrectIds.length} câu chưa đúng / bỏ trống</button>
        <a class="btn outline" href="#/home">Về trang chủ</a>
        <a class="btn outline" href="#/exam">Làm đề khác</a>
      </div>
    </div>

    <h2>Chữa bài chi tiết (${visibleRows.length}/${reviewRows.length} câu)</h2>
    <div class="tabs">
      <button type="button" class="${reviewFilter === 'all' ? 'primary' : 'outline'} small-btn" data-rv-filter="all">Tất cả (${reviewRows.length})</button>
      <button type="button" class="${reviewFilter === 'wrong' ? 'primary' : 'outline'} small-btn" data-rv-filter="wrong">Chỉ câu sai</button>
      <button type="button" class="${reviewFilter === 'unanswered' ? 'primary' : 'outline'} small-btn" data-rv-filter="unanswered">Chỉ câu bỏ trống</button>
    </div>

    ${visibleRows.map(({ idx, q, resp, outcome }) => {
      const ctxHtml = bank.resolveContext(q);
      const img = bank.resolveImage(q);
      const audio = bank.resolveAudio(q);
      const transcript = bank.resolveTranscript(q);
      const badge = outcome.status === 'correct'
        ? '<span class="badge green">✓ Đúng</span>'
        : outcome.status === 'unanswered'
          ? '<span class="badge amber">○ Bỏ trống</span>'
          : outcome.status === 'self_assess'
            ? '<span class="badge">Tự đánh giá</span>'
            : '<span class="badge red">✗ Sai</span>';
      const diffHtml = Array.isArray(outcome.diff)
        ? `<div class="diff-line">${outcome.diff.map((d) => `<span class="diff-word ${d.status}">${escapeHtml(d.word)}</span>`).join('')}</div>`
        : '';

      return `
        <details class="review-item" ${outcome.status === 'incorrect' ? 'open' : ''}>
          <summary>
            <span>Câu ${idx + 1} · ${escapeHtml(stripHtml(q.prompt).slice(0, 88))}</span>
            ${badge}
          </summary>
          ${ctxHtml ? `<div class="passage">${sanitizeHtml(ctxHtml)}</div>` : ''}
          ${img ? `<img class="sign-img" src="${escapeHtml(img.path)}" alt="${escapeHtml(img.alt || 'Biển báo')}">` : ''}
          <p><strong>${sanitizeHtml(q.prompt)}</strong></p>
          ${q.kind === 'mcq' || q.kind === 'tf' ? `
            <div class="mb-1">
              ${q.options.map((opt) => {
                const isAcc = q.answerSpec.acceptedOptionIds.includes(opt.id);
                const isPicked = resp === opt.id;
                return `<div class="${isAcc ? 'goodtext' : isPicked ? 'badtext' : ''}">${sanitizeHtml(formatOptionText(q, opt.id))} ${isAcc ? '✓' : isPicked ? '✗' : ''}</div>`;
              }).join('')}
            </div>
          ` : ''}
          <p>
            Em trả lời: <strong>${sanitizeHtml(formatUserResponse(q, resp))}</strong><br>
            Đáp án đúng: <strong>${sanitizeHtml(outcome.expectedSummary)}</strong><br>
            ${sanitizeHtml(outcome.explanationVi || '')}
          </p>
          ${diffHtml}
          ${transcript && audio ? `
            <div class="passage" style="font-size:14px">
              <strong>Transcript:</strong> ${escapeHtml(transcript)}
              <audio controls preload="none" src="${escapeHtml(audio.path)}" style="width:100%;margin-top:8px"></audio>
            </div>
          ` : ''}
        </details>
      `;
    }).join('') || '<div class="card"><p class="muted">Không có câu nào trong nhóm lọc này. Tuyệt vời!</p></div>'}
  `;

  container.querySelectorAll('[data-bd-tab]').forEach((btn) => {
    btn.addEventListener('click', () => { breakdownTab = btn.dataset.bdTab; renderResult(container, ctx); });
  });
  container.querySelectorAll('[data-rv-filter]').forEach((btn) => {
    btn.addEventListener('click', () => { reviewFilter = btn.dataset.rvFilter; renderResult(container, ctx); });
  });
  container.querySelector('#retry-wrong-result')?.addEventListener('click', () => {
    const qs = incorrectIds.map((id) => bank.byId[id]).filter(Boolean);
    if (qs.length) ctx.startSessionFromQuestions('Luyện lại câu chưa đúng', qs, 'practice');
  });
}
