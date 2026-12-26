import { test } from 'node:test';
import assert from 'node:assert/strict';
import { t, href, forVersion, byDateDesc, formatMonth, paragraphs } from './site.js';

test('t: string, localized, fallback to en, empty', () => {
  assert.equal(t('Same', 'fr'), 'Same');
  assert.equal(t({ en: 'Hi', fr: 'Salut' }, 'fr'), 'Salut');
  assert.equal(t({ en: 'Hi' }, 'fr'), 'Hi');
  assert.equal(t(undefined, 'en'), '');
});

test('href: english has no prefix', () => {
  assert.equal(href('en'), '/');
  assert.equal(href('fr'), '/fr/');
  assert.equal(href('en', 'engineering'), '/engineering/');
  assert.equal(href('fr', 'projects/drone'), '/fr/projects/drone/');
});

test('forVersion: filters by tag, sorts by order then id', () => {
  const e = (id, profiles, order) => ({ id, data: { profiles, order } });
  const out = forVersion([e('b', ['creative'], 2), e('a', ['creative', 'engineering'], 2), e('c', ['engineering'], 1)], 'creative');
  assert.deepEqual(out.map((x) => x.id), ['a', 'b']);
});

test('byDateDesc: ongoing first, then newest end', () => {
  const e = (id, start, end) => ({ id, data: { start, end } });
  const out = byDateDesc([e('old', '2024-01', '2024-06'), e('now', '2025-01'), e('mid', '2025-08', '2025-09')]);
  assert.deepEqual(out.map((x) => x.id), ['now', 'mid', 'old']);
});

test('formatMonth + paragraphs', () => {
  assert.equal(formatMonth('2025-09', 'en'), 'Sep 2025');
  assert.equal(formatMonth('2025', 'en'), '2025');
  assert.deepEqual(paragraphs('a\n\n  b \n\n\n'), ['a', 'b']);
});
