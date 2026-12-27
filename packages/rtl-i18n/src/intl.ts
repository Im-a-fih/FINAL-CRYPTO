import type { NumberingSystem } from './types.js';

/**
 * Build a BCP 47 tag with a Unicode numbering-system extension.
 * `normalizeIntlLocale('ar-TN', 'latn')` -> `"ar-TN-u-nu-latn"`.
 */
export function normalizeIntlLocale(locale: string, numberingSystem?: NumberingSystem): string {
  if (typeof Intl !== 'undefined' && typeof Intl.Locale === 'function') {
    try {
      const tag = new Intl.Locale(
        locale,
        numberingSystem ? { numberingSystem } : undefined,
      );
      return tag.toString();
    } catch {
      // Fall through to string construction for unsupported environments.
    }
  }
  if (!numberingSystem) return locale;
  const base = locale.replace(/-u-.*$/, '');
  return `${base}-u-nu-${numberingSystem}`;
}

export interface IntlFormatters {
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatCurrency: (value: number, currency: string, options?: Intl.NumberFormatOptions) => string;
  formatDate: (value: Date | number | string, options?: Intl.DateTimeFormatOptions) => string;
  formatList: (values: readonly string[], options?: Intl.ListFormatOptions) => string;
}

const cache = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat | Intl.ListFormat>();
const MAX_CACHE_ENTRIES = 250;

function cached<R>(key: string, factory: () => R): R {
  const existing = cache.get(key);
  if (existing) return existing as R;
  if (cache.size >= MAX_CACHE_ENTRIES) cache.clear();
  const created = factory();
  cache.set(key, created as unknown as Intl.NumberFormat);
  return created;
}

/** Create cached, locale-aware Intl formatters for a BCP 47 tag. */
export function createFormatters(localeTag: string): IntlFormatters {
  const formatNumber = (value: number, options?: Intl.NumberFormatOptions): string => {
    const key = `n:${localeTag}:${JSON.stringify(options ?? {})}`;
    return cached(key, () => new Intl.NumberFormat(localeTag, options)).format(value);
  };

  const formatCurrency = (
    value: number,
    currency: string,
    options?: Intl.NumberFormatOptions,
  ): string => {
    const key = `c:${localeTag}:${currency}:${JSON.stringify(options ?? {})}`;
    return cached(key, () => new Intl.NumberFormat(localeTag, {
      style: 'currency',
      currency,
      ...options,
    })).format(value);
  };

  const formatDate = (
    value: Date | number | string,
    options?: Intl.DateTimeFormatOptions,
  ): string => {
    const key = `d:${localeTag}:${JSON.stringify(options ?? {})}`;
    const date = value instanceof Date ? value : new Date(value);
    return cached(key, () => new Intl.DateTimeFormat(localeTag, options)).format(date);
  };

  const formatList = (values: readonly string[], options?: Intl.ListFormatOptions): string => {
    if (typeof Intl.ListFormat !== 'function') return values.join(', ');
    const key = `l:${localeTag}:${JSON.stringify(options ?? {})}`;
    return cached(key, () => new Intl.ListFormat(localeTag, options)).format(values);
  };

  return { formatNumber, formatCurrency, formatDate, formatList };
}

/** Choose between LTR and RTL values without duplicating UI components. */
export function directional<T>(isRtl: boolean, ltrValue: T, rtlValue: T): T {
  return isRtl ? rtlValue : ltrValue;
}

/** Return `base` plus `rtlVariant` only when the layout is right-to-left. */
export function mirrorClass(isRtl: boolean, base: string, rtlVariant: string): string {
  return isRtl ? `${base} ${rtlVariant}`.trim() : base;
}
