import { escapeHtml, sanitizeHtml, highlightReadingKeywords } from '../utils/sanitize.js';
import { formatClock } from '../utils/time.js';
import { SKILL_LABELS, SOURCE_LABELS } from '../domain/question-bank.js';
import { gradeQuestion, formatOptionText } from '../domain/grading.js';
import { isItemAnswered, isPracticeQuestionLocked, getRemainingSeconds, toggleMark, setCursor, isSessionExpired } from '../domain/session.js';
import { openConfirmModal, showToast, renderEmptyState } from './components.js';
import { navigate } from '../router.js';

let mobilePassageOpen = true;
let mobilePaletteOpen = false;
let audioErrorText = null;
let lastRenderedSessionId = null;
let lastRenderedCursor = -1;
let lastFiveMinWarned = null;
let lastOneMinWarned = null;
let submittingLock = false;

export function updateSessionTimerDisplay(ctx) {
  const s = ctx.state.activeSession;
  if (!s || !s.deadlineAt) return;
  const el = document.getElementById('session-timer');
  const rem = getRemainingSeconds(s, ctx.clock);
  if (el) {
    el.textContent = formatClock(rem);
    el.classList.toggle('urgent', rem <= 300);
  }
  if (rem <= 300 && rem > 60 && lastFiveMinWarned !== s.sessionId) {
    lastFiveMinWarned = s.sessionId;
    showToast('Còn 5 phút! Hãy kiểm tra lại các câu đánh dấu xem lại.', 4000);
  }
  if (rem <= 60 && rem > 0 && lastOneMinWarned !== s.sessionId) {
    lastOneMinWarned = s.sessionId;
    showToast('Chỉ còn 1 phút! Hệ thống sẽ tự nộp khi hết giờ.', 4000);
  }
}

export function renderSession(container, ctx) {
  const { bank, state, clock, audioController } = ctx;
  const session = state.activeSession;

  if (!session) {
    audioController.resetGroup();
    container.innerHTML = renderEmptyState(
      'Chưa có bài đang làm',
      'Hãy chọn một bài luyện tập hoặc đề thi thử để bắt đầu.',
      '#/practice',
      'Mở trang Luyện tập'
    );
    return;
  }

  if (isSessionExpired(session, clock)) {
    ctx.performSubmit({ auto: true });
    return;
  }

  const items = session.items;
  const cursor = Math.max(0, Math.min(items.length - 1, session.cursor || 0));
  const item = items[cursor];
  const q = bank.byId[item.questionId];
  if (!q) {
    container.innerHTML = renderEmptyState('Lỗi dữ liệu câu hỏi', 'Không tìm thấy câu hỏi trong ngân hàng.', '#/home');
    return;
  }

  const isExamLike = session.mode === 'exam' || session.mode === 'mini_test';
  const isPractice = session.mode === 'practice';
  const userResp = session.responses?.[q.id];
  const answered = isItemAnswered(session, q);
  const doneCount = items.filter((it) => isItemAnswered(session, bank.byId[it.questionId])).length;
  const pct = Math.round((doneCount / items.length) * 100);
  const isMarked = (session.marks || []).includes(q.id);
  const audioAsset = bank.resolveAudio(q);
  const imageAsset = bank.resolveImage(q);
  const contextHtml = bank.resolveContext(q);
  const transcriptText = bank.resolveTranscript(q);
  const audioPolicy = session.config?.audioPolicy || 'unlimited';
  const audioRef = audioAsset?.id || null;
  const mediaState = audioRef ? (session.mediaState?.[audioRef] || { positionSeconds: 0, starts: 0 }) : null;
  const label = q.exercise
    ? `Ex.${q.exercise} · Câu ${q.sourceNumber}`
    : (q.unitIds?.length ? `Unit ${q.unitIds.map((u) => u.slice(1)).join(', ')}` : (SOURCE_LABELS[q.sourceId] || q.sourceId));

  const showFeedback = isPractice && q.kind !== 'self_assess' && isPracticeQuestionLocked(session, q);
  const outcome = showFeedback ? gradeQuestion(q, userResp) : null;
  const hasSplitPassage = Boolean(contextHtml || imageAsset);

  // Build answer input area by question kind
  let interactionHtml = '';
  if (q.kind === 'mcq' || q.kind === 'tf') {
    const displayOpts = bank.getDisplayOptions(q, item.optionOrder);
    interactionHtml = `
      <div class="options" role="group" aria-label="Các lựa chọn trả lời">
        ${displayOpts.map((opt, idx) => {
          const isSelected = userResp === opt.id;
          const isAccepted = q.answerSpec.acceptedOptionIds.includes(opt.id);
          let cls = isSelected ? 'selected' : '';
          let statusTxt = '';
          if (showFeedback) {
            if (isAccepted) { cls += ' correct'; statusTxt = ' ✓'; }
            else if (isSelected) { cls += ' incorrect'; statusTxt = ' ✗'; }
          }
          const letter = displayOpts.length === 2 ? (idx === 0 ? 'T' : 'F') : String.fromCharCode(65 + idx);
          return `
            <button type="button" class="option ${cls}" data-opt-id="${escapeHtml(opt.id)}" aria-pressed="${isSelected}" ${showFeedback ? 'disabled' : ''}>
              <span class="letter">${letter}</span>
              <span>${sanitizeHtml(opt.text)}${statusTxt}</span>
            </button>
          `;
        }).join('')}
      </div>
    `;
  } else if (q.kind === 'fill' || q.kind === 'dictation') {
    const val = typeof userResp === 'string' ? userResp : '';
    interactionHtml = `
      <form id="text-answer-form" class="mt-1">
        <label class="field">
          <span>${q.kind === 'dictation' ? 'Gõ lại câu em nghe được:' : 'Nhập đáp án của em:'}</span>
          <input type="text" id="text-answer-input" value="${escapeHtml(val)}" placeholder="Nhập câu trả lời…" autocomplete="off" ${showFeedback ? 'disabled' : ''}>
        </label>
        <div class="row mt-1">
          <button type="submit" class="primary" ${showFeedback ? 'disabled' : ''}>${isPractice ? 'Kiểm tra đáp án' : 'Lưu câu trả lời'}</button>
        </div>
      </form>
    `;
  } else if (q.kind === 'reorder') {
    const chosenIds = Array.isArray(userResp) ? userResp : [];
    const tokMap = new Map((q.tokens || []).map((t) => [t.id, t.text]));
    const remainingTokens = (q.tokens || []).filter((t) => !chosenIds.includes(t.id));
    interactionHtml = `
      <div class="mt-1">
        <small class="muted"><strong>Câu em đang ghép</strong> (dùng nút ← → hoặc bấm để đổi chỗ):</small>
        <div class="reorder-answer" id="reorder-answer">
          ${chosenIds.length ? chosenIds.map((tid, idx) => `
            <span class="word-token">
              <span>${escapeHtml(tokMap.get(tid) || tid)}</span>
              ${!showFeedback ? `
                <span class="word-token-actions">
                  <button type="button" data-reorder-left="${idx}" ${idx === 0 ? 'disabled' : ''} aria-label="Chuyển trái">←</button>
                  <button type="button" data-reorder-right="${idx}" ${idx === chosenIds.length - 1 ? 'disabled' : ''} aria-label="Chuyển phải">→</button>
                  <button type="button" data-reorder-remove="${escapeHtml(tid)}" aria-label="Bỏ từ">×</button>
                </span>
              ` : ''}
            </span>
          `).join('') : '<span class="muted">Bấm vào các từ bên dưới theo đúng thứ tự…</span>'}
        </div>

        <small class="muted"><strong>Kho từ:</strong></small>
        <div class="reorder-bank">
          ${remainingTokens.map((t) => `
            <button type="button" class="outline small-btn" data-reorder-add="${escapeHtml(t.id)}" ${showFeedback ? 'disabled' : ''}>${escapeHtml(t.text)}</button>
          `).join('') || '<span class="muted">Đã dùng hết các từ.</span>'}
        </div>

        ${!showFeedback ? `
          <div class="row">
            <button type="button" class="primary" id="reorder-submit" ${chosenIds.length === (q.tokens || []).length ? '' : 'disabled'}>${isPractice ? 'Kiểm tra câu' : 'Lưu câu trả lời'}</button>
            <button type="button" class="outline" id="reorder-clear" ${chosenIds.length ? '' : 'disabled'}>Xếp lại từ đầu</button>
          </div>
        ` : ''}
      </div>
    `;
  } else if (q.kind === 'self_assess') {
    const valObj = userResp && typeof userResp === 'object' ? userResp : { text: '', checked: [], revealed: false };
    interactionHtml = `
      <div class="banner neutral">Bài viết mở này <strong>không chấm điểm tự động</strong>. Hãy tự viết rồi đối chiếu rubric và bài mẫu.</div>
      <label class="field">Bài viết của em
        <textarea id="open-write-text" placeholder="Viết 4–6 câu tiếng Anh ở đây…">${escapeHtml(valObj.text || '')}</textarea>
      </label>
      <div class="mt-2">
        <strong>Rubric tự kiểm tra:</strong>
        ${(q.answerSpec.checklist || []).map((line, idx) => `
          <label class="checklist-item">
            <input type="checkbox" data-rubric-idx="${idx}" ${(valObj.checked || []).includes(idx) ? 'checked' : ''}>
            <span>${escapeHtml(line)}</span>
          </label>
        `).join('')}
      </div>
      <div class="row mt-1">
        <button type="button" class="primary" id="open-save">Lưu bản nháp</button>
        <button type="button" class="outline" id="open-toggle-model">${valObj.revealed ? 'Ẩn bài mẫu' : 'Xem bài mẫu tham khảo'}</button>
      </div>
      ${valObj.revealed && q.modelAnswer ? `<div class="passage mt-2"><strong>Bài mẫu:</strong><br>${escapeHtml(q.modelAnswer)}</div>` : ''}
    `;
  }

  // Feedback box (STRICTLY hidden in exam & mini_test before submission — EXAM-02!)
  let feedbackHtml = '';
  if (showFeedback && outcome) {
    const diffHtml = Array.isArray(outcome.diff)
      ? `<div class="diff-line" aria-label="Đối chiếu từng từ">${outcome.diff.map((d) => `<span class="diff-word ${d.status}">${escapeHtml(d.word)}</span>`).join('')}</div>`
      : '';
    const extraAccepted = q.answerSpec.type === 'choice' && q.answerSpec.acceptedOptionIds.length > 1
      ? `<br><small>Chấp nhận cả: ${q.answerSpec.acceptedOptionIds.map((id) => escapeHtml(formatOptionText(q, id))).join(' / ')}</small>`
      : '';
    feedbackHtml = `
      <div class="feedback ${outcome.status === 'correct' ? '' : 'bad'}" role="status">
        <strong>${outcome.status === 'correct' ? '✓ Chính xác!' : `✗ Chưa đúng. Đáp án: ${sanitizeHtml(outcome.expectedSummary)}`}</strong>
        ${extraAccepted}
        ${diffHtml}
        <p class="mt-1 mb-1">${sanitizeHtml(outcome.explanationVi || '')}</p>
        ${transcriptText ? `
          <details>
            <summary style="min-height:36px;font-size:14px">Xem transcript bài nghe</summary>
            <div class="passage" style="margin:6px 0 0;font-size:14px">${escapeHtml(transcriptText)}</div>
          </details>
        ` : ''}
      </div>
    `;
  }

  // Mode header label
  const modeLabel = session.mode === 'exam'
    ? 'THI THỬ · Không hiện đáp án trước khi nộp'
    : session.mode === 'mini_test'
      ? 'MINI TEST · Không hiện đáp án trước khi nộp'
      : 'LUYỆN TẬP · Giải thích ngay sau khi chọn';

  container.innerHTML = `
    <div class="testhead">
      <div style="min-width:0">
        <div class="eyebrow muted">${modeLabel}</div>
        <h1 style="margin:0;font-size:clamp(20px,3vw,26px)">${escapeHtml(session.title)}</h1>
      </div>
      ${session.deadlineAt
        ? `<div id="session-timer" class="timer" aria-live="off">${formatClock(getRemainingSeconds(session, clock))}</div>`
        : `<button type="button" class="outline" id="pause-home">Tạm nghỉ</button>`}
    </div>

    <div class="row between">
      <span class="muted">Câu <strong>${cursor + 1}/${items.length}</strong> · Đã trả lời ${doneCount}</span>
      <span class="pill">${pct}%</span>
    </div>
    <div class="progress"><div style="width:${pct}%"></div></div>

    <div class="workspace">
      <div class="workspace-content ${hasSplitPassage ? 'has-split' : ''}">
        ${hasSplitPassage ? `
          <div>
            <button type="button" class="outline passage-mobile-toggle" id="toggle-passage">${mobilePassageOpen ? 'Ẩn đoạn đọc / hình' : 'Hiện đoạn đọc / hình'}</button>
            <div class="passage-card ${mobilePassageOpen ? '' : 'collapsed'}" id="passage-panel">
              <div class="eyebrow muted">Ngữ cảnh câu hỏi</div>
              ${contextHtml ? `<div>${sanitizeHtml(contextHtml)}</div>` : ''}
              ${imageAsset ? `<img class="sign-img" src="${escapeHtml(imageAsset.path)}" alt="${escapeHtml(imageAsset.alt || 'Biển báo hoặc thông báo')}">` : ''}
            </div>
          </div>
        ` : ''}

        <section class="card question-card" aria-label="Câu hỏi hiện tại">
          <div class="row between">
            <span class="tag">${escapeHtml(SKILL_LABELS[q.skill] || q.skill)}</span>
            <small>${escapeHtml(label)}</small>
          </div>

          ${audioAsset ? `
            <div class="audio-box" id="audio-group-box">
              <div class="row between">
                <strong>🎧 Listen to the recording</strong>
                <span class="badge amber">Giọng tổng hợp</span>
              </div>
              <small class="muted">
                ${audioPolicy === 'two-starts'
                  ? `Giới hạn thi: đã bắt đầu nghe <strong id="audio-starts-count">${mediaState?.starts || 0}</strong>/2 lượt (dừng/tiếp tục không trừ lượt).`
                  : 'Đọc câu hỏi trước khi bấm phát. Có thể nghe lại.'}
              </small>
              <div id="audio-mount"></div>
              ${!isExamLike ? `
                <div class="rate-group">
                  <small class="muted">Tốc độ:</small>
                  ${[0.75, 1, 1.25].map((r) => `<button type="button" class="${(ctx.state.settings?.defaultAudioRate || 1) === r ? 'primary' : 'outline'} small-btn" data-audio-rate="${r}" style="min-height:36px;padding:4px 10px">${r}x</button>`).join('')}
                </div>
              ` : ''}
              ${audioErrorText ? `
                <div class="banner red mt-1 mb-1">
                  ${escapeHtml(audioErrorText)}
                  <div class="row mt-1">
                    <button type="button" class="outline small-btn" id="audio-retry-btn">Thử tải lại audio</button>
                    ${isExamLike ? '<button type="button" class="danger small-btn" id="exam-interrupt-btn">Thoát / Đánh dấu gián đoạn</button>' : ''}
                  </div>
                </div>
              ` : ''}
            </div>
          ` : ''}

          <h2 class="prompt" id="q-prompt" tabindex="-1">${highlightReadingKeywords(q.prompt)}</h2>

          ${interactionHtml}
          ${feedbackHtml}

          <div class="qnav">
            <button type="button" class="outline" id="q-prev" ${cursor === 0 ? 'disabled' : ''}>← Trước</button>
            <button type="button" class="outline" id="q-mark" aria-pressed="${isMarked}">${isMarked ? '★ Bỏ đánh dấu' : '☆ Xem lại'}</button>
            <button type="button" class="primary" id="q-next">${cursor === items.length - 1 ? 'Nộp bài' : 'Tiếp →'}</button>
          </div>
        </section>
      </div>

      <aside class="card palette" aria-label="Bảng câu hỏi">
        <div class="row between">
          <h3 style="margin:0">Danh sách câu</h3>
          <button type="button" class="outline small-btn palette-mobile-toggle" id="toggle-palette">${mobilePaletteOpen ? 'Thu gọn' : `Mở (${items.length})`}</button>
        </div>
        <div class="palette-body mt-1 ${mobilePaletteOpen ? '' : 'collapsed'}">
          <div class="numbers">
            ${items.map((it, i) => {
              const iq = bank.byId[it.questionId];
              const isAns = isItemAnswered(session, iq);
              let cl = '';
              if (isAns) {
                if (isExamLike) cl = 'answered';
                else if (iq.kind === 'self_assess') cl = 'answered';
                else cl = gradeQuestion(iq, session.responses[iq.id]).status === 'correct' ? 'right' : 'wrong';
              }
              const mk = (session.marks || []).includes(it.questionId);
              return `<button type="button" class="${cl} ${i === cursor ? 'current' : ''} ${mk ? 'marked' : ''}" data-jump="${i}" aria-label="Câu ${i + 1}${isAns ? ' đã trả lời' : ''}${mk ? ' đánh dấu xem lại' : ''}">${i + 1}</button>`;
            }).join('')}
          </div>
          <div class="legend">Ô màu: đã trả lời · gạch vàng: đánh dấu xem lại</div>
          <button type="button" class="primary" id="btn-submit-exam" style="width:100%">Nộp bài</button>
          ${isExamLike ? `<button type="button" class="outline mt-1" id="btn-go-home-exam" style="width:100%">Về trang chủ ${session.deadlineAt ? '(giờ vẫn chạy)' : ''}</button>` : ''}
        </div>
      </aside>
    </div>
  `;

  // Mount persistent audio element cleanly (keeps playback alive across same audioRef!)
  const audioMount = container.querySelector('#audio-mount');
  if (audioAsset && audioMount) {
    audioController.mount(audioMount, {
      audioRef: audioAsset.id,
      src: audioAsset.path,
      policy: audioPolicy,
      mediaState,
      rate: isExamLike ? 1 : (ctx.state.settings?.defaultAudioRate || 1),
    });
  } else {
    audioController.stop();
  }

  // Move focus cleanly when navigating to a new question
  if (lastRenderedSessionId !== session.sessionId || lastRenderedCursor !== cursor) {
    lastRenderedSessionId = session.sessionId;
    lastRenderedCursor = cursor;
    container.querySelector('#q-prompt')?.focus({ preventScroll: true });
  }

  // Bind controls
  container.querySelector('#toggle-passage')?.addEventListener('click', () => {
    mobilePassageOpen = !mobilePassageOpen;
    renderSession(container, ctx);
  });
  container.querySelector('#toggle-palette')?.addEventListener('click', () => {
    mobilePaletteOpen = !mobilePaletteOpen;
    renderSession(container, ctx);
  });

  container.querySelectorAll('[data-opt-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (showFeedback) return;
      ctx.answerCurrentQuestion(q.id, btn.dataset.optId);
    });
  });

  container.querySelector('#text-answer-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = container.querySelector('#text-answer-input')?.value || '';
    if (!val.trim()) { showToast('Vui lòng nhập đáp án.'); return; }
    ctx.answerCurrentQuestion(q.id, val);
  });

  // Reorder interactions (keyboard + click)
  const currentSeq = Array.isArray(userResp) ? [...userResp] : [];
  container.querySelectorAll('[data-reorder-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.saveDraftResponse(q.id, [...currentSeq, btn.dataset.reorderAdd]);
    });
  });
  container.querySelectorAll('[data-reorder-remove]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.saveDraftResponse(q.id, currentSeq.filter((id) => id !== btn.dataset.reorderRemove));
    });
  });
  container.querySelectorAll('[data-reorder-left]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.reorderLeft);
      if (idx > 0) {
        [currentSeq[idx - 1], currentSeq[idx]] = [currentSeq[idx], currentSeq[idx - 1]];
        ctx.saveDraftResponse(q.id, currentSeq);
      }
    });
  });
  container.querySelectorAll('[data-reorder-right]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.reorderRight);
      if (idx < currentSeq.length - 1) {
        [currentSeq[idx + 1], currentSeq[idx]] = [currentSeq[idx], currentSeq[idx + 1]];
        ctx.saveDraftResponse(q.id, currentSeq);
      }
    });
  });
  container.querySelector('#reorder-clear')?.addEventListener('click', () => ctx.saveDraftResponse(q.id, []));
  container.querySelector('#reorder-submit')?.addEventListener('click', () => ctx.answerCurrentQuestion(q.id, currentSeq));

  // Open self-assessment writing
  if (q.kind === 'self_assess') {
    const readOpenState = () => {
      const text = container.querySelector('#open-write-text')?.value || '';
      const checked = [...container.querySelectorAll('[data-rubric-idx]:checked')].map((el) => Number(el.dataset.rubricIdx));
      const revealed = Boolean(userResp?.revealed);
      return { text, checked, revealed };
    };
    container.querySelector('#open-save')?.addEventListener('click', () => {
      ctx.saveDraftResponse(q.id, readOpenState());
      showToast('Đã lưu bản nháp bài viết.');
    });
    container.querySelector('#open-toggle-model')?.addEventListener('click', () => {
      const st = readOpenState();
      ctx.saveDraftResponse(q.id, { ...st, revealed: !st.revealed });
    });
  }

  // Audio controls
  container.querySelectorAll('[data-audio-rate]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = Number(btn.dataset.audioRate);
      audioController.setRate(r);
      ctx.updateState((st) => ({ ...st, settings: { ...st.settings, defaultAudioRate: r } }));
      renderSession(container, ctx);
    });
  });
  container.querySelector('#audio-retry-btn')?.addEventListener('click', () => {
    audioErrorText = null;
    audioController.retry();
    renderSession(container, ctx);
  });
  container.querySelector('#exam-interrupt-btn')?.addEventListener('click', async () => {
    const ok = await openConfirmModal({
      title: 'Thoát vì lỗi âm thanh?',
      message: 'Bài thi sẽ được đánh dấu gián đoạn (interrupted) để không chấm sai oan các câu nghe.',
      confirmText: 'Đánh dấu gián đoạn',
      danger: true,
    });
    if (ok) ctx.performSubmit({ auto: false, interrupted: true });
  });

  // Navigation & submit
  container.querySelector('#q-prev')?.addEventListener('click', () => {
    ctx.updateState((st) => ({ ...st, activeSession: setCursor(st.activeSession, cursor - 1) }));
    renderSession(container, ctx);
  });
  container.querySelector('#q-mark')?.addEventListener('click', () => {
    ctx.updateState((st) => ({ ...st, activeSession: toggleMark(st.activeSession, q.id) }));
    renderSession(container, ctx);
  });
  container.querySelector('#q-next')?.addEventListener('click', () => {
    if (cursor === items.length - 1) handleManualSubmit(ctx);
    else {
      ctx.updateState((st) => ({ ...st, activeSession: setCursor(st.activeSession, cursor + 1) }));
      renderSession(container, ctx);
    }
  });
  container.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.updateState((st) => ({ ...st, activeSession: setCursor(st.activeSession, Number(btn.dataset.jump)) }));
      renderSession(container, ctx);
    });
  });
  container.querySelector('#btn-submit-exam')?.addEventListener('click', () => handleManualSubmit(ctx));
  container.querySelector('#pause-home')?.addEventListener('click', () => navigate('#/home'));
  container.querySelector('#btn-go-home-exam')?.addEventListener('click', () => navigate('#/home'));

  updateSessionTimerDisplay(ctx);
}

async function handleManualSubmit(ctx) {
  if (submittingLock) return;
  const s = ctx.state.activeSession;
  if (!s) return;
  const missing = s.items.filter((it) => {
    const q = ctx.bank.byId[it.questionId];
    return q && q.kind !== 'self_assess' && !isItemAnswered(s, q);
  }).length;

  const ok = await openConfirmModal({
    title: 'Nộp bài',
    message: missing > 0
      ? `Còn <strong>${missing}</strong> câu chưa trả lời. Bạn vẫn muốn nộp bài ngay?`
      : 'Bạn đã hoàn thành tất cả các câu. Nộp bài và xem kết quả?',
    confirmText: 'Xác nhận nộp bài',
    cancelText: 'Quay lại làm tiếp',
  });
  if (!ok) return;
  submittingLock = true;
  try {
    ctx.performSubmit({ auto: false });
  } finally {
    setTimeout(() => { submittingLock = false; }, 400);
  }
}

export function setSessionAudioError(msg) {
  audioErrorText = msg;
}
