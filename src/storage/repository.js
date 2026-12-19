/**
 * Local storage adapter with read-back verification, quota handling,
 * read-only V1 detection, and multi-tab sync (`storage` + `BroadcastChannel`).
 */

import { V1_STORAGE_KEY, V2_STORAGE_KEY, V2_PREIMPORT_BACKUP_KEY, createEmptyStateV2, migrateV1State } from './migration.js';
import { defaultClock } from '../utils/time.js';

export function createStorageRepository(options = {}) {
  const storage = options.storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  const clock = options.clock ?? defaultClock;
  const listeners = new Set();
  const tabId = `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  let channel = null;
  if (typeof BroadcastChannel !== 'undefined' && options.enableBroadcast !== false) {
    try {
      channel = new BroadcastChannel('chip-english6-sync');
      channel.onmessage = (ev) => {
        if (ev?.data?.tabId === tabId) return;
        for (const fn of listeners) fn({ type: 'remote-update', payload: ev.data });
      };
    } catch {
      channel = null;
    }
  }

  if (typeof window !== 'undefined' && options.enableBroadcast !== false) {
    window.addEventListener('storage', (ev) => {
      if (ev.key === V2_STORAGE_KEY && ev.newValue) {
        for (const fn of listeners) fn({ type: 'storage-event' });
      }
    });
  }

  const safeGet = (key) => {
    try {
      return storage ? storage.getItem(key) : null;
    } catch {
      return null;
    }
  };

  const safeSet = (key, value) => {
    if (!storage) return { ok: false, error: 'Storage không khả dụng.' };
    try {
      storage.setItem(key, value);
      return { ok: true };
    } catch (err) {
      const isQuota = err?.name === 'QuotaExceededError' || err?.code === 22;
      return {
        ok: false,
        quotaExceeded: isQuota,
        error: isQuota
          ? 'Bộ nhớ trình duyệt đã đầy. Hãy xuất file sao lưu JSON trước khi xóa bớt lịch sử cũ.'
          : 'Không thể lưu tiến độ trên trình duyệt này.',
      };
    }
  };

  function save(state) {
    const serialized = JSON.stringify(state);
    const res = safeSet(V2_STORAGE_KEY, serialized);
    if (res.ok && channel) {
      try {
        channel.postMessage({ tabId, updatedAt: clock.now(), sessionId: state.activeSession?.sessionId || null });
      } catch {
        // Ignore broadcast errors
      }
    }
    return res;
  }

  function savePreImportBackup(state) {
    try {
      return safeSet(V2_PREIMPORT_BACKUP_KEY, JSON.stringify({ backedUpAt: clock.now(), state }));
    } catch {
      return { ok: false };
    }
  }

  function loadOrMigrate(bank) {
    const rawV2 = safeGet(V2_STORAGE_KEY);
    if (rawV2) {
      try {
        const parsed = JSON.parse(rawV2);
        if (parsed && parsed.schemaVersion === 2) {
          return {
            ok: true,
            state: normalizeStateShape(parsed, bank.contentVersion),
            migrated: false,
            warnings: [],
          };
        }
      } catch (err) {
        return {
          ok: false,
          corruptKey: V2_STORAGE_KEY,
          rawBackup: rawV2,
          error: `Dữ liệu V2 bị lỗi định dạng JSON: ${err.message}`,
          state: createEmptyStateV2(bank.contentVersion),
          migrated: false,
          warnings: [],
        };
      }
    }

    // Check V1 key for automatic one-time migration (V1 stays strictly untouched!)
    const rawV1 = safeGet(V1_STORAGE_KEY);
    if (rawV1) {
      const mig = migrateV1State(rawV1, bank, clock);
      if (!mig.ok) {
        return {
          ok: false,
          corruptKey: V1_STORAGE_KEY,
          rawBackup: mig.rawBackup,
          error: mig.error,
          state: createEmptyStateV2(bank.contentVersion),
          migrated: false,
          warnings: [],
        };
      }
      const writeRes = save(mig.state);
      if (!writeRes.ok) {
        return {
          ok: false,
          error: writeRes.error,
          state: mig.state,
          migrated: false,
          warnings: mig.warnings,
        };
      }
      // Read-back verification
      const readBack = safeGet(V2_STORAGE_KEY);
      let verified = false;
      try {
        verified = readBack && JSON.parse(readBack)?.schemaVersion === 2;
      } catch {
        verified = false;
      }
      if (!verified) {
        return {
          ok: false,
          error: 'Không thể xác minh dữ liệu sau khi chuyển đổi V1 → V2.',
          state: mig.state,
          migrated: false,
          warnings: mig.warnings,
        };
      }
      return {
        ok: true,
        state: mig.state,
        migrated: true,
        autoSubmittedResult: mig.autoSubmittedResult,
        warnings: mig.warnings,
      };
    }

    return {
      ok: true,
      state: createEmptyStateV2(bank.contentVersion),
      migrated: false,
      warnings: [],
    };
  }

  function hasV1Backup() {
    return Boolean(safeGet(V1_STORAGE_KEY));
  }

  function getV1Raw() {
    return safeGet(V1_STORAGE_KEY);
  }

  function clearV2(contentVersion = '2.0.0', alsoClearV1 = false) {
    const empty = createEmptyStateV2(contentVersion);
    const res = save(empty);
    if (alsoClearV1 && storage) {
      try { storage.removeItem(V1_STORAGE_KEY); } catch { /* ignore */ }
    }
    return { res, state: empty };
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function destroy() {
    listeners.clear();
    if (channel) {
      try { channel.close(); } catch { /* ignore */ }
      channel = null;
    }
  }

  return {
    save,
    savePreImportBackup,
    loadOrMigrate,
    hasV1Backup,
    getV1Raw,
    clearV2,
    subscribe,
    destroy,
    readRawV2: () => safeGet(V2_STORAGE_KEY),
  };
}

function normalizeStateShape(raw, contentVersion) {
  const base = createEmptyStateV2(contentVersion);
  return {
    ...base,
    ...raw,
    settings: { ...base.settings, ...(raw.settings || {}) },
    history: Array.isArray(raw.history) ? raw.history : [],
    questionStats: raw.questionStats && typeof raw.questionStats === 'object' ? raw.questionStats : {},
    wordStats: raw.wordStats && typeof raw.wordStats === 'object' ? raw.wordStats : {},
    legacySeenIds: Array.isArray(raw.legacySeenIds) ? raw.legacySeenIds : [],
    legacyWrongIds: Array.isArray(raw.legacyWrongIds) ? raw.legacyWrongIds : [],
    submittedSessionIds: Array.isArray(raw.submittedSessionIds) ? raw.submittedSessionIds : [],
  };
}
