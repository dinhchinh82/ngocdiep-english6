import { escapeHtml } from '../utils/sanitize.js';
import { exportBackupJson, exportParentCsv, inspectBackupPayload, applyBackupImport } from '../storage/backup.js';
import { V1_STORAGE_KEY } from '../storage/migration.js';
import { openConfirmModal, triggerDownload, showToast } from './components.js';

let pendingImport = null;
let importError = null;

export function renderSettings(container, ctx) {
  const { state, bank, clock, repo } = ctx;
  const s = state.settings || {};
  const hasV1 = repo.hasV1Backup();

  container.innerHTML = `
    <h1>Cài đặt &amp; Sao lưu dữ liệu</h1>
    <p class="muted">Mọi cài đặt và tiến độ chỉ lưu cục bộ trên trình duyệt này. Không gửi bất kỳ dữ liệu nào lên máy chủ.</p>

    <div class="card mb-2">
      <h2>Tùy chọn học tập</h2>
      <form id="settings-form">
        <div class="controls">
          <label class="field">Tên hiển thị (lưu trên máy)
            <input type="text" id="set-name" maxlength="40" value="${escapeHtml(s.displayName || 'Chíp')}">
          </label>
          <label class="field">Tốc độ nghe mặc định (luyện tập)
            <select id="set-rate">
              ${[0.75, 1, 1.25].map((r) => `<option value="${r}" ${Number(s.defaultAudioRate || 1) === r ? 'selected' : ''}>${r}x</option>`).join('')}
            </select>
          </label>
          <label class="field">Chính sách nghe mặc định khi sinh đề
            <select id="set-policy">
              <option value="unlimited" ${s.defaultExamAudioPolicy !== 'two-starts' ? 'selected' : ''}>Không giới hạn</option>
              <option value="two-starts" ${s.defaultExamAudioPolicy === 'two-starts' ? 'selected' : ''}>Tối đa 2 lượt bắt đầu / đoạn</option>
            </select>
          </label>
        </div>
        <label class="checkbox-label mt-1">
          <input type="checkbox" id="set-tts" ${s.enableTts !== false ? 'checked' : ''}>
          <span>Bật nút đọc phát âm từ vựng (Web Speech API)</span>
        </label>
        <div class="row mt-2">
          <button type="submit" class="primary">Lưu cài đặt</button>
        </div>
      </form>
    </div>

    <div class="card mb-2">
      <h2>Sao lưu &amp; Khôi phục (hỗ trợ cả V1 và V2 JSON)</h2>
      <p class="muted">Dùng chức năng này khi đổi thiết bị hoặc chuyển từ <code>file://</code> sang GitHub Pages.</p>
      <div class="row mt-1 mb-2">
        <button type="button" class="primary" id="set-export-json">Tải sao lưu JSON (V2)</button>
        <button type="button" class="outline" id="set-export-csv">Tải báo cáo CSV phụ huynh</button>
      </div>

      <label class="field">Chọn file JSON sao lưu (.json, tối đa 5 MB)
        <input type="file" id="import-file" accept=".json,application/json" style="min-height:44px;padding:8px 0">
      </label>

      <label class="field mt-1">Hoặc dán nội dung JSON trực tiếp:
        <textarea id="import-paste" placeholder='{"schemaVersion":2,...}'></textarea>
      </label>
      <div class="row mt-1">
        <button type="button" class="outline" id="import-preview-btn">Kiểm tra &amp; Xem trước dữ liệu</button>
      </div>

      ${importError ? `<div class="banner red mt-2" id="import-error">${escapeHtml(importError)}</div>` : ''}
      ${pendingImport ? `
        <div class="banner green mt-2" id="import-preview-box">
          <strong>✓ File hợp lệ (định dạng ${escapeHtml(pendingImport.format.toUpperCase())})</strong>
          <ul class="mt-1 mb-1">
            <li>Lịch sử bài làm: <strong>${pendingImport.preview.historyCount}</strong> lượt</li>
            <li>Câu đã làm: <strong>${pendingImport.preview.seenCount}</strong> · Câu cần ôn: <strong>${pendingImport.preview.wrongCount}</strong></li>
            <li>Từ vựng có tiến độ: <strong>${pendingImport.preview.wordCount}</strong></li>
            ${pendingImport.preview.hasActiveSession ? '<li>Có 1 bài đang làm dang dở</li>' : ''}
            ${pendingImport.preview.autoSubmitted ? '<li>Bài thi hết hạn trong bản sao lưu đã được chấm tự động 1 lần</li>' : ''}
          </ul>
          ${pendingImport.warnings?.length ? `<p class="muted">Lưu ý: ${pendingImport.warnings.map(escapeHtml).join(' ')}</p>` : ''}
          <div class="row mt-1">
            <button type="button" class="primary" id="import-apply-replace">Thay thế toàn bộ (Khuyến nghị)</button>
            <button type="button" class="outline" id="import-apply-merge">Gộp thêm vào hiện tại</button>
            <button type="button" class="outline" id="import-cancel">Hủy</button>
          </div>
        </div>
      ` : ''}
    </div>

    <div class="card mb-2">
      <h2>Trạng thái dữ liệu &amp; Rollback V1</h2>
      <p>
        Phiên bản schema hiện tại: <strong>V${state.schemaVersion}</strong> · Phiên bản học liệu: <strong>${escapeHtml(bank.contentVersion)}</strong><br>
        Bản sao lưu gốc V1 (<code>${V1_STORAGE_KEY}</code>): <strong>${hasV1 ? 'Đang được giữ nguyên vẹn (có thể rollback)' : 'Không có dữ liệu V1 trên trình duyệt này'}</strong>
      </p>
      ${hasV1 ? '<button type="button" class="outline small-btn mt-1" id="export-raw-v1">Tải bản raw V1 JSON</button>' : ''}
    </div>

    <div class="card">
      <h2 class="badtext">Xóa tiến độ V2</h2>
      <p class="muted">Thao tác này chỉ xóa dữ liệu V2 trên trình duyệt hiện tại. Bản gốc V1 (nếu có) vẫn được giữ nguyên trừ khi bạn chọn xóa kèm.</p>
      <div class="row mt-1">
        <button type="button" class="danger" id="clear-v2-btn">Xóa tiến độ V2…</button>
      </div>
    </div>
  `;

  container.querySelector('#settings-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const displayName = (container.querySelector('#set-name')?.value || '').trim().slice(0, 40) || 'Chíp';
    const defaultAudioRate = Number(container.querySelector('#set-rate')?.value) || 1;
    const defaultExamAudioPolicy = container.querySelector('#set-policy')?.value === 'two-starts' ? 'two-starts' : 'unlimited';
    const enableTts = Boolean(container.querySelector('#set-tts')?.checked);
    ctx.updateState((st) => ({
      ...st,
      settings: { displayName, defaultAudioRate, defaultExamAudioPolicy, enableTts },
    }));
    showToast('Đã lưu cài đặt.');
  });

  container.querySelector('#set-export-json')?.addEventListener('click', () => {
    triggerDownload(exportBackupJson(state, bank, clock), `chip-english-progress-v2-${new Date().toISOString().slice(0, 10)}.json`);
    showToast('Đã tải xuống file sao lưu JSON V2.');
  });

  container.querySelector('#set-export-csv')?.addEventListener('click', () => {
    triggerDownload(exportParentCsv(state), `chip-english-bao-cao-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8');
    showToast('Đã tải xuống báo cáo CSV.');
  });

  container.querySelector('#export-raw-v1')?.addEventListener('click', () => {
    const raw = repo.getV1Raw();
    if (raw) triggerDownload(raw, 'chip-english-v1-raw-backup.json');
  });

  const handleInspect = (rawText) => {
    const res = inspectBackupPayload(rawText, bank, clock);
    if (!res.ok) {
      pendingImport = null;
      importError = res.error;
    } else {
      importError = null;
      pendingImport = res;
    }
    renderSettings(container, ctx);
  };

  container.querySelector('#import-file')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      importError = 'File vượt quá giới hạn 5 MB.';
      pendingImport = null;
      renderSettings(container, ctx);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => handleInspect(String(reader.result || ''));
    reader.onerror = () => { importError = 'Không đọc được file.'; renderSettings(container, ctx); };
    reader.readAsText(file, 'utf-8');
  });

  container.querySelector('#import-preview-btn')?.addEventListener('click', () => {
    handleInspect(container.querySelector('#import-paste')?.value || '');
  });

  container.querySelector('#import-cancel')?.addEventListener('click', () => {
    pendingImport = null;
    importError = null;
    renderSettings(container, ctx);
  });

  const applyImport = async (mode) => {
    if (!pendingImport) return;
    const ok = await openConfirmModal({
      title: mode === 'replace' ? 'Thay thế toàn bộ tiến độ?' : 'Gộp thêm dữ liệu sao lưu?',
      message: 'Hệ thống sẽ tự động lưu một bản sao lưu rollback trước khi ghi dữ liệu mới.',
      confirmText: mode === 'replace' ? 'Thay thế' : 'Gộp dữ liệu',
    });
    if (!ok) return;
    repo.savePreImportBackup(state);
    const nextState = applyBackupImport(state, pendingImport, mode);
    ctx.setState(nextState);
    pendingImport = null;
    importError = null;
    showToast('Đã nhập dữ liệu sao lưu thành công!');
    renderSettings(container, ctx);
  };

  container.querySelector('#import-apply-replace')?.addEventListener('click', () => applyImport('replace'));
  container.querySelector('#import-apply-merge')?.addEventListener('click', () => applyImport('merge'));

  container.querySelector('#clear-v2-btn')?.addEventListener('click', async () => {
    const ok = await openConfirmModal({
      title: 'Xóa toàn bộ tiến độ V2?',
      message: 'Mọi lịch sử, câu sai, tiến độ từ vựng và bài đang làm V2 trên trình duyệt này sẽ bị xóa. <strong>Nên tải file sao lưu JSON trước.</strong>',
      confirmText: 'Xóa tiến độ V2',
      danger: true,
    });
    if (!ok) return;
    const { state: cleared } = repo.clearV2(bank.contentVersion, false);
    ctx.setState(cleared);
    ctx.lastResult = null;
    showToast('Đã xóa tiến độ V2.');
    renderSettings(container, ctx);
  });
}
