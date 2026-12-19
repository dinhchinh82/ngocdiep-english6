/**
 * Text normalization for typed answers, spelling, and dictation comparison.
 * Preserves Vietnamese diacritics (never strips accents).
 */

export function normalizeAnswer(value, mode = 'casefold-trim') {
  let s = String(value ?? '').normalize('NFC').replace(/\u00a0/g, ' ').trim();
  // Collapse internal whitespace
  s = s.replace(/\s+/g, ' ');
  if (mode === 'exact') {
    return s;
  }
  // Normalize smart quotes/apostrophes
  s = s.replace(/[\u2018\u2019\u02bc]/g, "'").replace(/[\u201c\u201d]/g, '"');
  if (mode === 'casefold-trim') {
    return s.toLowerCase();
  }
  if (mode === 'sentence-basic') {
    return s
      .toLowerCase()
      .replace(/[.!?]+$/g, '')
      .replace(/\s+([,.;:!?])/g, '$1')
      .trim();
  }
  return s.toLowerCase();
}

/**
 * Simple word-level diff for dictation feedback.
 * Returns array of { word, status: 'match'|'missing'|'extra' }.
 */
export function diffWords(userText, expectedText) {
  const tok = (t) =>
    normalizeAnswer(t, 'sentence-basic')
      .replace(/[,;:]/g, '')
      .split(/\s+/)
      .filter(Boolean);

  const a = tok(userText);
  const b = tok(expectedText);
  const n = a.length;
  const m = b.length;

  // LCS matrix
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (a[i] === b[j]) dp[i][j] = 1 + dp[i + 1][j + 1];
      else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const out = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ word: b[j], status: 'match' });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ word: a[i], status: 'extra' });
      i++;
    } else {
      out.push({ word: b[j], status: 'missing' });
      j++;
    }
  }
  while (i < n) out.push({ word: a[i++], status: 'extra' });
  while (j < m) out.push({ word: b[j++], status: 'missing' });
  return out;
}
