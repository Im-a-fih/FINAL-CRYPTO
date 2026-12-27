import type { Direction } from './types.js';

/** Scripts whose writing direction is right-to-left. */
const RTL_SCRIPTS = new Set([
  'Arab', 'Hebr', 'Syrc', 'Thaa', 'Nkoo', 'Mand', 'Adlm', 'Rohg', 'Yezi',
]);

/** Languages that are right-to-left when no script subtag is present. */
const RTL_LANGUAGES = new Set([
  'ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'nqo', 'ssy', 'syr', 'mnk',
]);

interface LocaleWithTextInfo extends Intl.Locale {
  getTextInfo?: () => { direction?: string };
}

/**
 * Determine the text direction of a BCP 47 locale tag.
 *
 * Uses `Intl.Locale.prototype.getTextInfo()` when the runtime provides it
 * (Node 20+ / modern browsers) and falls back to ISO 15924 script and
 * ISO 639 language analysis otherwise.
 */
export function getDirection(locale: string): Direction {
  if (typeof Intl !== 'undefined' && typeof Intl.Locale === 'function') {
    try {
      const parsed = new Intl.Locale(locale) as LocaleWithTextInfo;
      const info = parsed.getTextInfo?.();
      if (info?.direction === 'rtl' || info?.direction === 'ltr') return info.direction;
      const script = parsed.script;
      if (script) return RTL_SCRIPTS.has(script) ? 'rtl' : 'ltr';
      return RTL_LANGUAGES.has(parsed.language.toLowerCase()) ? 'rtl' : 'ltr';
    } catch {
      // Malformed tag; fall through to the lightweight parser below.
    }
  }

  const parts = locale.replace(/_/g, '-').split('-');
  const script = parts.find((p) => /^[A-Za-z]{4}$/.test(p));
  if (script) {
    const canonical = script[0]!.toUpperCase() + script.slice(1).toLowerCase();
    return RTL_SCRIPTS.has(canonical) ? 'rtl' : 'ltr';
  }
  const language = (parts[0] ?? '').toLowerCase();
  return RTL_LANGUAGES.has(language) ? 'rtl' : 'ltr';
}

/** True when the locale's writing direction is right-to-left. */
export function isRtlLocale(locale: string): boolean {
  return getDirection(locale) === 'rtl';
}

/** Canonicalise a BCP 47 tag for equality comparisons. */
function canonicalTag(tag: string): string | null {
  if (typeof Intl !== 'undefined' && typeof Intl.Locale === 'function') {
    try {
      return new Intl.Locale(tag.trim().replace(/_/g, '-')).toString().toLowerCase();
    } catch {
      return null;
    }
  }
  const cleaned = tag.trim().replace(/_/g, '-').toLowerCase();
  return cleaned || null;
}

function baseLanguage(tag: string): string {
  return tag.replace(/_/g, '-').split('-')[0]?.toLowerCase() ?? '';
}

function matchLocale(
  requested: string,
  available: readonly string[],
  canonicalAvailable: ReadonlyMap<string, string>,
): string | undefined {
  const canonicalRequested = canonicalTag(requested);
  if (!canonicalRequested) return undefined;
  for (const candidate of available) {
    if (canonicalAvailable.get(candidate) === canonicalRequested) return candidate;
  }
  const base = baseLanguage(canonicalRequested);
  for (const candidate of available) {
    if (baseLanguage(canonicalAvailable.get(candidate) ?? candidate) === base) return candidate;
  }
  return undefined;
}

/**
 * Pick the best supported locale for a single requested tag.
 * Matches exact canonical tags first, then base language, then returns `fallback`.
 */
export function resolveLocale(
  requested: string | undefined | null,
  available: readonly string[],
  fallback: string,
): string {
  if (!requested || available.length === 0) return fallback;
  const canonicalAvailable = new Map(available.map((tag) => [tag, canonicalTag(tag) ?? tag.toLowerCase()]));
  return matchLocale(requested, available, canonicalAvailable) ?? fallback;
}

/**
 * Negotiate a locale from an HTTP `Accept-Language` header, honouring q-values.
 * Returns `fallback` when no requested language is supported.
 */
export function negotiateLocale(
  acceptLanguage: string | undefined | null,
  available: readonly string[],
  fallback: string,
): string {
  if (!acceptLanguage || available.length === 0) return fallback;
  const canonicalAvailable = new Map(available.map((tag) => [tag, canonicalTag(tag) ?? tag.toLowerCase()]));
  const entries = acceptLanguage
    .split(',')
    .map((part, index) => {
      const [rawTag, ...params] = part.trim().split(';');
      const qParam = params.find((p) => p.trim().startsWith('q='));
      const quality = qParam ? Number(qParam.trim().slice(2)) : 1;
      return {
        tag: rawTag?.trim() ?? '',
        quality: Number.isFinite(quality) ? quality : 0,
        index,
      };
    })
    .filter((entry) => entry.tag && entry.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const entry of entries) {
    const matched = matchLocale(entry.tag, available, canonicalAvailable);
    if (matched) return matched;
  }
  return fallback;
}
