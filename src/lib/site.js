// Pure helpers shared by pages. Tested in site.test.js.
export const LANGS = ['en', 'fr'];
export const DEFAULT_LANG = 'en';
export const VERSIONS = ['creative', 'engineering'];

/** Localized text: plain string, or { en, fr } with fallback to English. */
export const t = (value, lang) =>
  value == null ? '' : typeof value === 'string' ? value : value[lang] ?? value[DEFAULT_LANG];

/** URL of a page: lang prefix (none for English) + version path. */
export const href = (lang, path = '') => {
  const p = [lang === DEFAULT_LANG ? '' : lang, path].filter(Boolean).join('/');
  return `/${p}${p ? '/' : ''}`;
};

export const versionPath = (version) => (version === 'engineering' ? 'engineering' : '');

/** Entries tagged for this version, sorted by `order` then id. */
export const forVersion = (entries, version) =>
  entries
    .filter((e) => e.data.profiles.includes(version))
    .sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99) || a.id.localeCompare(b.id));

/** Experience: newest first. Dates are "YYYY-MM" strings; no end = ongoing. */
export const byDateDesc = (entries) =>
  [...entries].sort((a, b) => (b.data.end ?? '9999').localeCompare(a.data.end ?? '9999') || b.data.start.localeCompare(a.data.start));

/** "2025-09" -> "Sep 2025" / "sept. 2025". */
export const formatMonth = (ym, lang) => {
  if (!ym) return '';
  const [y, m] = ym.split('-').map(Number);
  if (!m) return String(y);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(lang, { month: 'short', year: 'numeric', timeZone: 'UTC' });
};

/** Long text: blank line = new paragraph. shortcut: no markdown, add a renderer when rich formatting is needed. */
export const paragraphs = (s) => s.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
