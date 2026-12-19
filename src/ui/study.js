import { escapeHtml, sanitizeHtml } from '../utils/sanitize.js';
import { formatClock } from '../utils/time.js';
import { speakText, isSpeechSupported } from '../media/audio-controller.js';
import { showToast } from './components.js';

let currentTab = 'roadmap';
let searchTerm = '';
let speakEnd = 0;
let speakInterval = null;
let speakDurationSec = 60;
const checkedSpeaking = new Set();

export function stopSpeakingTimer() {
  if (speakInterval) {
    clearInterval(speakInterval);
    speakInterval = null;
  }
}

export function renderStudy(container, ctx) {
  const { bank } = ctx;
  if (ctx.query?.tab && ['roadmap', 'grammar', 'vocab', 'phon', 'speaking'].includes(ctx.query.tab)) {
    currentTab = ctx.query.tab;
    ctx.query.tab = null;
  }

  const tabs = [
    ['roadmap', 'Lộ trình 5 buổi'],
    ['grammar', 'Ngữ pháp'],
    ['vocab', 'Từ vựng'],
    ['phon', 'Phát âm & Trọng âm'],
    ['speaking', 'Luyện nói'],
  ];

  const q = searchTerm.trim().toLowerCase();
  const match = (...parts) => !q || parts.join(' ').toLowerCase().includes(q);

  let body = '';
  if (currentTab === 'roadmap') {
    body = `
      <div class="card">
        <h2>Lộ trình ôn tập trong 5 buổi</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Buổi</th><th>Nội dung</th><th>Việc cần làm</th></tr></thead>
            <tbody>
              ${bank.lessons.roadmap5Sessions.map((r) => `
                <tr><td><strong>Buổi ${r.session}</strong></td><td>${escapeHtml(r.title)}</td><td>${escapeHtml(r.tasks)}</td></tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
      <div class="card mt-2">
        <h2>Danh sách tự kiểm tra trước khi thi</h2>
        ${bank.lessons.preExamChecklist.map((item, i) => `
          <label class="checklist-item">
            <input type="checkbox" data-preexam-check="${i}">
            <span>${escapeHtml(item)}</span>
          </label>
        `).join('')}
      </div>
    `;
  } else if (currentTab === 'grammar') {
    const items = bank.lessons.grammarLessons.filter((g) => match(g.title, g.formula, g.bodyHtml));
    body = items.map((g, i) => `
      <details class="study-card" ${i === 0 ? 'open' : ''}>
        <summary><span>${escapeHtml(g.title)}</span><a class="btn outline small-btn" href="#/grammar/${escapeHtml(g.id)}">Luyện ngay →</a></summary>
        <p><strong>Công thức:</strong> ${sanitizeHtml(g.formula)}</p>
        <p>${sanitizeHtml(g.bodyHtml)}</p>
        <div class="passage">
          <strong>Ví dụ song ngữ:</strong>
          ${g.examples.map((ex) => `<br>• ${escapeHtml(ex.en)} <span class="muted">(${escapeHtml(ex.vi)})</span>`).join('')}
        </div>
        <p><strong>Bẫy thường gặp:</strong> ${g.commonTraps.map(escapeHtml).join(' ')}</p>
      </details>
    `).join('') || '<p class="muted">Không tìm thấy chủ điểm ngữ pháp phù hợp.</p>';

    if (bank.lessons.bonusGrammarTip && match(bank.lessons.bonusGrammarTip.title, bank.lessons.bonusGrammarTip.bodyHtml)) {
      body += `
        <details class="study-card">
          <summary>${escapeHtml(bank.lessons.bonusGrammarTip.title)}</summary>
          <p>${sanitizeHtml(bank.lessons.bonusGrammarTip.bodyHtml)}</p>
        </details>
      `;
    }
  } else if (currentTab === 'vocab') {
    body = bank.units.map((u) => {
      const ws = bank.words.filter((w) => (w.unitIds || []).includes(u.id) && match(w.en, w.vi, w.exampleEn));
      if (!ws.length) return '';
      return `
        <details class="study-card" open>
          <summary><span>Unit ${u.number}: ${escapeHtml(u.title)} (${ws.length} từ)</span><a class="btn outline small-btn" href="#/vocab?unit=${escapeHtml(u.id)}">Flashcard →</a></summary>
          <div class="wordlist">
            ${ws.map((w) => `
              <div class="wordlist-item">
                <div class="row between">
                  <strong>${escapeHtml(w.en)}</strong>
                  ${isSpeechSupported() ? `<button type="button" class="outline small-btn" data-speak-word="${escapeHtml(w.en)}" aria-label="Nghe ${escapeHtml(w.en)}">🔊</button>` : ''}
                </div>
                <span class="muted">${escapeHtml(w.vi)}</span> ${w.ipa ? `<small>· ${escapeHtml(w.ipa)}</small>` : ''}
              </div>
            `).join('')}
          </div>
        </details>
      `;
    }).join('');

    body += `
      <div class="card mt-2">
        <h2>Cụm từ cố định cần nhớ</h2>
        <div class="wordlist">
          ${bank.lessons.usefulPhrases.filter((p) => match(p.en, p.vi)).map((p) => `
            <div class="wordlist-item"><strong>${escapeHtml(p.en)}</strong><br><span class="muted">${escapeHtml(p.vi)}</span></div>
          `).join('')}
        </div>
      </div>
      <div class="card mt-2">
        <h2>Đồng nghĩa &amp; Trái nghĩa</h2>
        <ul>
          ${bank.lessons.synonymsAntonyms.filter((s) => match(s.expr)).map((s) => `<li>${escapeHtml(s.expr)}</li>`).join('')}
        </ul>
      </div>
    `;
  } else if (currentTab === 'phon') {
    body = `
      <div class="card mb-2">
        <h2>Cặp âm trọng tâm &amp; Minimal Pairs (UK English)</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Cặp âm</th><th>Ví dụ đối chiếu</th><th>Lưu ý</th></tr></thead>
            <tbody>
              ${bank.lessons.minimalPairs.filter((p) => match(p.pair, p.items.join(' '), p.note)).map((p) => `
                <tr><td><strong>${escapeHtml(p.pair)}</strong></td><td>${escapeHtml(p.items.join(' · '))}</td><td class="muted">${escapeHtml(p.note)}</td></tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
      ${bank.lessons.phoneticsLessons.filter((l) => match(l.title, l.bodyHtml)).map((l, i) => `
        <details class="study-card" ${i === 0 ? 'open' : ''}>
          <summary>${escapeHtml(l.title)}</summary>
          <p>${sanitizeHtml(l.bodyHtml)}</p>
        </details>
      `).join('')}
      <div class="row mt-2">
        <a class="btn primary" href="#/practice?skill=phonetics">Luyện bài tập Phát âm &amp; Trọng âm →</a>
      </div>
    `;
  } else if (currentTab === 'speaking') {
    body = `
      <div class="banner">
        <strong>Lưu ý:</strong> Phần luyện nói giúp tự nói theo dàn ý và so sánh bài mẫu. Hệ thống <strong>không</strong> chấm phát âm bằng AI và không thu âm giọng nói.
      </div>
      <div class="card mb-2">
        <h2>Đồng hồ luyện nói</h2>
        <div class="row">
          <span class="timer" id="speak-timer">${formatClock(speakDurationSec)}</span>
          ${[30, 60, 90].map((s) => `<button type="button" class="${speakDurationSec === s ? 'primary' : 'outline'}" data-speak-dur="${s}">${s} giây</button>`).join('')}
          <button type="button" class="success-btn" id="speak-start">Bắt đầu</button>
          <button type="button" class="outline" id="speak-stop">Dừng</button>
        </div>
      </div>
      ${bank.lessons.speakingTopics.filter((sp) => match(sp.title, sp.titleVi, sp.sampleEn)).map((sp) => `
        <details class="study-card" open>
          <summary>${escapeHtml(sp.title)} · ${escapeHtml(sp.titleVi)}</summary>
          <p><strong>Gợi ý dàn ý:</strong> ${escapeHtml(sp.outline)}</p>
          <div class="passage">
            <div class="row between mb-1">
              <strong>Bài mẫu tham khảo</strong>
              ${isSpeechSupported() ? `<button type="button" class="outline small-btn" data-speak-word="${escapeHtml(sp.sampleEn)}">🔊 Nghe mẫu (TTS)</button>` : ''}
            </div>
            ${escapeHtml(sp.sampleEn)}
          </div>
          <p><strong>Câu hỏi phụ:</strong> ${sp.guidingQuestions.map(escapeHtml).join(' · ')}</p>
          <div class="mt-1">
            <strong>Checklist tự đánh giá:</strong>
            ${sp.checklist.map((item, idx) => {
              const key = `${sp.id}:${idx}`;
              return `
                <label class="checklist-item">
                  <input type="checkbox" data-sp-check="${escapeHtml(key)}" ${checkedSpeaking.has(key) ? 'checked' : ''}>
                  <span>${escapeHtml(item)}</span>
                </label>
              `;
            }).join('')}
          </div>
        </details>
      `).join('')}
    `;
  }

  container.innerHTML = `
    <h1>Sổ tay kiến thức</h1>
    <p class="muted">Tra cứu nhanh ngữ pháp, từ vựng, phát âm và chủ đề luyện nói học kỳ I.</p>
    <div class="row between mb-2">
      <div class="tabs" style="margin-bottom:0">
        ${tabs.map(([k, t]) => `<button type="button" class="${k === currentTab ? 'primary' : 'outline'}" data-study-tab="${k}">${escapeHtml(t)}</button>`).join('')}
      </div>
      <div style="min-width:220px;flex:0 1 280px">
        <input type="search" id="study-search" placeholder="Tìm từ, công thức, chủ đề…" value="${escapeHtml(searchTerm)}" aria-label="Tìm trong sổ tay kiến thức" style="min-height:44px;width:100%;padding:8px 12px;border:1.5px solid var(--line);border-radius:10px;background:#fff">
      </div>
    </div>
    ${body}
  `;

  container.querySelectorAll('[data-study-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopSpeakingTimer();
      currentTab = btn.dataset.studyTab;
      renderStudy(container, ctx);
    });
  });

  const searchEl = container.querySelector('#study-search');
  searchEl?.addEventListener('input', (e) => {
    searchTerm = e.target.value;
    renderStudy(container, ctx);
    const ref = container.querySelector('#study-search');
    if (ref) {
      ref.focus();
      ref.setSelectionRange(searchTerm.length, searchTerm.length);
    }
  });

  container.querySelectorAll('[data-speak-word]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = speakText(btn.dataset.speakWord, { lang: 'en-GB', rate: stateRate(ctx) });
      if (!res.ok) showToast(res.message);
    });
  });

  container.querySelectorAll('[data-sp-check]').forEach((chk) => {
    chk.addEventListener('change', () => {
      if (chk.checked) checkedSpeaking.add(chk.dataset.spCheck);
      else checkedSpeaking.delete(chk.dataset.spCheck);
    });
  });

  container.querySelectorAll('[data-speak-dur]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopSpeakingTimer();
      speakDurationSec = Number(btn.dataset.speakDur);
      const t = container.querySelector('#speak-timer');
      if (t) t.textContent = formatClock(speakDurationSec);
      container.querySelectorAll('[data-speak-dur]').forEach((b) => {
        b.className = Number(b.dataset.speakDur) === speakDurationSec ? 'primary' : 'outline';
      });
    });
  });

  container.querySelector('#speak-start')?.addEventListener('click', () => {
    stopSpeakingTimer();
    speakEnd = Date.now() + speakDurationSec * 1000;
    const update = () => {
      const el = container.querySelector('#speak-timer');
      if (!el) { stopSpeakingTimer(); return; }
      const rem = Math.max(0, Math.ceil((speakEnd - Date.now()) / 1000));
      el.textContent = formatClock(rem);
      el.classList.toggle('urgent', rem <= 10 && rem > 0);
      if (rem === 0) {
        stopSpeakingTimer();
        showToast(`Hết ${speakDurationSec} giây luyện nói!`);
      }
    };
    update();
    speakInterval = setInterval(update, 250);
  });

  container.querySelector('#speak-stop')?.addEventListener('click', () => {
    stopSpeakingTimer();
    const el = container.querySelector('#speak-timer');
    if (el) {
      el.textContent = formatClock(speakDurationSec);
      el.classList.remove('urgent');
    }
  });
}

function stateRate(ctx) {
  return Number(ctx.state.settings?.defaultAudioRate) || 0.95;
}
