import { describe, expect, it } from 'vitest';
import { createFormatters, directional, mirrorClass, normalizeIntlLocale } from '../src/index.js';

describe('normalizeIntlLocale', () => {
  it('appends a numbering system extension', () => {
    expect(normalizeIntlLocale('ar-TN', 'latn')).toBe('ar-TN-u-nu-latn');
    expect(normalizeIntlLocale('ar-TN', 'arab')).toBe('ar-TN-u-nu-arab');
  });

  it('overrides an existing numbering system', () => {
    expect(normalizeIntlLocale('ar-TN-u-nu-arab', 'latn')).toBe('ar-TN-u-nu-latn');
  });

  it('returns the canonical tag when no numbering system is given', () => {
    expect(normalizeIntlLocale('en-us')).toBe('en-US');
  });
});

describe('createFormatters', () => {
  it('formats numbers using Latin digits even for Arabic locales', () => {
    const f = createFormatters('ar-TN-u-nu-latn');
    const output = f.formatNumber(1234.5);
    expect(output).toContain('1');
    expect(output).toContain('234');
    expect(output).not.toMatch(/[\u0660-\u0669]/);
  });

  it('formats currency and dates deterministically', () => {
    const f = createFormatters('en-US-u-nu-latn');
    expect(f.formatCurrency(42, 'USD')).toBe('$42.00');
    expect(f.formatDate(new Date('2026-01-02T00:00:00Z'), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    })).toBe('Jan 2, 2026');
  });

  it('formats lists', () => {
    const f = createFormatters('en-US');
    expect(f.formatList(['a', 'b', 'c'])).toBe('a, b, and c');
  });

  it('reuses cached formatter instances', () => {
    const f = createFormatters('en-US-u-nu-latn');
    expect(f.formatNumber(7)).toBe(f.formatNumber(7));
  });
});

describe('directional helpers', () => {
  it('selects the direction-specific value', () => {
    expect(directional(true, '→', '←')).toBe('←');
    expect(directional(false, '→', '←')).toBe('→');
  });

  it('appends an RTL-only class', () => {
    expect(mirrorClass(true, 'flex', 'flex-row-reverse')).toBe('flex flex-row-reverse');
    expect(mirrorClass(false, 'flex', 'flex-row-reverse')).toBe('flex');
  });
});
