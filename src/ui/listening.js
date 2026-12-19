import { escapeHtml } from '../utils/sanitize.js';

export function renderListening(container, ctx) {
  const { bank } = ctx;
  const listeningGroups = bank.groups.filter((g) => g.kind === 'listening');
  const dictations = bank.allGraded.filter((q) => q.kind === 'dictation');

  container.innerHTML = `
    <h1>Luyện nghe &amp; Chép chính tả</h1>
    <p class="muted">${listeningGroups.length} bài nghe theo đoạn được tạo bằng <strong>giọng đọc tổng hợp tiếng Anh</strong> dựa trên transcript của bộ ${bank.exams.length} đề thi thử (không phải audio gốc của trường).</p>

    <div class="banner amber">
      <strong>Lưu ý minh bạch học liệu:</strong> Ex.17 và Ex.18 trong đề cương gốc không kèm file âm thanh hay transcript chính thức nên được giữ ở danh sách chờ (<code>pending.json</code>) và không đưa vào chấm điểm.
    </div>

    <h2>Luyện nghe theo đoạn (Practice mode · tốc độ 0.75x / 1x / 1.25x)</h2>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(265px,1fr))">
      ${listeningGroups.map((g) => {
        const asset = bank.assetsById[g.audioRef];
        return `
          <div class="card">
            <div class="row between"><span class="tag">🎧 ${g.questionIds.length} câu</span><span class="badge amber">Giọng tổng hợp</span></div>
            <h3 class="mt-2">${escapeHtml(g.title)}</h3>
            <p class="muted">${(g.unitIds || []).map((u) => `Unit ${u.slice(1)}`).join(', ')} · Chuyển câu không làm reset audio.</p>
            <audio controls preload="none" src="${escapeHtml(asset?.path || '')}" style="width:100%;margin:8px 0"></audio>
            <div class="row">
              <button type="button" class="primary small-btn" data-listen-group="${escapeHtml(g.id)}">Làm bài nghe →</button>
              <button type="button" class="outline small-btn" data-listen-dict="${escapeHtml(g.audioRef)}">Chép chính tả</button>
            </div>
            <details class="mt-1">
              <summary style="min-height:36px;font-size:14px">Xem transcript để tự học</summary>
              <div class="passage" style="font-size:14px">${escapeHtml(g.transcript || '')}</div>
            </details>
          </div>
        `;
      }).join('')}
    </div>

    <div class="card row between mt-2">
      <div>
        <h3>Luyện trọn bộ Chép chính tả (Dictation · ${dictations.length} bài)</h3>
        <p class="muted">Nghe rồi gõ lại câu hoàn chỉnh, hệ thống đối chiếu từng từ (đúng / thiếu / thừa) và hiện transcript sau khi nộp.</p>
      </div>
      <button type="button" class="primary" id="start-all-dictation">Bắt đầu Dictation →</button>
    </div>
  `;

  container.querySelectorAll('[data-listen-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const grp = bank.groupsById[btn.dataset.listenGroup];
      if (!grp) return;
      const qs = grp.questionIds.map((id) => bank.byId[id]).filter(Boolean);
      ctx.startSessionFromQuestions(grp.title, qs, 'practice');
    });
  });

  container.querySelectorAll('[data-listen-dict]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const audioRef = btn.dataset.listenDict;
      const qs = dictations.filter((q) => q.audioRef === audioRef);
      if (qs.length) ctx.startSessionFromQuestions('Dictation · Chép chính tả', qs, 'practice');
    });
  });

  container.querySelector('#start-all-dictation')?.addEventListener('click', () => {
    ctx.startSessionFromQuestions(`Luyện chép chính tả (${dictations.length} bài)`, dictations, 'practice');
  });
}
