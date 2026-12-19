/**
 * Builds a clean static artifact in `dist-pages/` ready for GitHub Pages deployment.
 * Strictly excludes `references/`, `baseline/`, `tests/`, `docs/`, `scripts/`, and user backups.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'dist-pages');

const RUNTIME_ENTRIES = [
  'index.html',
  '.nojekyll',
  'README.md',
  'src',
  'data',
  'assets',
];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const entry of RUNTIME_ENTRIES) {
  const src = path.join(ROOT, entry);
  const dst = path.join(OUT, entry);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required runtime entry: ${entry}`);
  }
  fs.cpSync(src, dst, { recursive: true });
}

// Verify forbidden dev/private folders are absent
for (const forbidden of ['references', 'baseline', 'tests', 'docs', 'scripts', '.git']) {
  if (fs.existsSync(path.join(OUT, forbidden))) {
    throw new Error(`Forbidden entry leaked into dist-pages/: ${forbidden}`);
  }
}

console.log('Built clean static artifact at dist-pages/ with:', RUNTIME_ENTRIES.join(', '));
