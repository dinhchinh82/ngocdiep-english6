import fs from 'node:fs';
import path from 'node:path';
import { createQuestionBank } from '../../src/domain/question-bank.js';

export function loadBankFromDisk(root = process.cwd()) {
  const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel.replace(/^\.\//, '')), 'utf8'));
  const manifest = readJson('data/manifest.json');
  const questions = manifest.files.questions.flatMap((f) => readJson(f));
  return createQuestionBank({
    manifest,
    curriculum: readJson(manifest.files.curriculum),
    topics: readJson(manifest.files.topics),
    groups: readJson(manifest.files.groups),
    words: readJson(manifest.files.words),
    lessons: readJson(manifest.files.lessons),
    blueprints: readJson(manifest.files.blueprints),
    exams: readJson(manifest.files.exams),
    questions,
    pending: readJson(manifest.files.pending),
  });
}

export function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    snapshot: () => Object.fromEntries(map.entries()),
  };
}

export function createFakeClock(startMs = 1790000000000) {
  let now = startMs;
  return {
    now: () => now,
    advance: (ms) => { now += ms; return now; },
    set: (ms) => { now = ms; },
  };
}
