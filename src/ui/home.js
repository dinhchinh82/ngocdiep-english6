import { escapeHtml } from '../utils/sanitize.js';
import { computeProgressAnalytics } from '../domain/mastery.js';

export function renderHome(container, ctx) {
  const { state, bank, clock } = ctx;
  const stats = computeProgressAnalytics(state, bank, clock);
  const name = state.settings?.displayName || 'Chíp';
  const bestLabel = stats.bestExamScore !== null ? stats.bestExamScore.toFixed(2).replace(/\.00$/, '') : '—';
  const active = state.activeSession;
  const answeredCount = active ? Object.keys(active.responses || {}).length : 0;

  container.innerHTML = `
    <section class="hero">
      <div class="eyebrow">English Revision Lab · V2</div>
      <h1>Chào ${escapeHtml(name)}! Hôm nay ôn gì?</h1>
      <p>Học theo từng Unit, luyện từ vựng bằng flashcard, nghe – đọc – viết đúng ngữ cảnh và thử sức với đề chuẩn 60 phút. Mỗi lần luyện tập là một bước tiến.</p>
    </section>

    ${ctx.migrationNotice ? `<div class="banner green" role="status"><strong>Đã nâng cấp dữ liệu từ V1 sang V2</strong><br>${escapeHtml(ctx.migrationNotice)}</div>` : ''}

    <div class="stats-grid">
      <div class="card stat-card">
        <strong>${stats.v1SeenCount}/${stats.v1Total}</strong>
        <small>Câu gốc đã luyện</small>
      </div>
      <div class="card stat-card">
        <strong>${stats.dueQuestions + stats.dueWords}</strong>
        <small>Mục đến hạn ôn (${stats.dueQuestions} câu · ${stats.dueWords} từ)</small>
      </div>
      <div class="card stat-card">
        <strong>${stats.learnedWords}/${stats.totalWords}</strong>
        <small>Từ vựng đã học (${stats.masteredWords} thuộc)</small>
      </div>
      <div class="card stat-card">
        <strong>${bestLabel}</strong>
        <small>Điểm thi cao nhất /10</small>
      </div>
    </div>

    ${active ? `
      <div class="banner row between">
        <div>
          <strong>Đang có bài chưa hoàn thành</strong><br>
          ${escapeHtml(active.title)} · ${answeredCount}/${active.items.length} câu
          ${active.mode === 'exam' ? ' · <em>Đồng hồ vẫn đang chạy</em>' : ''}
        </div>
        <button type="button" class="primary" data-resume-session>Tiếp tục →</button>
      </div>
    ` : ''}

    <h2>Chọn cách học &amp; luyện tập</h2>
    <div class="grid">
      <a class="tile" href="#/units">
        <span class="icon" aria-hidden="true">📘</span>
        <strong>Học theo Unit 1–6</strong>
        <span class="desc">Lộ trình theo bài: Học · Luyện · Ôn lỗi · Mini test · Nói</span>
        <span class="badge">6 Unit</span>
      </a>
      <a class="tile" href="#/vocab">
        <span class="icon" aria-hidden="true">🗂️</span>
        <strong>Từ vựng &amp; Flashcard</strong>
        <span class="desc">Lật thẻ EN↔VI, nghe phát âm, gõ chính tả, ghép cặp, lặp lại ngắt quãng</span>
        <span class="badge">${stats.totalWords} từ</span>
      </a>
      <a class="tile" href="#/grammar">
        <span class="icon" aria-hidden="true">🧩</span>
        <strong>10 chủ điểm ngữ pháp</strong>
        <span class="desc">Công thức, ví dụ song ngữ, bẫy thường gặp và luyện chuyên sâu</span>
        <span class="badge">10 chủ điểm</span>
      </a>
      <a class="tile" href="#/listening">
        <span class="icon" aria-hidden="true">🎧</span>
        <strong>Luyện nghe &amp; Chép chính tả</strong>
        <span class="desc">4 bài nghe theo đoạn (tốc độ 0.75x–1.25x) và bài dictation kiểm đáp án</span>
        <span class="badge">4 đoạn nghe</span>
      </a>
      <a class="tile" href="#/practice">
        <span class="icon" aria-hidden="true">✏️</span>
        <strong>Luyện theo bộ lọc</strong>
        <span class="desc">Lọc đa chiều: kỹ năng, Unit, chủ đề, Exercise, trạng thái chưa làm / sai</span>
        <span class="badge">${stats.totalGraded} câu</span>
      </a>
      <a class="tile" href="#/review">
        <span class="icon" aria-hidden="true">🔁</span>
        <strong>Ôn lỗi &amp; đến hạn</strong>
        <span class="desc">Ưu tiên câu sai và mục quá hạn theo lịch ôn thông minh</span>
        <span class="badge ${stats.wrongQuestions ? 'amber' : 'green'}">${stats.wrongQuestions} câu cần ôn</span>
      </a>
      <a class="tile" href="#/study">
        <span class="icon" aria-hidden="true">📖</span>
        <strong>Sổ tay kiến thức</strong>
        <span class="desc">Lộ trình 5 buổi, phát âm/IPA, trọng âm, 3 bài nói mẫu có bấm giờ</span>
        <span class="badge">Tra cứu nhanh</span>
      </a>
      <a class="tile" href="#/progress">
        <span class="icon" aria-hidden="true">📊</span>
        <strong>Báo cáo &amp; Tiến độ</strong>
        <span class="desc">Biểu đồ điểm, kỹ năng yếu, lịch sử bài làm và xuất báo cáo CSV/JSON</span>
        <span class="badge">${stats.totalSubmissions} lượt nộp</span>
      </a>
    </div>

    <h2>Thi thử cuối kỳ (40 câu · 60 phút · thang 10)</h2>
    <div class="two">
      <div class="card">
        <div class="row between"><span class="tag">ĐỀ 01</span><span class="muted">60 phút · 40 câu</span></div>
        <h3 class="mt-2" style="font-size:20px">Practice Test 1</h3>
        <p class="muted">Đề cố định V1: 8 nghe · 6 phát âm · 12 ngữ pháp · 8 đọc · 6 viết.</p>
        <button type="button" class="primary mt-1" data-quick-exam="fixed-test-1">Bắt đầu thi →</button>
      </div>
      <div class="card">
        <div class="row between"><span class="tag">ĐỀ 02</span><span class="muted">60 phút · 40 câu</span></div>
        <h3 class="mt-2" style="font-size:20px">Practice Test 2</h3>
        <p class="muted">Đề cố định V1: 8 nghe · 6 phát âm · 12 ngữ pháp · 8 đọc · 6 viết.</p>
        <button type="button" class="primary mt-1" data-quick-exam="fixed-test-2">Bắt đầu thi →</button>
      </div>
    </div>
    <div class="card row between mt-2">
      <div>
        <h3>Trung tâm thi thử &amp; Sinh đề tự động V2</h3>
        <p class="muted">Tạo đề trộn phần V1, sinh đề theo blueprint với mã seed, giới hạn 2 lượt nghe, hoặc tạo mini test tùy chỉnh.</p>
      </div>
      <a class="btn primary" href="#/exam">Mở Trung tâm thi →</a>
    </div>
  `;

  container.querySelector('[data-resume-session]')?.addEventListener('click', () => ctx.resumeSession());
  container.querySelectorAll('[data-quick-exam]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.startFixedExam(btn.dataset.quickExam));
  });
}
