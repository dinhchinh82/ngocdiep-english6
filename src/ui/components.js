/**
 * Shared accessible UI helpers: toast, confirmation modal, safe HTML helpers, download trigger.
 */

import { escapeHtml, sanitizeHtml } from '../utils/sanitize.js';

let toastTimer = null;

export function showToast(message, durationMs = 2800) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = String(message || '');
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), durationMs);
}

/**
 * Accessible custom confirmation modal (avoids blocking native confirm() issues).
 * Resolves true on confirm, false on cancel/Escape.
 */
export function openConfirmModal({
  title = 'Xác nhận',
  message = '',
  confirmText = 'Đồng ý',
  cancelText = 'Hủy',
  danger = false,
} = {}) {
  const root = document.getElementById('modal-root');
  if (!root) return Promise.resolve(false);

  return new Promise((resolve) => {
    const prevFocus = document.activeElement;
    root.innerHTML = `
      <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-box">
          <h2 id="modal-title">${escapeHtml(title)}</h2>
          <p class="muted">${sanitizeHtml(message)}</p>
          <div class="row mt-2" style="justify-content:flex-end">
            <button type="button" class="outline" data-modal-cancel>${escapeHtml(cancelText)}</button>
            <button type="button" class="${danger ? 'danger' : 'primary'}" data-modal-ok>${escapeHtml(confirmText)}</button>
          </div>
        </div>
      </div>
    `;

    const cleanup = (result) => {
      document.removeEventListener('keydown', onKey);
      root.innerHTML = '';
      if (prevFocus && typeof prevFocus.focus === 'function') {
        try { prevFocus.focus(); } catch { /* ignore */ }
      }
      resolve(result);
    };

    const onKey = (e) => {
      if (e.key === 'Escape') cleanup(false);
    };

    root.querySelector('[data-modal-cancel]')?.addEventListener('click', () => cleanup(false));
    root.querySelector('[data-modal-ok]')?.addEventListener('click', () => cleanup(true));
    root.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) cleanup(false);
    });
    document.addEventListener('keydown', onKey);
    root.querySelector('[data-modal-ok]')?.focus();
  });
}

export function triggerDownload(content, filename, mimeType = 'application/json;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function renderEmptyState(title, desc, ctaHref = '#/home', ctaLabel = 'Về trang chủ') {
  return `
    <div class="card">
      <h2>${escapeHtml(title)}</h2>
      <p class="muted">${escapeHtml(desc)}</p>
      <div class="row mt-2">
        <a class="btn primary" href="${escapeHtml(ctaHref)}">${escapeHtml(ctaLabel)}</a>
      </div>
    </div>
  `;
}

export function renderAccuracyBadge(accuracy) {
  if (accuracy === null || accuracy === undefined) {
    return '<span class="badge">Chưa có mẫu</span>';
  }
  if (accuracy >= 80) return `<span class="badge green">✓ ${accuracy}%</span>`;
  if (accuracy >= 60) return `<span class="badge amber">! ${accuracy}%</span>`;
  return `<span class="badge red">⚠ ${accuracy}%</span>`;
}
