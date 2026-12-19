# Changelog — Chíp English 6

## [2.0.0] — 2026-12-19

### Added
- **Data architecture & QC pipeline:** Extracted V1 embedded data into versioned JSON (`data/`) and real binary media files (`assets/signs/`, `assets/audio/`). Added `scripts/migrate-v1.mjs`, `scripts/validate-content.mjs`, and `scripts/build-pages-artifact.mjs`.
- **29 reviewed V2 supplemental practice items** (`examEligible: false`): 6 sentence reorder, 6 typed short sentences, 3 open self-assessment writing prompts with rubrics, 10 grammar fill-in-the-blank, and 4 listening dictation exercises grounded in reference PDFs.
- **Pending quarantine:** Separated Ex.15-3 (unclear scan) and Ex.17–18 (missing school audio) into `data/questions/pending.json` so they never enter graded pools.
- **Unit 1–6 Hub (`#/units`, `#/unit/:id`):** Learn, Practice (available skills only), Review, Mini test, and Speaking tabs, plus cross-cutting theme chips.
- **Vocabulary & Flashcards (`#/vocab`):** 63 enriched words (POS, IPA, EN/VI examples), flip guard before rating, EN↔VI direction toggle, spaced repetition (`Again / Hard / Good / Easy`), TTS listen button, MCQ EN→VI, VI→EN, Spelling, Fill-in-sentence, Listen-and-choose, and Matching board.
- **10 Grammar Topics (`#/grammar`):** Structured formulas, bilingual examples, common traps, MCQ + fill drill, topic mini tests, and weak-topic highlighting (`< 70%`, ≥ 5 attempts).
- **Listening & Dictation (`#/listening`):** Persistent audio controller (no reset/overlap across same group), 0.75x/1x/1.25x practice speed, optional `two-starts` exam audio limit persisted across reloads, synthetic-voice disclosure, and word-diff dictation.
- **Exam Center & Blueprint Generator (`#/exam`):** Preserved Fixed Test 1/2 and V1 Mixed Exam; added seedable Blueprint Generator (8/6/12/8/6 = 40q) with atomic group packing and honest shortage reporting; added custom Mini Tests.
- **Unified Session Engine & Spaced Review (`#/session`, `#/review`, `#/result`):** Absolute deadline timer, idempotent submission, keyboard shortcuts, split-pane passages, mobile-collapsible palette, and `needsReview` spaced queue.
- **Progress, Parent Report & Settings (`#/progress`, `#/settings`):** Unique seen/attempts/accuracy KPIs, exam score trend chart, CSV/JSON export, validated V1/V2 JSON import preview (Replace/Merge + pre-import rollback), and double-confirmed reset.
- **Safe HTML sanitization & subpath hosting:** Allowlist sanitizer, zero inline event handlers, inline SVG favicon, hash routing, and strictly relative `./` paths for `/ngocdiep-english6/`.
- **Automated testing:** 22 unit/integration tests (incl. 100-seed generator) and real headless Chrome CDP E2E runner covering migration, exam privacy/lifecycle, audio persistence, XSS defense, and 360/390/768/1280px responsiveness.

### Preserved from V1
- All 275 original V1 question IDs, options, underlines (`<u>`), accepted answers (including `e10-6` dual `is going` / `are going`), 22 context/audio groups, 4 PNG signs, 4 MP3 recordings, and read-only `localStorage["chip-english6-v1"]` for rollback.
- Untouched V1 source saved at `baseline/v1-index.html` and Git tag `v1-baseline`.
