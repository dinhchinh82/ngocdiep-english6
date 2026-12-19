import { escapeHtml, sanitizeHtml } from '../utils/sanitize.js';
import { SKILL_SHORT, SKILL_ICONS } from '../domain/question-bank.js';
import { computeProgressAnalytics, getDueQuestionIds, getDueWordIds } from '../domain/mastery.js';
import { filterQuestions, selectPracticeQuestions } from '../domain/filters.js';
import { buildCustomMiniTest } from '../domain/exam-generator.js';
import { renderAccuracyBadge, renderEmptyState, showToast } from './components.js';
import { navigate } from '../router.js';

export function renderUnitsOverview(container, ctx) {
  const { state, bank, clock } = ctx;
  const analytics = computeProgressAnalytics(state, bank, clock);
  const unitMap = Object.fromEntries(analytics.unitStats.map((u) => [u.unitId, u]));

  container.innerHTML = `
    <h1>Học theo Unit 1–6</h1>
    <p class="muted">Mỗi Unit gom đủ từ vựng, ngữ pháp, phát âm, câu luyện tập theo kỹ năng, ôn lỗi và mini test.</p>

    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">
      ${bank.units.map((u) => {
        const st = unitMap[u.id];
        const pct = st.totalQuestions ? Math.round((st.seen / st.totalQuestions) * 100) : 0;
        return `
          <a class="tile" href="#/unit/${escapeHtml(u.id)}">
            <div class="row between" style="width:100%">
              <span class="tag">UNIT ${u.number}</span>
              ${renderAccuracyBadge(st.accuracy)}
            </div>
            <strong>${escapeHtml(u.title)}</strong>
            <span class="desc">${escapeHtml(u.titleVi)} · Âm: ${escapeHtml(u.soundFocus)}</span>
            <div class="progress" style="width:100%;margin:4px 0"><div style="width:${pct}%"></div></div>
            <div class="row between" style="width:100%;font-size:13px;color:var(--muted)">
              <span>${st.seen}/${st.totalQuestions} câu đã luyện</span>
              <span>${st.masteredWords}/${st.totalWords} từ thuộc</span>
            </div>
          </a>
        `;
      }).join('')}
    </div>

    <h2 class="mt-3">Khám phá theo chủ đề liên kỹ năng</h2>
    <p class="muted">Chọn một chủ đề để lọc nhanh tất cả câu hỏi liên quan ở nhiều kỹ năng khác nhau.</p>
    <div class="chip-list">
      ${bank.topics.themes.map((t) => {
        const cnt = bank.allGraded.filter((q) => (q.topicIds || []).includes(t.id)).length;
        return `<button type="button" class="chip" data-theme="${escapeHtml(t.id)}">${escapeHtml(t.label)} <span class="muted">(${cnt})</span></button>`;
      }).join('')}
    </div>

    <div class="card row between mt-3">
      <div>
        <h3>Sổ tay tra cứu tổng hợp</h3>
        <p class="muted">Lộ trình ôn 5 buổi, từ vựng kèm cụm từ cố định, đồng nghĩa/trái nghĩa, phát âm và bài nói mẫu.</p>
      </div>
      <div class="row">
        <a class="btn outline" href="#/vocab">Từ vựng Flashcard</a>
        <a class="btn outline" href="#/grammar">10 chủ điểm ngữ pháp</a>
        <a class="btn primary" href="#/study">Mở Sổ tay →</a>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const themeId = btn.dataset.theme;
      const theme = bank.themesById[themeId];
      const pool = filterQuestions(bank.allGraded, { topicIds: [themeId] }, state, clock);
      if (!pool.length) {
        showToast('Chưa có câu hỏi cho chủ đề này.');
        return;
      }
      const sel = selectPracticeQuestions(pool, { limit: 20, randomize: true, preserveGroups: true }, bank);
      ctx.startSessionFromQuestions(`Chủ đề: ${theme?.label || themeId}`, sel.questions, 'practice');
    });
  });
}

let activeUnitTab = 'learn';

export function renderUnitDetail(container, ctx, unitId) {
  const { state, bank, clock } = ctx;
  const unit = bank.unitsById[unitId];
  if (!unit) {
    container.innerHTML = renderEmptyState('Không tìm thấy Unit', 'Hãy quay lại danh sách Unit 1–6.', '#/units', 'Danh sách Unit');
    return;
  }

  const unitWords = bank.words.filter((w) => (w.unitIds || []).includes(unit.id));
  const unitQuestions = bank.allGraded.filter((q) => (q.unitIds || []).includes(unit.id));
  const unitGrammar = bank.lessons.grammarLessons.filter((g) => unit.grammarIds.includes(g.id));
  const unitSpeaking = bank.lessons.speakingTopics.filter((s) => unit.speakingIds.includes(s.id));
  const analytics = computeProgressAnalytics(state, bank, clock);
  const st = analytics.unitStats.find((u) => u.unitId === unit.id);

  // Only show skills that actually have questions for this unit
  const skillCounts = ['vocabulary', 'grammar', 'phonetics', 'listening', 'reading', 'writing']
    .map((skill) => ({ skill, count: unitQuestions.filter((q) => q.skill === skill).length }))
    .filter((x) => x.count > 0);

  const dueQIds = getDueQuestionIds(state, bank, clock).filter((id) => (bank.byId[id]?.unitIds || []).includes(unit.id));
  const dueWIds = getDueWordIds(state, bank, clock).filter((id) => (bank.wordsById[id]?.unitIds || []).includes(unit.id));

  const tabs = [
    ['learn', '1. Học kiến thức'],
    ['practice', '2. Luyện kỹ năng'],
    ['review', `3. Ôn lỗi (${dueQIds.length + dueWIds.length})`],
    ['mini', '4. Mini test'],
    ...(unitSpeaking.length ? [['speaking', '5. Luyện nói']] : []),
  ];
  if (!tabs.some(([k]) => k === activeUnitTab)) activeUnitTab = 'learn';

  let bodyHtml = '';
  if (activeUnitTab === 'learn') {
    bodyHtml = `
      <div class="card mb-2">
        <div class="row between">
          <h2>Từ vựng trọng tâm (${unitWords.length} từ)</h2>
          <a class="btn primary small-btn" href="#/vocab?unit=${escapeHtml(unit.id)}">Học Flashcard Unit ${unit.number} →</a>
        </div>
        <div class="wordlist mt-1">
          ${unitWords.map((w) => `
            <div class="wordlist-item">
              <strong>${escapeHtml(w.en)}</strong> ${w.pos ? `<small>(${escapeHtml(w.pos)})</small>` : ''} ${w.ipa ? `<small>${escapeHtml(w.ipa)}</small>` : ''}
              <br><span class="muted">${escapeHtml(w.vi)}</span>
              ${w.exampleEn ? `<br><small><em>${escapeHtml(w.exampleEn)}</em></small>` : ''}
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card mb-2">
        <h2>Ngữ pháp trọng tâm</h2>
        ${unitGrammar.map((g) => `
          <div class="passage">
            <div class="row between">
              <strong>${escapeHtml(g.title)}</strong>
              <a class="btn outline small-btn" href="#/grammar/${escapeHtml(g.id)}">Luyện riêng →</a>
            </div>
            <p class="mt-1"><b>Công thức:</b> ${sanitizeHtml(g.formula)}</p>
            ${g.examples.map((ex) => `<p class="mb-1">• ${escapeHtml(ex.en)} <span class="muted">(${escapeHtml(ex.vi)})</span></p>`).join('')}
          </div>
        `).join('')}
      </div>

      <div class="card">
        <h2>Phát âm trọng tâm: ${escapeHtml(unit.soundFocus)}</h2>
        <p>${escapeHtml(unit.soundExamples)}</p>
      </div>
    `;
  } else if (activeUnitTab === 'practice') {
    bodyHtml = `
      <div class="card">
        <h2>Chọn kỹ năng có học liệu trong Unit ${unit.number}</h2>
        <p class="muted">Chỉ hiển thị kỹ năng đang có câu hỏi hợp lệ trong ngân hàng.</p>
        <div class="grid">
          ${skillCounts.map(({ skill, count }) => `
            <button type="button" class="tile" data-unit-skill="${escapeHtml(skill)}">
              <span class="icon" aria-hidden="true">${SKILL_ICONS[skill]}</span>
              <strong>${escapeHtml(SKILL_SHORT[skill])}</strong>
              <span class="desc">Luyện câu hỏi ${escapeHtml(SKILL_SHORT[skill].toLowerCase())} của Unit ${unit.number}</span>
              <span class="badge">${count} câu</span>
            </button>
          `).join('')}
        </div>
        <button type="button" class="primary" data-unit-all>Luyện tổng hợp Unit ${unit.number} (tối đa 20 câu)</button>
      </div>
    `;
  } else if (activeUnitTab === 'review') {
    bodyHtml = `
      <div class="card">
        <h2>Ôn lỗi &amp; mục đến hạn của Unit ${unit.number}</h2>
        <div class="two mt-2">
          <div class="passage">
            <h3>Câu hỏi cần ôn: ${dueQIds.length}</h3>
            <p class="muted">Các câu sai hoặc đến hạn ôn thuộc Unit ${unit.number}.</p>
            <button type="button" class="primary" data-unit-review-q ${dueQIds.length ? '' : 'disabled'}>Ôn ${dueQIds.length} câu hỏi</button>
          </div>
          <div class="passage">
            <h3>Từ vựng đến hạn: ${dueWIds.length}</h3>
            <p class="muted">Ôn bằng flashcard spaced repetition.</p>
            <a class="btn ${dueWIds.length ? 'primary' : 'outline'}" href="#/vocab?unit=${escapeHtml(unit.id)}&due=1">Mở Flashcard (${dueWIds.length} từ)</a>
          </div>
        </div>
      </div>
    `;
  } else if (activeUnitTab === 'mini') {
    const gradable = unitQuestions.filter((q) => q.kind !== 'self_assess');
    const c10 = Math.min(10, gradable.length);
    const c20 = Math.min(20, gradable.length);
    bodyHtml = `
      <div class="card">
        <h2>Mini test Unit ${unit.number}</h2>
        <p class="muted">Không hiện đáp án cho tới khi nộp bài. Điểm quy đổi /10 theo số câu mini test (không phải đề thi chuẩn 40 câu). Hiện có <b>${gradable.length}</b> câu chấm tự động.</p>
        <div class="row mt-2">
          <button type="button" class="primary" data-unit-mini="${c10}" ${c10 ? '' : 'disabled'}>Bắt đầu Mini test (${c10} câu · 10 phút)</button>
          ${gradable.length > 10 ? `<button type="button" class="outline" data-unit-mini="${c20}">Mini test dài (${c20} câu · 20 phút)</button>` : ''}
        </div>
      </div>
    `;
  } else if (activeUnitTab === 'speaking') {
    bodyHtml = unitSpeaking.map((sp) => `
      <div class="card mb-2">
        <h2>🗣️ ${escapeHtml(sp.title)} — ${escapeHtml(sp.titleVi)}</h2>
        <p><b>Dàn ý:</b> ${escapeHtml(sp.outline)}</p>
        <div class="passage">${escapeHtml(sp.sampleEn)}</div>
        <p><b>Câu hỏi phụ:</b> ${sp.guidingQuestions.map(escapeHtml).join(' · ')}</p>
        <a class="btn primary mt-1" href="#/study?tab=speaking">Mở đồng hồ luyện nói &amp; checklist →</a>
      </div>
    `).join('');
  }

  container.innerHTML = `
    <div class="row between mb-1">
      <a href="#/units">← Tất cả Unit</a>
      ${renderAccuracyBadge(st?.accuracy)}
    </div>
    <h1>Unit ${unit.number}: ${escapeHtml(unit.title)}</h1>
    <p class="muted">${escapeHtml(unit.titleVi)} · ${st?.seen || 0}/${st?.totalQuestions || 0} câu đã làm · ${st?.masteredWords || 0}/${st?.totalWords || 0} từ đã thuộc</p>

    <div class="tabs" role="tablist">
      ${tabs.map(([key, label]) => `
        <button type="button" role="tab" aria-selected="${activeUnitTab === key}" class="${activeUnitTab === key ? 'primary' : 'outline'}" data-unit-tab="${key}">${escapeHtml(label)}</button>
      `).join('')}
    </div>

    ${bodyHtml}
  `;

  container.querySelectorAll('[data-unit-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeUnitTab = btn.dataset.unitTab;
      renderUnitDetail(container, ctx, unitId);
    });
  });

  container.querySelectorAll('[data-unit-skill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const skill = btn.dataset.unitSkill;
      const pool = filterQuestions(bank.allGraded, { unitIds: [unit.id], skills: [skill] }, state, clock);
      const sel = selectPracticeQuestions(pool, { limit: 20, randomize: true, preserveGroups: true }, bank);
      ctx.startSessionFromQuestions(`Unit ${unit.number} · ${SKILL_SHORT[skill]}`, sel.questions, 'practice');
    });
  });

  container.querySelector('[data-unit-all]')?.addEventListener('click', () => {
    const sel = selectPracticeQuestions(unitQuestions, { limit: 20, randomize: true, preserveGroups: true }, bank);
    ctx.startSessionFromQuestions(`Unit ${unit.number} · Tổng hợp`, sel.questions, 'practice');
  });

  container.querySelector('[data-unit-review-q]')?.addEventListener('click', () => {
    const qs = dueQIds.map((id) => bank.byId[id]).filter(Boolean);
    ctx.startSessionFromQuestions(`Ôn lỗi Unit ${unit.number}`, qs, 'practice');
  });

  container.querySelectorAll('[data-unit-mini]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const limit = Number(btn.dataset.unitMini);
      const gradable = unitQuestions.filter((q) => q.kind !== 'self_assess');
      const sel = selectPracticeQuestions(gradable, { limit, randomize: true, preserveGroups: true }, bank);
      const built = buildCustomMiniTest({
        title: `Mini test Unit ${unit.number} (${sel.questions.length} câu)`,
        questions: sel.questions,
        durationMinutes: limit >= 20 ? 20 : 10,
        shuffleOptions: true,
      }, bank);
      if (built.ok) ctx.startBuiltSession(built);
    });
  });

  // Ensure clicking direct route reset
  if (ctx.query?.tab && tabs.some(([k]) => k === ctx.query.tab) && activeUnitTab !== ctx.query.tab) {
    activeUnitTab = ctx.query.tab;
    renderUnitDetail(container, ctx, unitId);
  }
}
