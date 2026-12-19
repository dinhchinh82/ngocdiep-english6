import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBankFromDisk, createMemoryStorage, createFakeClock } from '../fixtures/load-bank.mjs';
import { V1_STORAGE_KEY, V2_STORAGE_KEY, createEmptyStateV2, migrateV1State } from '../../src/storage/migration.js';
import { createStorageRepository } from '../../src/storage/repository.js';
import { exportBackupJson, inspectBackupPayload, applyBackupImport } from '../../src/storage/backup.js';
import { sanitizeHtml, isSafeUrl } from '../../src/utils/sanitize.js';

const bank = loadBankFromDisk();

test('MIG-01: migrates V1 history, seen, wrong, active session while keeping raw V1 untouched', () => {
  const clock = createFakeClock(1790001000000);
  const v1Payload = {
    history: [{
      title: 'Practice Test 1',
      mode: 'exam',
      ids: ['t1-1', 't1-2', 't1-3', 't1-4'],
      answers: { 't1-1': 1, 't1-2': 2 },
      marks: { 't1-3': true },
      started: 1790000000000,
      deadline: 1790003600000,
      correct: 2,
      missing: 2,
      score: 5,
      date: 1790000500000,
      seconds: 500,
      breakdown: { listening: { correct: 2, total: 4 } },
    }],
    wrong: { 'e3-1': true, 'e10-6': true },
    seen: { 'e3-1': true, 'e10-6': true, 't1-1': true },
    session: {
      title: 'Ex. 3 · Từ vựng & ngữ pháp',
      mode: 'practice',
      ids: ['e3-1', 'e3-2', 'e3-3'],
      answers: { 'e3-1': 1 },
      marks: { 'e3-2': true },
      index: 1,
      started: 1790000900000,
      deadline: null,
    },
  };
  const rawV1 = JSON.stringify(v1Payload);
  const storage = createMemoryStorage({ [V1_STORAGE_KEY]: rawV1 });
  const repo = createStorageRepository({ storage, clock, enableBroadcast: false });

  const loaded = repo.loadOrMigrate(bank);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.migrated, true);
  assert.equal(loaded.state.schemaVersion, 2);
  assert.deepEqual(loaded.state.legacySeenIds.sort(), ['e10-6', 'e3-1', 't1-1']);
  assert.deepEqual(loaded.state.legacyWrongIds.sort(), ['e10-6', 'e3-1']);
  assert.equal(loaded.state.history.length, 1);
  assert.equal(loaded.state.history[0].responses['t1-1'], 't1-1:opt1');
  assert.equal(loaded.state.activeSession.responses['e3-1'], 'e3-1:opt1');
  assert.deepEqual(loaded.state.activeSession.marks, ['e3-2']);
  assert.equal(loaded.state.activeSession.cursor, 1);

  // V1 key is strictly preserved byte-for-byte
  assert.equal(storage.getItem(V1_STORAGE_KEY), rawV1);
  assert.ok(storage.getItem(V2_STORAGE_KEY));
});

test('MIG-02: expired active exam from V1 is auto-submitted ONCE without resetting timer', () => {
  const clock = createFakeClock(1790005000000);
  const v1Payload = {
    history: [],
    wrong: {},
    seen: {},
    session: {
      title: 'Practice Test 2',
      mode: 'exam',
      ids: bank.examsById['fixed-test-2'].orderedQuestionIds,
      answers: { 't2-1': 2, 't2-2': 0 }, // both correct
      marks: {},
      index: 2,
      started: 1790000000000,
      deadline: 1790003600000, // expired (now is 1790005000000)
    },
  };
  const mig = migrateV1State(JSON.stringify(v1Payload), bank, clock);
  assert.equal(mig.ok, true);
  assert.equal(mig.state.activeSession, null);
  assert.equal(mig.state.history.length, 1);
  assert.ok(mig.autoSubmittedResult);
  assert.equal(mig.autoSubmittedResult.autoSubmitted, true);
  assert.equal(mig.autoSubmittedResult.correct, 2);
  assert.equal(mig.autoSubmittedResult.score, 0.5);
  assert.equal(mig.autoSubmittedResult.seconds, 3600);
});

test('MIG-01 / corrupt JSON: gracefully reports error without destroying V1 data', () => {
  const bad = '{not valid json';
  const res = migrateV1State(bad, bank);
  assert.equal(res.ok, false);
  assert.equal(res.rawBackup, bad);
});

test('STO-02 & SEC-01: backup export/import supports V1 & V2 and sanitizes XSS payloads', () => {
  const clock = createFakeClock(1790000000000);
  const st = createEmptyStateV2();
  st.settings.displayName = 'Chíp';
  const exported = exportBackupJson(st, bank, clock);
  const inspected = inspectBackupPayload(exported, bank, clock);
  assert.equal(inspected.ok, true);
  assert.equal(inspected.format, 'v2');

  // Malicious XSS payload
  const evil = JSON.stringify({
    schemaVersion: 2,
    state: {
      settings: { displayName: '<script>window.__xss=1</script><img src=x onerror="window.__xss=2">Chíp' },
      history: [{
        sessionId: 'evil-1',
        mode: 'exam',
        title: '<script>alert(1)</script>Test',
        items: [{ questionId: 't1-1' }],
        responses: { 't1-1': 't1-1:opt1' },
        score: 99,
      }],
    },
  });
  const evilInspected = inspectBackupPayload(evil, bank, clock);
  assert.equal(evilInspected.ok, true);
  assert.equal(evilInspected.normalizedState.settings.displayName.includes('<script'), false);
  assert.equal(evilInspected.normalizedState.settings.displayName.includes('onerror'), false);
  assert.equal(evilInspected.normalizedState.history[0].title, 'Test');
  assert.equal(evilInspected.normalizedState.history[0].score, 10); // clamped <= 10

  const merged = applyBackupImport(st, evilInspected, 'merge');
  assert.equal(merged.history.length, 1);

  // Direct sanitizer assertions
  assert.equal(sanitizeHtml('m<u>o</u>ther<script>alert(1)</script><img src=x onerror=alert(2)>'), 'm<u>o</u>ther');
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('./assets/audio/t1-1.mp3'), true);
});
