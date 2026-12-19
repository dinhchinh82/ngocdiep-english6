import { escapeHtml } from '../utils/sanitize.js';
import { formatLocalDate } from '../utils/time.js';
import { SKILL_SHORT } from '../domain/question-bank.js';
import { computeProgressAnalytics } from '../domain/mastery.js';
import { exportBackupJson, exportParentCsv } from '../storage/backup.js';
import { renderAccuracyBadge, triggerDownload, showToast } from './components.js';
import { navigate } from '../router.js';

export function renderProgress(container, ctx) {
  const { bank, state, clock } = ctx;
  const stats = computeProgressAnalytics(state, bank, clock);

  container.innerHTML = `
    <h1>Tiến độ học tập &amp; Báo cáo phụ huynh</h1>
    <p class="muted">Dữ liệu chỉ lưu cục bộ trên thiết bị và trình duyệt này. Xem lại lịch sử không làm tăng số lượt làm.</p>

    <div class="stats-grid">
      <div class="card stat-card"><strong>${stats.uniqueSeen}/${stats.totalGraded}</strong><small>Câu duy nhất đã làm</small></div>
      <div class="card stat-card"><strong>${stats.totalAttempts}</strong><small>Tổng lượt trả lời</small></div>
      <div class="card stat-card"><strong>${stats.overallAccuracy !== null ? stats.overallAccuracy + '%' : '—'}</strong><small>Độ chính xác chung</small></div>
      <div class="card stat-card"><strong>${stats.bestExamScore !== null ? stats.bestExamScore.toFixed(2).replace(/\.00$/, '') : '—'}</strong><small>Điểm thi cao nhất /10</small></div>
    </div>

    ${stats.weakGrammar.length ? `
      <div class="banner red">
        <strong>Chủ điểm ngữ pháp nên ưu tiên ôn lại (dưới 70%, ≥ 5 lượt):</strong>
        <div class="row mt-1">
          ${stats.weakGrammar.map((g) => `<a class="btn outline small-btn" href="#/grammar/${escapeHtml(g.grammarId)}">${escapeHtml(g.titleVi)} (${g.accuracy}%)</a>`).join('')}
        </div>
      </div>
    ` : ''}

    <div class="card mb-2">
      <div class="row between">
        <h2>Xu hướng điểm thi thử (${stats.examCount} bài)</h2>
        <div class="row">
          <button type="button" class="outline small-btn" id="export-csv-btn">Xuất CSV phụ huynh</button>
          <button type="button" class="outline small-btn" id="export-json-btn">Sao lưu JSON</button>
        </div>
      </div>
      ${stats.scoreTrend.length ? `
        <div class="trend-chart" role="img" aria-label="Biểu đồ điểm thi thử gần đây">
          ${stats.scoreTrend.map((t) => {
            const h = Math.max(6, Math.round((t.score / 10) * 100));
            const cls = t.score >= 8 ? 'high' : t.score < 5 ? 'low' : '';
            return `
              <div class="trend-bar-col" title="${escapeHtml(t.title)}: ${t.score.toFixed(2)}/10">
                <small><strong>${t.score.toFixed(1)}</strong></small>
                <div class="trend-bar ${cls}" style="height:${h}%"></div>
                <small class="muted">${formatLocalDate(t.date).slice(0, 5)}</small>
              </div>
            `;
          }).join('')}
        </div>
      ` : '<p class="muted">Chưa có bài thi thử 40 câu nào được nộp.</p>'}
    </div>

    <div class="two mb-2">
      <div class="card">
        <h2>Theo Unit 1–6</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Unit</th><th>Đã làm</th><th>Từ thuộc</th><th>Chính xác</th></tr></thead>
            <tbody>
              ${stats.unitStats.map((u) => `
                <tr>
                  <td><a href="#/unit/${escapeHtml(u.unitId)}"><strong>U${u.unitId.slice(1)}</strong> · ${escapeHtml(u.title)}</a></td>
                  <td>${u.seen}/${u.totalQuestions}</td>
                  <td>${u.masteredWords}/${u.totalWords}</td>
                  <td>${renderAccuracyBadge(u.accuracy)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2>Theo kỹ năng</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Kỹ năng</th><th>Đã làm</th><th>Lượt</th><th>Chính xác</th></tr></thead>
            <tbody>
              ${stats.skillStats.map((s) => `
                <tr>
                  <td><strong>${escapeHtml(SKILL_SHORT[s.skill] || s.skill)}</strong></td>
                  <td>${s.seen}/${s.total}</td>
                  <td>${s.attempts}</td>
                  <td>${renderAccuracyBadge(s.accuracy)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="row between mb-1">
        <h2>Lịch sử nộp bài (${state.history.length})</h2>
        <a class="btn outline small-btn" href="#/review">Ôn câu sai →</a>
      </div>
      ${state.history.length ? `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Ngày</th><th>Bài làm</th><th>Đúng</th><th>Điểm</th><th></th></tr></thead>
            <tbody>
              ${state.history.map((r, i) => `
                <tr>
                  <td>${formatLocalDate(r.date)}</td>
                  <td>${escapeHtml(r.title)} ${r.partialLegacyStats ? '<small class="muted">(V1)</small>' : ''}</td>
                  <td>${r.correct}/${r.gradedTotal ?? r.items?.length ?? 0}</td>
                  <td><strong>${Number(r.score || 0).toFixed(2)}</strong></td>
                  <td><button type="button" class="outline small-btn" data-open-hist="${i}">Chi tiết</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : '<p class="muted">Chưa có bài nào được nộp.</p>'}
    </div>
  `;

  container.querySelectorAll('[data-open-hist]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.openHist);
      ctx.lastResult = state.history[idx] || null;
      navigate('#/result');
    });
  });

  container.querySelector('#export-json-btn')?.addEventListener('click', () => {
    const json = exportBackupJson(state, bank, clock);
    triggerDownload(json, `chip-english-progress-v2-${new Date().toISOString().slice(0, 10)}.json`);
    showToast('Đã tải xuống file sao lưu JSON V2.');
  });

  container.querySelector('#export-csv-btn')?.addEventListener('click', () => {
    const csv = exportParentCsv(state);
    triggerDownload(csv, `chip-english-bao-cao-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8');
    showToast('Đã tải xuống báo cáo CSV.');
  });
}
