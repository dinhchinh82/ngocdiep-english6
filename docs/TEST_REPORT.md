# Chíp English 6 — V2 Test Report

- **Date:** 2026-12-19
- **Branch:** `v2` (from baseline tag `v1-baseline` @ `56df6af`)
- **Environment:** macOS (Apple Silicon), Node `v23.10.0`, Google Chrome `159.0.8154.110` (headless CDP)
- **Subpath tested:** `http://127.0.0.1:<port>/ngocdiep-english6/` (server returns HTTP 404 outside `/ngocdiep-english6/`)

## 1. Automated Test Results

| Suite | Command | Result |
|---|---|---|
| Content validator | `node scripts/validate-content.mjs` | **PASS** — exit 0 (275 V1 + 29 V2 supp + 10 pending, 22 groups, 63 words, 8 assets SHA-256 matched) |
| Unit & integration tests | `node --test tests/unit/*.test.mjs` | **PASS** — 22/22 passed, 0 failed (incl. 100-seed generator) |
| Real-browser CDP E2E (workspace) | `node tests/e2e/run-e2e.mjs` | **PASS** — 14/14 assertions passed, 0 uncaught JS errors, 0 HTTP 404s |
| Pages artifact build & smoke test | `node scripts/build-pages-artifact.mjs && node tests/e2e/run-e2e.mjs --root dist-pages --smoke` | **PASS** — `dist-pages/` built (6 runtime entries, 0 dev/private files) and verified at `/ngocdiep-english6/` with 0 404s and 0 JS errors |

## 2. Acceptance Criteria Matrix (Spec §12)

| ID | Criterion | Status | Evidence |
|---|---|---|---|
| DATA-01 | Import V1 (275 IDs, 123/40/40/63/9, 8 media) | **PASS** | `validate-content.mjs`, `data-integrity.test.mjs` |
| DATA-02 | Answer validity, `e10-6` dual C/D, underlines | **PASS** | `e10-6` acceptedOptionIds = `[opt2, opt3]`; `<u>` intact |
| DATA-03 | Fixed Test 1 & 2 order + 8/6/12/8/6 blueprint | **PASS** | `validate-content.mjs`, `exam-generator.test.mjs` |
| DATA-04 | Ex.15-3 & Ex.17–18 excluded from graded pool | **PASS** | Stored in `data/questions/pending.json` (`examEligible: false`) |
| FIL-01 | AND across dims / OR within dim / `all` skips | **PASS** | `filters.test.mjs` |
| FIL-02 | Small/empty pool reduction notice, no duplicates | **PASS** | `filters.test.mjs` + Practice UI live preview |
| PRA-01 | Practice locks answer, shows explanation, mark/nav | **PASS** | `session-lifecycle.test.mjs` + E2E `PRA-01` |
| PRA-02 | Mini test hides answers before submit, changeable | **PASS** | Unified `session.js` mode checks |
| VOC-01 | Flashcard flip guard, EN/VI, SRS, typing/listen/match | **PASS** | `mastery.test.mjs` + E2E `VOC-01` |
| GRM-01 | 10 grammar topics, tags, explanations, stats | **PASS** | E2E `GRM-01` + `grammar.js` |
| LIST-01 | Same group keeps `<audio>` element, no overlap | **PASS** | E2E `LIST-01` (same DOM `<audio>` node across Q1→Q2) |
| LIST-02 | Exam listening hides transcript, `two-starts` persisted | **PASS** | `audio-controller.js` + E2E `EXAM-02` |
| READ-01 | Passages/notices/blanks/sign images intact | **PASS** | E2E `READ-01` (`img.complete && naturalWidth > 0`) |
| WRIT-01 | Reorder/typed/dictation grading; open not auto-scored | **PASS** | `grading.test.mjs` |
| EXAM-01 | Absolute deadline persists across reload; auto-submit | **PASS** | `session-lifecycle.test.mjs` + E2E `MIG-02` |
| EXAM-02 | No feedback/transcript in DOM before exam submit | **PASS** | E2E `EXAM-02` |
| EXAM-03 | 34/40=8.5, 40/40=10, 0/40=0, blank=0 | **PASS** | `grading.test.mjs` |
| EXAM-04 | 100 seeds valid; reproducible; shortage error | **PASS** | `exam-generator.test.mjs` + E2E `EXAM-04 (shortage)` |
| EXAM-05 | Submit cancel preserves state; double-click = 1 entry | **PASS** | E2E `EXAM-05` |
| REV-01 | Review all/wrong/unanswered, explanation, retry wrong | **PASS** | `result.js` + `review.js` |
| REV-02 | Spaced review rules; viewing history doesn't bump stats | **PASS** | `mastery.test.mjs` + E2E `REV-02` |
| MIG-01 | V1→V2 migration preserves raw V1 untouched | **PASS** | `migration-backup.test.mjs` + E2E `MIG-01` |
| MIG-02 | Expired V1 exam auto-submitted once, no timer reset | **PASS** | `migration-backup.test.mjs` + E2E `MIG-02` |
| STO-01 | Real localStorage persistence across reload | **PASS** | E2E `VOC-01`, `MIG-01`, `EXAM-05` |
| STO-02 | Export/import V1 & V2 JSON with preview & rollback | **PASS** | `migration-backup.test.mjs` + E2E `SEC-01 & STO-02` |
| UI-01 | 360/390/768/1280px zero horizontal overflow | **PASS** | E2E `UI-01` across all 9 routes |
| UI-02 | Keyboard shortcuts, focus management, ARIA, text+icon | **PASS** | `app.js`, `session.js`, `components.js` |
| SEC-01 | XSS sanitization, zero inline handlers, no secrets | **PASS** | Static audit (0 issues) + `migration-backup.test.mjs` + E2E `SEC-01` |
| DEP-01 | Static HTTP + subpath `/ngocdiep-english6/` + 0 404s | **PASS** | E2E `DEP-01` + `RUNTIME` (0 404s incl. favicon) |
| REG-01 | V1 baseline flows preserved | **PASS** | Fixed Test 1/2, Mixed V1, Practice, Study, History all working |

## 3. Known Limitations & Untested Environments

- **Physical mobile devices NOT tested:** Tested in headless Google Chrome with CDP viewport/mobile emulation (`360x800`, `390x844`, `768x1024`, `1280x800`). Real iOS Safari and Android Chrome (especially iOS audio playback & Web Speech API voices) should be verified after publishing to GitHub Pages.
- **Live GitHub Pages NOT yet deployed:** Changes are committed locally on branch `v2` and packaged into `dist-pages/`. Nothing has been pushed to `https://github.com/dinhchinh82/ngocdiep-english6` yet.
- **P2 features intentionally deferred:** Service worker / PWA offline cache, audio recording (`MediaRecorder`), AI feedback, and multi-device sync are outside V2 P0/P1 scope.
