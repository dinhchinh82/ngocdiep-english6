# Chíp English 6 — Baseline Audit (Milestone 0)

- **Audit date:** 2026-12-19
- **Baseline branch/tag:** `main` @ `v1-baseline` (`56df6af`)
- **Working branch:** `v2`
- **Target GitHub remote:** `https://github.com/dinhchinh82/ngocdiep-english6.git` (subpath `/ngocdiep-english6/`)
- **Rollback source copy:** `baseline/v1-index.html` (byte-identical to V1 `index.html`)

## 1. Checksum Verification

| File | Bytes | SHA-256 | Match `BASELINE_MANIFEST.json` |
|---|---:|---|---|
| `index.html` | 972,821 | `0ba8128384a385f7d926b57fe4669f01ae53b2aebddde1ff07576f155d6776ae` | Yes |
| `references/` | — | Ignored via `.gitignore` (not committed) | Yes |

## 2. Verified V1 Question Bank

Embedded in `<script id="data" type="application/json">` inside `index.html`.

- **Total graded questions:** `275` (unique IDs)
- **By source:**
  - `school`: `123` (`e1-1` … `e20-6`)
  - `test1`: `40` (`t1-1` … `t1-40`)
  - `test2`: `40` (`t2-1` … `t2-40`)
  - `vocab`: `63` (`v1-1` … `v6-11`)
  - `extra`: `9` (`g1` … `g9`)
- **By category (skill):**
  - `listening`: `16`
  - `phonetics`: `42`
  - `grammar`: `58`
  - `reading`: `72`
  - `writing`: `24`
  - `vocabulary`: `63`
- **Exercise breakdown (school):**
  - Ex.1: 15, Ex.2: 15, Ex.3: 25, Ex.4: 4, Ex.5: 4, Ex.6: 6, Ex.7: 6, Ex.8: 5, Ex.9: 6, Ex.10: 6, Ex.11: 2, Ex.12: 2, Ex.13: 4, Ex.14: 4, Ex.15: 3, Ex.16: 4, Ex.19: 6, Ex.20: 6.
- **Exam blueprints (`test1` & `test2`):**
  - Both strictly follow `listening (8) → phonetics (6) → grammar (12) → reading (8) → writing (6) = 40 questions`, 60 minutes, 0.25 pts/question, max 10.0.
- **Options & formatting:**
  - 262 questions with 4 options (MCQ), 13 questions with 2 options (True/False).
  - HTML tags used inside questions/options/contexts: `<u>`, `<br>`, `<b>` (study uses `<b>`, `<br>`).
- **Context/audio groups:** `22` distinct groups (`e4`–`e14`, `e16-2..4`, `t1-l1/l2/r1/r2`, `t2-l1/l2/r1/r2`).
- **Study & supporting data:** `22` study items, `6` vocab units (`10 + 10 + 10 + 10 + 12 + 11 = 63` words), `11` topic tags (`1..10` grammar + `11` vocabulary & dialogue).
- **Embedded assets:** 4 PNG images (`sign1.png`, `sign2.png`, `sign4.png`, `hours.png`) and 4 MP3 files (`t1-1.mp3`, `t1-2.mp3`, `t2-1.mp3`, `t2-2.mp3`).

## 3. Confirmed Source Exceptions & Constraints (from `references/`)

1. **Ex.15 Q3 (Sign 3):** Image is unreadable in the original scan. Stored in `data/questions/pending.json` (`status: "needs_source"`, `examEligible: false`) — excluded from graded pool.
2. **Ex.17 (4 items, Mi's Tet holiday) & Ex.18 (5 items, Duy's new school):** Missing official school audio/transcript. Stored in `pending.json` (`status: "needs_source"`, `examEligible: false`) — excluded from graded pool.
3. **`e10-6` (Tet holiday cloze Q6):** Accepts BOTH index `2` (`is going`) and index `3` (`are going`) due to collective-noun usage of *my family* in British English. V2 preserves both in `acceptedOptionIds: ["e10-6:opt2", "e10-6:opt3"]`.
4. **Reference keys disclaimer:** All answers for school exercises and mock tests are reference answers (not official school answer keys). Listening MP3s use synthetic English voice based on mock test transcripts.
5. **V1 localStorage:** Key `chip-english6-v1` contains `{ history, wrong, seen, session }`. Must remain strictly read-only after migration to `chip-english6-v2` for rollback safety.

## 4. Key Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Losing V1 progress or active exam timer on upgrade | Read-only migration from `chip-english6-v1` to `chip-english6-v2`; atomic write + read-back check; expired exams auto-submitted once without resetting deadline. |
| Broken asset/fetch paths on GitHub Pages subpath (`/ngocdiep-english6/`) | Use strictly relative `./` paths everywhere; hash routing (`#/...`); E2E suite serves app strictly under `/ngocdiep-english6/` returning 404 outside it. |
| Breaking reading/listening context when shuffling or generating exams | Atomic `ContentGroup` selection in `exam-generator.js`; option order shuffled via stable option IDs; `<u>` tags preserved verbatim. |
| Double-submit race or duplicate history records | Idempotent `submitSession` keyed by `sessionId` + `submittedSessionIds`; multi-tab sync via `storage` event and `BroadcastChannel`. |
| XSS via untrusted backup JSON import or HTML fields | Strict allowlist sanitizer (`src/utils/sanitize.js`), no inline event handlers with dynamic content, strict backup size/schema validation before import preview. |
| Accidental publishing of `references/` or learner data | `.gitignore` ignores `references/`, `dist-pages/`, `chip-english-progress*.json`; `scripts/build-pages-artifact.mjs` copies only runtime files. |

## 5. V2 Execution Plan

- **Milestone 0:** Baseline snapshot, Git setup, `BASELINE_AUDIT.md`. (Done)
- **Milestone 1 (P0):** Extraction script (`migrate-v1.mjs`), validator (`validate-content.mjs`), V2 JSON bank + real binary assets, pure domain/storage/media engines, unit tests (`DATA`, `FIL`, `EXAM`, `REV`, `MIG`, `SEC`).
- **Milestone 2 (P1 Learning):** V2 responsive UI shell, router, Home, Units 1–6 Hub, Study Handbook, Vocab Flashcards & 6 interactive modes, Grammar 10-topic drill, Listening groups + dictation, multi-filter Practice.
- **Milestone 3 (P1 Exams & Progress):** Fixed/Mixed/Blueprint Generator Exam Center, unified Session Player (exam privacy, audio continuity, reorder/fill/self-assess, absolute timer), Result, Spaced Review, Progress/Parent Report, Settings & Backup/Restore.
- **Milestone 4 (QA & Release):** Real headless Chrome CDP E2E tests under `/ngocdiep-english6/` across 360/390/768/1280px, `dist-pages/` static Pages build + smoke test, `README.md`, `docs/CONTENT_GUIDE.md`, `docs/TEST_REPORT.md`, `CHANGELOG.md`.
