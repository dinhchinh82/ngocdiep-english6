import { escapeHtml } from '../utils/sanitize.js';
import { normalizeAnswer } from '../utils/normalize.js';
import { seededShuffle } from '../utils/rng.js';
import { updateWordMastery, getDueWordIds } from '../domain/mastery.js';
import { speakText, isSpeechSupported } from '../media/audio-controller.js';
import { showToast } from './components.js';

let vocabUnit = 'all';
let vocabDueOnly = false;
let vocabMode = 'flashcard'; // flashcard | en-vi | vi-en | spelling | fill | listen | match
let direction = 'en-vi';
let cardIndex = 0;
let isFlipped = false;
let quizFeedback = null;
let matchState = null;

function getFilteredWords(bank, state, clock) {
  let list = bank.words;
  if (vocabUnit !== 'all') {
    list = list.filter((w) => (w.unitIds || []).includes(vocabUnit));
  }
  if (vocabDueOnly) {
    const dueSet = new Set(getDueWordIds(state, bank, clock));
    list = list.filter((w) => dueSet.has(w.id));
  }
  return list;
}

function buildDistractors(target, pool, count = 3) {
  const others = pool.filter((w) => w.id !== target.id);
  return seededShuffle([target, ...seededShuffle(others).slice(0, count)]);
}

function formatStatusLabel(st) {
  if (!st || st.status === 'new') return '<span class="badge">Mới</span>';
  if (st.status === 'learning') return '<span class="badge red">Đang nhớ</span>';
  if (st.status === 'review') return '<span class="badge amber">Đang ôn</span>';
  return '<span class="badge green">✓ Đã thuộc</span>';
}

export function renderVocab(container, ctx) {
  const { bank, state, clock } = ctx;
  if (ctx.query?.unit) {
    vocabUnit = ctx.query.unit;
    ctx.query.unit = null;
    cardIndex = 0;
    isFlipped = false;
    quizFeedback = null;
    matchState = null;
  }
  if (ctx.query?.due === '1') {
    vocabDueOnly = true;
    ctx.query.due = null;
    cardIndex = 0;
  }

  const pool = getFilteredWords(bank, state, clock);
  const dueCount = getDueWordIds(state, bank, clock).length;
  const learned = Object.values(state.wordStats || {}).filter((s) => s.status === 'review' || s.status === 'mastered').length;
  const mastered = Object.values(state.wordStats || {}).filter((s) => s.status === 'mastered').length;

  const modes = [
    ['flashcard', 'Flashcard'],
    ['en-vi', 'EN → VI'],
    ['vi-en', 'VI → EN'],
    ['spelling', 'Chính tả'],
    ['fill', 'Điền vào câu'],
    ['listen', 'Nghe chọn nghĩa'],
    ['match', 'Ghép cặp'],
  ];

  let mainHtml = '';
  if (!pool.length) {
    mainHtml = `
      <div class="card">
        <h2>Không có từ vựng nào trong bộ lọc hiện tại</h2>
        <p class="muted">${vocabDueOnly ? 'Chưa có từ nào đến hạn ôn. Hãy tắt bộ lọc "Chỉ từ đến hạn" để học từ mới!' : 'Hãy chọn Unit khác.'}</p>
        <button type="button" class="primary mt-1" id="reset-vocab-filter">Xem tất cả 63 từ</button>
      </div>
    `;
  } else {
    if (cardIndex >= pool.length) cardIndex = 0;
    const word = pool[cardIndex];
    const wStat = state.wordStats?.[word.id];

    if (vocabMode === 'flashcard') {
      const frontMain = direction === 'en-vi' ? word.en : word.vi;
      const frontSub = direction === 'en-vi' ? `${word.pos ? `(${word.pos}) ` : ''}${word.ipa || ''}` : 'Nghĩa tiếng Việt → Đoán từ tiếng Anh';
      const backMain = direction === 'en-vi' ? word.vi : word.en;
      mainHtml = `
        <div class="flashcard-wrap">
          <div class="row between mb-1">
            <span class="muted">Thẻ ${cardIndex + 1}/${pool.length}</span>
            <div class="row">
              ${formatStatusLabel(wStat)}
              <button type="button" class="outline small-btn" id="toggle-dir">${direction === 'en-vi' ? 'EN → VI' : 'VI → EN'}</button>
            </div>
          </div>

          <button type="button" class="flashcard ${isFlipped ? 'flipped' : ''}" id="flip-card" aria-label="Lật thẻ từ vựng">
            <span class="eyebrow muted">${isFlipped ? 'Mặt sau · Đáp án' : 'Mặt trước · Chạm để lật'}</span>
            <span class="${isFlipped && direction === 'en-vi' ? 'flashcard-meaning' : 'flashcard-word'}">${escapeHtml(isFlipped ? backMain : frontMain)}</span>
            ${isFlipped ? `
              ${direction === 'vi-en' && word.ipa ? `<span class="flashcard-ipa">${escapeHtml(word.pos ? `(${word.pos}) ` : '')}${escapeHtml(word.ipa)}</span>` : ''}
              ${word.exampleEn ? `<div class="passage" style="text-align:left;width:100%;margin:6px 0 0"><strong>${escapeHtml(word.exampleEn)}</strong><br><small class="muted">${escapeHtml(word.exampleVi)}</small></div>` : ''}
            ` : `<span class="flashcard-ipa">${escapeHtml(frontSub)}</span>`}
          </button>

          <div class="row between mt-1">
            <button type="button" class="outline" id="prev-card" ${cardIndex === 0 ? 'disabled' : ''}>← Trước</button>
            <button type="button" class="outline" id="speak-card" ${isSpeechSupported() ? '' : 'disabled'}>🔊 Nghe từ</button>
            <button type="button" class="outline" id="next-card" ${cardIndex === pool.length - 1 ? 'disabled' : ''}>Sau →</button>
          </div>

          <p class="muted mt-2 mb-1" style="text-align:center;font-size:13px">
            ${isFlipped ? 'Đánh giá mức độ nhớ để lên lịch ôn lại:' : 'Hãy lật thẻ xem đáp án trước khi đánh giá (tránh tính nhầm là đã thuộc).'}
          </p>
          <div class="rating-row">
            <button type="button" class="danger" data-rate="again" ${isFlipped ? '' : 'disabled'}>Chưa nhớ<br><small>10 phút</small></button>
            <button type="button" class="warn-btn" data-rate="hard" ${isFlipped ? '' : 'disabled'}>Khó<br><small>1 ngày</small></button>
            <button type="button" class="success-btn" data-rate="good" ${isFlipped ? '' : 'disabled'}>Đang nhớ<br><small>1→30 ngày</small></button>
            <button type="button" class="primary" data-rate="easy" ${isFlipped ? '' : 'disabled'}>Đã thuộc<br><small>≥ 3 ngày</small></button>
          </div>
        </div>
      `;
    } else if (vocabMode === 'en-vi' || vocabMode === 'vi-en' || vocabMode === 'listen') {
      const options = buildDistractors(word, bank.words, 3);
      const isListen = vocabMode === 'listen';
      const promptHtml = isListen
        ? 'Bấm nút nghe từ rồi chọn nghĩa tiếng Việt đúng:'
        : vocabMode === 'en-vi'
          ? `Nghĩa tiếng Việt của <strong>${escapeHtml(word.en)}</strong> là gì?`
          : `Từ tiếng Anh có nghĩa “<strong>${escapeHtml(word.vi)}</strong>” là gì?`;
      mainHtml = `
        <div class="card flashcard-wrap">
          <div class="row between mb-1">
            <span class="tag">${vocabMode === 'listen' ? 'Nghe từ' : vocabMode.toUpperCase()} · ${cardIndex + 1}/${pool.length}</span>
            ${formatStatusLabel(wStat)}
          </div>
          <h2>${promptHtml}</h2>
          ${isListen || vocabMode === 'en-vi' ? `
            <div class="row mb-1">
              <button type="button" class="${isListen ? 'primary' : 'outline'}" id="speak-quiz">🔊 Nghe phát âm ${isSpeechSupported() ? '' : '(không hỗ trợ)'}</button>
            </div>
          ` : ''}
          <div class="options">
            ${options.map((opt, idx) => {
              const label = vocabMode === 'vi-en' ? opt.en : opt.vi;
              let cls = '';
              if (quizFeedback) {
                if (opt.id === word.id) cls = 'correct';
                else if (quizFeedback.pickedId === opt.id) cls = 'incorrect';
              }
              return `
                <button type="button" class="option ${cls}" data-quiz-opt="${escapeHtml(opt.id)}" ${quizFeedback ? 'disabled' : ''}>
                  <span class="letter">${String.fromCharCode(65 + idx)}</span>
                  <span>${escapeHtml(label)}</span>
                </button>
              `;
            }).join('')}
          </div>
          ${quizFeedback ? `
            <div class="feedback ${quizFeedback.ok ? '' : 'bad'}" role="status">
              <strong>${quizFeedback.ok ? '✓ Chính xác!' : '✗ Chưa đúng.'}</strong>
              ${escapeHtml(word.en)} ${word.ipa ? `(${escapeHtml(word.ipa)})` : ''} = <b>${escapeHtml(word.vi)}</b>
            </div>
            <button type="button" class="primary" id="quiz-next">Từ tiếp theo →</button>
          ` : ''}
        </div>
      `;
    } else if (vocabMode === 'spelling' || vocabMode === 'fill') {
      const sentenceMasked = word.exampleEn
        ? word.exampleEn.replace(new RegExp(word.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '________')
        : '';
      mainHtml = `
        <div class="card flashcard-wrap">
          <div class="row between mb-1">
            <span class="tag">${vocabMode === 'spelling' ? 'Gõ chính tả' : 'Điền từ vào câu'} · ${cardIndex + 1}/${pool.length}</span>
            ${formatStatusLabel(wStat)}
          </div>
          <h2>${vocabMode === 'spelling'
            ? `Gõ từ tiếng Anh có nghĩa: “${escapeHtml(word.vi)}”`
            : `Điền từ tiếng Anh thích hợp vào chỗ trống:`}</h2>
          ${vocabMode === 'fill' && sentenceMasked ? `<div class="passage"><strong>${escapeHtml(sentenceMasked)}</strong><br><small class="muted">${escapeHtml(word.exampleVi)}</small></div>` : `<p class="muted">Gợi ý: ${escapeHtml(word.pos || 'từ/cụm từ')} · ${word.en.length} ký tự (bắt đầu bằng “${escapeHtml(word.en[0])}”).</p>`}
          <form id="vocab-type-form" class="row mt-1">
            <input type="text" id="vocab-type-input" placeholder="Gõ đáp án tiếng Anh…" autocomplete="off" ${quizFeedback ? 'disabled' : ''} style="flex:1;min-height:44px;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px">
            <button type="submit" class="primary" ${quizFeedback ? 'disabled' : ''}>Kiểm tra</button>
          </form>
          ${quizFeedback ? `
            <div class="feedback ${quizFeedback.ok ? '' : 'bad'} mt-2" role="status">
              <strong>${quizFeedback.ok ? '✓ Đúng chính tả!' : '✗ Chưa đúng.'}</strong> Đáp án: <b>${escapeHtml(word.en)}</b> = ${escapeHtml(word.vi)}
            </div>
            <button type="button" class="primary" id="quiz-next">Từ tiếp theo →</button>
          ` : ''}
        </div>
      `;
    } else if (vocabMode === 'match') {
      if (!matchState || matchState.unitKey !== `${vocabUnit}-${vocabDueOnly}`) {
        const subset = seededShuffle(pool).slice(0, Math.min(6, pool.length));
        matchState = {
          unitKey: `${vocabUnit}-${vocabDueOnly}`,
          words: subset,
          enOrder: seededShuffle(subset.map((w) => w.id)),
          viOrder: seededShuffle(subset.map((w) => w.id)),
          matched: new Set(),
          selectedEn: null,
          selectedVi: null,
          wrongPair: null,
        };
      }
      const doneAll = matchState.matched.size === matchState.words.length;
      mainHtml = `
        <div class="card">
          <div class="row between mb-1">
            <h2>Ghép cặp English – Tiếng Việt (${matchState.matched.size}/${matchState.words.length})</h2>
            <button type="button" class="outline small-btn" id="match-reset">Bộ từ mới</button>
          </div>
          <p class="muted">Chọn 1 từ tiếng Anh ở cột trái và 1 nghĩa tiếng Việt tương ứng ở cột phải.</p>
          <div class="match-grid mt-2">
            <div class="match-col">
              ${matchState.enOrder.map((id) => {
                const w = bank.wordsById[id];
                const isM = matchState.matched.has(id);
                const isS = matchState.selectedEn === id;
                const isW = matchState.wrongPair?.en === id;
                return `<button type="button" class="match-item ${isM ? 'matched' : isW ? 'wrong' : isS ? 'selected' : ''}" data-match-en="${escapeHtml(id)}" ${isM ? 'disabled' : ''}>${isM ? '✓ ' : ''}${escapeHtml(w.en)}</button>`;
              }).join('')}
            </div>
            <div class="match-col">
              ${matchState.viOrder.map((id) => {
                const w = bank.wordsById[id];
                const isM = matchState.matched.has(id);
                const isS = matchState.selectedVi === id;
                const isW = matchState.wrongPair?.vi === id;
                return `<button type="button" class="match-item ${isM ? 'matched' : isW ? 'wrong' : isS ? 'selected' : ''}" data-match-vi="${escapeHtml(id)}" ${isM ? 'disabled' : ''}>${isM ? '✓ ' : ''}${escapeHtml(w.vi)}</button>`;
              }).join('')}
            </div>
          </div>
          ${doneAll ? `<div class="banner green mt-2"><strong>✓ Hoàn thành bộ ghép cặp!</strong> Bạn đã nhớ thêm ${matchState.words.length} từ vựng.</div>` : ''}
        </div>
      `;
    }
  }

  container.innerHTML = `
    <h1>Từ vựng &amp; Flashcard</h1>
    <p class="muted">Đã học: <b>${learned}/${bank.words.length}</b> từ · Thuộc chắc: <b>${mastered}</b> từ · Đến hạn ôn: <b>${dueCount}</b> từ. Lưu tiến độ theo từng <code>wordId</code> ổn định.</p>

    <div class="card mb-2">
      <div class="controls">
        <label class="field">Chọn Unit
          <select id="vocab-unit-select">
            <option value="all" ${vocabUnit === 'all' ? 'selected' : ''}>Tất cả 6 Unit (63 từ)</option>
            ${bank.units.map((u) => `<option value="${escapeHtml(u.id)}" ${vocabUnit === u.id ? 'selected' : ''}>Unit ${u.number}: ${escapeHtml(u.title)}</option>`).join('')}
          </select>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" id="vocab-due-only" ${vocabDueOnly ? 'checked' : ''}>
          <span>Chỉ hiện từ đến hạn ôn (${dueCount})</span>
        </label>
      </div>
      <div class="tabs mt-2" style="margin-bottom:0">
        ${modes.map(([k, t]) => `<button type="button" class="${vocabMode === k ? 'primary' : 'outline'} small-btn" data-vocab-mode="${k}">${escapeHtml(t)}</button>`).join('')}
      </div>
    </div>

    ${mainHtml}

    <div class="card row between mt-3">
      <div>
        <h3>Luyện trắc nghiệm từ vựng V1 (63 câu)</h3>
        <p class="muted">Bộ câu hỏi trắc nghiệm gốc từ bản V1 giữ nguyên ID và lịch sử.</p>
      </div>
      <a class="btn outline" href="#/practice?skill=vocabulary">Mở bộ 63 câu →</a>
    </div>
  `;

  // Event bindings
  container.querySelector('#vocab-unit-select')?.addEventListener('change', (e) => {
    vocabUnit = e.target.value;
    cardIndex = 0;
    isFlipped = false;
    quizFeedback = null;
    matchState = null;
    renderVocab(container, ctx);
  });

  container.querySelector('#vocab-due-only')?.addEventListener('change', (e) => {
    vocabDueOnly = e.target.checked;
    cardIndex = 0;
    isFlipped = false;
    quizFeedback = null;
    matchState = null;
    renderVocab(container, ctx);
  });

  container.querySelector('#reset-vocab-filter')?.addEventListener('click', () => {
    vocabUnit = 'all';
    vocabDueOnly = false;
    cardIndex = 0;
    renderVocab(container, ctx);
  });

  container.querySelectorAll('[data-vocab-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      vocabMode = btn.dataset.vocabMode;
      isFlipped = false;
      quizFeedback = null;
      matchState = null;
      renderVocab(container, ctx);
    });
  });

  container.querySelector('#flip-card')?.addEventListener('click', () => {
    isFlipped = !isFlipped;
    renderVocab(container, ctx);
  });

  container.querySelector('#toggle-dir')?.addEventListener('click', () => {
    direction = direction === 'en-vi' ? 'vi-en' : 'en-vi';
    isFlipped = false;
    renderVocab(container, ctx);
  });

  container.querySelector('#prev-card')?.addEventListener('click', () => {
    if (cardIndex > 0) cardIndex--;
    isFlipped = false;
    renderVocab(container, ctx);
  });

  container.querySelector('#next-card')?.addEventListener('click', () => {
    if (cardIndex < pool.length - 1) cardIndex++;
    isFlipped = false;
    renderVocab(container, ctx);
  });

  container.querySelector('#speak-card')?.addEventListener('click', () => {
    const w = pool[cardIndex];
    const res = speakText(w.en, { lang: 'en-GB', rate: ctx.state.settings?.defaultAudioRate || 0.95 });
    if (!res.ok) showToast(res.message);
  });

  container.querySelector('#speak-quiz')?.addEventListener('click', () => {
    const w = pool[cardIndex];
    const res = speakText(w.en, { lang: 'en-GB', rate: ctx.state.settings?.defaultAudioRate || 0.95 });
    if (!res.ok) showToast(res.message);
  });

  container.querySelectorAll('[data-rate]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!isFlipped) return;
      const word = pool[cardIndex];
      ctx.updateState((st) => ({
        ...st,
        wordStats: updateWordMastery(st.wordStats || {}, word.id, btn.dataset.rate, clock),
      }));
      showToast(`Đã lưu mức nhớ cho “${word.en}”.`);
      isFlipped = false;
      if (cardIndex < pool.length - 1) cardIndex++;
      renderVocab(container, ctx);
    });
  });

  container.querySelectorAll('[data-quiz-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const word = pool[cardIndex];
      const pickedId = btn.dataset.quizOpt;
      const ok = pickedId === word.id;
      quizFeedback = { pickedId, ok };
      ctx.updateState((st) => ({
        ...st,
        wordStats: updateWordMastery(st.wordStats || {}, word.id, ok ? 'good' : 'again', clock),
      }));
      renderVocab(container, ctx);
    });
  });

  container.querySelector('#vocab-type-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const word = pool[cardIndex];
    const val = container.querySelector('#vocab-type-input')?.value || '';
    const ok = normalizeAnswer(val, 'sentence-basic') === normalizeAnswer(word.en, 'sentence-basic');
    quizFeedback = { ok };
    ctx.updateState((st) => ({
      ...st,
      wordStats: updateWordMastery(st.wordStats || {}, word.id, ok ? 'good' : 'again', clock),
    }));
    renderVocab(container, ctx);
  });

  container.querySelector('#quiz-next')?.addEventListener('click', () => {
    quizFeedback = null;
    cardIndex = (cardIndex + 1) % pool.length;
    renderVocab(container, ctx);
  });

  container.querySelector('#match-reset')?.addEventListener('click', () => {
    matchState = null;
    renderVocab(container, ctx);
  });

  const handleMatchAttempt = () => {
    if (!matchState?.selectedEn || !matchState?.selectedVi) return;
    const enId = matchState.selectedEn;
    const viId = matchState.selectedVi;
    if (enId === viId) {
      matchState.matched.add(enId);
      matchState.selectedEn = null;
      matchState.selectedVi = null;
      matchState.wrongPair = null;
      ctx.updateState((st) => ({
        ...st,
        wordStats: updateWordMastery(st.wordStats || {}, enId, 'good', clock),
      }));
    } else {
      matchState.wrongPair = { en: enId, vi: viId };
      matchState.selectedEn = null;
      matchState.selectedVi = null;
      setTimeout(() => {
        if (matchState) {
          matchState.wrongPair = null;
          renderVocab(container, ctx);
        }
      }, 650);
    }
    renderVocab(container, ctx);
  };

  container.querySelectorAll('[data-match-en]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!matchState) return;
      matchState.selectedEn = btn.dataset.matchEn;
      matchState.wrongPair = null;
      if (matchState.selectedVi) handleMatchAttempt();
      else renderVocab(container, ctx);
    });
  });

  container.querySelectorAll('[data-match-vi]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!matchState) return;
      matchState.selectedVi = btn.dataset.matchVi;
      matchState.wrongPair = null;
      if (matchState.selectedEn) handleMatchAttempt();
      else renderVocab(container, ctx);
    });
  });
}
