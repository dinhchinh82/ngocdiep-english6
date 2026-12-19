import { escapeHtml, sanitizeHtml } from '../utils/sanitize.js';
import { computeProgressAnalytics } from '../domain/mastery.js';
import { filterQuestions, selectPracticeQuestions } from '../domain/filters.js';
import { buildCustomMiniTest } from '../domain/exam-generator.js';
import { renderAccuracyBadge, renderEmptyState, showToast } from './components.js';

export function renderGrammar(container, ctx, grammarId = null) {
  if (grammarId) {
    renderGrammarDetail(container, ctx, grammarId);
    return;
  }

  const { bank, state, clock } = ctx;
  const analytics = computeProgressAnalytics(state, bank, clock);
  const statById = Object.fromEntries(analytics.grammarStats.map((g) => [g.grammarId, g]));

  container.innerHTML = `
    <h1>10 chủ điểm ngữ pháp trọng tâm</h1>
    <p class="muted">Mỗi chủ điểm gồm công thức, ví dụ Anh–Việt, lỗi hay gặp, bài tập trắc nghiệm + điền từ và mini test riêng. Chủ điểm dưới 70% (≥ 5 lượt trả lời) sẽ được gắn nhãn ưu tiên.</p>

    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(275px,1fr))">
      ${bank.lessons.grammarLessons.map((g) => {
        const st = statById[g.id];
        return `
          <a class="tile" href="#/grammar/${escapeHtml(g.id)}">
            <div class="row between" style="width:100%">
              <span class="tag">#${g.number}</span>
              <div class="row">
                ${st?.isWeak ? '<span class="badge red">Cần ưu tiên</span>' : ''}
                ${renderAccuracyBadge(st?.accuracy)}
              </div>
            </div>
            <strong>${escapeHtml(g.title)}</strong>
            <span class="desc">${escapeHtml(g.formula.slice(0, 88))}${g.formula.length > 88 ? '…' : ''}</span>
            <small class="muted">${st?.questionCount || 0} câu · ${st?.attempts || 0} lượt trả lời</small>
          </a>
        `;
      }).join('')}
    </div>

    ${(() => {
      const vd = statById['vocab-dialogue'];
      if (!vd) return '';
      return `
        <div class="card row between mt-2">
          <div>
            <h3>Từ vựng &amp; giao tiếp (tag V1 #11)</h3>
            <p class="muted">${vd.questionCount} câu · ${vd.attempts} lượt trả lời ${vd.accuracy !== null ? `· ${vd.accuracy}% đúng` : ''}</p>
          </div>
          <button type="button" class="outline" id="drill-vocab-dialogue">Luyện nhóm này →</button>
        </div>
      `;
    })()}
  `;

  container.querySelector('#drill-vocab-dialogue')?.addEventListener('click', () => {
    const pool = filterQuestions(bank.allGraded, { grammarIds: ['vocab-dialogue'] }, state, clock);
    const sel = selectPracticeQuestions(pool, { limit: 20, randomize: true, preserveGroups: false }, bank);
    ctx.startSessionFromQuestions('Từ vựng & giao tiếp', sel.questions, 'practice');
  });
}

function renderGrammarDetail(container, ctx, grammarId) {
  const { bank, state, clock } = ctx;
  const lesson = bank.lessons.grammarLessons.find((g) => g.id === grammarId);
  if (!lesson) {
    container.innerHTML = renderEmptyState('Không tìm thấy chủ điểm', 'Vui lòng chọn một trong 10 chủ điểm ngữ pháp.', '#/grammar', 'Quay lại danh sách');
    return;
  }

  const pool = filterQuestions(bank.allGraded, { grammarIds: [grammarId] }, state, clock);
  const gradable = pool.filter((q) => q.kind !== 'self_assess');
  const fillCount = pool.filter((q) => q.kind === 'fill').length;
  const mcqCount = pool.filter((q) => q.kind === 'mcq' || q.kind === 'tf').length;
  const analytics = computeProgressAnalytics(state, bank, clock);
  const st = analytics.grammarStats.find((g) => g.grammarId === grammarId);

  container.innerHTML = `
    <div class="row between mb-1">
      <a href="#/grammar">← 10 chủ điểm ngữ pháp</a>
      ${renderAccuracyBadge(st?.accuracy)}
    </div>
    <h1>${escapeHtml(lesson.title)}</h1>
    ${st?.isWeak ? '<div class="banner red"><strong>Chủ điểm cần ưu tiên:</strong> Tỷ lệ đúng hiện dưới 70% (sau ít nhất 5 lượt trả lời). Hãy xem lại bẫy thường gặp rồi luyện lại nhé.</div>' : ''}

    <div class="card mb-2">
      <h2>Công thức &amp; cách dùng</h2>
      <div class="passage"><strong>${sanitizeHtml(lesson.formula)}</strong></div>
      <p>${sanitizeHtml(lesson.bodyHtml)}</p>
    </div>

    <div class="two mb-2">
      <div class="card">
        <h2>Ví dụ Anh – Việt</h2>
        ${lesson.examples.map((ex) => `
          <div class="passage">
            <strong>${escapeHtml(ex.en)}</strong><br>
            <span class="muted">${escapeHtml(ex.vi)}</span>
          </div>
        `).join('')}
      </div>
      <div class="card">
        <h2>Lỗi &amp; bẫy thường gặp</h2>
        <ul>
          ${lesson.commonTraps.map((t) => `<li style="margin-bottom:8px">${escapeHtml(t)}</li>`).join('')}
        </ul>
      </div>
    </div>

    <div class="card">
      <h2>Luyện tập chuyên sâu (${pool.length} câu: ${mcqCount} trắc nghiệm · ${fillCount} điền từ)</h2>
      <p class="muted">Đã trả lời: <b>${st?.attempts || 0}</b> lượt · Đúng: <b>${st?.correct || 0}</b> · Sai: <b>${st?.incorrect || 0}</b></p>
      <div class="row mt-2">
        <button type="button" class="primary" data-g-practice="all">Luyện tất cả (${pool.length} câu)</button>
        ${[5, 10, 20].map((n) => `
          <button type="button" class="outline" data-g-mini="${n}">Mini test (${Math.min(n, gradable.length)} câu)</button>
        `).join('')}
      </div>
    </div>
  `;

  container.querySelector('[data-g-practice]')?.addEventListener('click', () => {
    if (!pool.length) { showToast('Chưa có câu hỏi.'); return; }
    const sel = selectPracticeQuestions(pool, { limit: 'all', randomize: true, preserveGroups: false }, bank);
    ctx.startSessionFromQuestions(lesson.title, sel.questions, 'practice');
  });

  container.querySelectorAll('[data-g-mini]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const req = Number(btn.dataset.gMini);
      const sel = selectPracticeQuestions(gradable, { limit: req, randomize: true, preserveGroups: false }, bank);
      const built = buildCustomMiniTest({
        title: `Mini test · ${lesson.title} (${sel.questions.length} câu)`,
        questions: sel.questions,
        durationMinutes: Math.max(5, Math.ceil(sel.questions.length * 1.2)),
        shuffleOptions: true,
      }, bank);
      if (built.ok) ctx.startBuiltSession(built);
    });
  });
}
