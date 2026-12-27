import { describe, expect, it } from 'vitest';
import { getDirection, isRtlLocale, negotiateLocale, resolveLocale } from '../src/index.js';

describe('getDirection', () => {
  it('detects RTL languages', () => {
    expect(getDirection('ar')).toBe('rtl');
    expect(getDirection('ar-TN')).toBe('rtl');
    expect(getDirection('he-IL')).toBe('rtl');
    expect(getDirection('fa-IR')).toBe('rtl');
    expect(getDirection('ur-PK')).toBe('rtl');
  });

  it('detects LTR languages', () => {
    expect(getDirection('en')).toBe('ltr');
    expect(getDirection('en-US')).toBe('ltr');
    expect(getDirection('fr-TN')).toBe('ltr');
    expect(getDirection('es-ES')).toBe('ltr');
  });

  it('respects explicit script subtags over base language', () => {
    expect(getDirection('ku-Arab')).toBe('rtl');
    expect(getDirection('ku-Latn')).toBe('ltr');
    expect(getDirection('tk-Arab')).toBe('rtl');
    expect(getDirection('tk-Latn')).toBe('ltr');
  });

  it('handles malformed tags without throwing', () => {
    expect(getDirection('')).toBe('ltr');
    expect(getDirection('not a locale!!!')).toBe('ltr');
    expect(isRtlLocale('ar-EG')).toBe(true);
    expect(isRtlLocale('de-DE')).toBe(false);
  });
});

describe('resolveLocale', () => {
  const available = ['en-US', 'fr-TN', 'ar-TN'];

  it('matches exact tags case-insensitively', () => {
    expect(resolveLocale('ar-tn', available, 'en-US')).toBe('ar-TN');
    expect(resolveLocale('FR_tn', available, 'en-US')).toBe('fr-TN');
  });

  it('matches base language when region differs', () => {
    expect(resolveLocale('fr-FR', available, 'en-US')).toBe('fr-TN');
    expect(resolveLocale('ar', available, 'en-US')).toBe('ar-TN');
  });

  it('falls back when unsupported', () => {
    expect(resolveLocale('ja-JP', available, 'en-US')).toBe('en-US');
    expect(resolveLocale(undefined, available, 'en-US')).toBe('en-US');
    expect(resolveLocale('', [], 'en-US')).toBe('en-US');
  });
});

describe('negotiateLocale', () => {
  const available = ['en-US', 'fr-TN', 'ar-TN'];

  it('honours q-values from Accept-Language', () => {
    expect(negotiateLocale('fr-TN;q=0.5, ar-SA;q=0.9, en;q=0.2', available, 'en-US')).toBe('ar-TN');
  });

  it('ignores q=0 entries', () => {
    expect(negotiateLocale('ar-TN;q=0, fr;q=0.8', available, 'en-US')).toBe('fr-TN');
  });

  it('preserves header order for equal q-values', () => {
    expect(negotiateLocale('fr-FR, ar-EG', available, 'en-US')).toBe('fr-TN');
  });

  it('falls back for empty or unsupported headers', () => {
    expect(negotiateLocale(undefined, available, 'en-US')).toBe('en-US');
    expect(negotiateLocale('ja-JP, ko-KR', available, 'en-US')).toBe('en-US');
  });
});
