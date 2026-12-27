import { describe, expect, it } from 'vitest';
import { defineI18n, type I18nConfig } from '../src/index.js';

const dict = {
  en: { greeting: 'Hello', dir: 'ltr' },
  fr: { greeting: 'Bonjour', dir: 'ltr' },
  ar: { greeting: 'مرحبا', dir: 'rtl' },
} as const;

describe('defineI18n', () => {
  it('derives direction and formatters for configured locales', () => {
    const i18n = defineI18n({
      locales: ['en', 'fr', 'ar'],
      defaultLocale: 'en',
      dictionaries: dict,
      numberingSystem: 'latn',
    });
    expect(i18n.directionOf('ar')).toBe('rtl');
    expect(i18n.directionOf('fr')).toBe('ltr');
    expect(i18n.formatLocaleOf('ar')).toBe('ar-u-nu-latn');
    expect(i18n.formattersFor('en').formatNumber(1000)).toBe('1,000');
  });

  it('honours explicit direction overrides', () => {
    const i18n = defineI18n({
      locales: ['en', 'ar'],
      defaultLocale: 'en',
      dictionaries: { en: dict.en, ar: dict.ar },
      directions: { en: 'rtl' },
    });
    expect(i18n.directionOf('en')).toBe('rtl');
  });

  it('rejects empty, duplicate, or inconsistent configurations', () => {
    const invalidConfigs = [
      { locales: [], defaultLocale: 'en', dictionaries: {} },
      { locales: ['en', 'en'], defaultLocale: 'en', dictionaries: { en: dict.en } },
      { locales: ['en', 'fr'], defaultLocale: 'en', dictionaries: { en: dict.en } },
    ] as unknown as I18nConfig<'en', typeof dict.en>[];

    expect(() => defineI18n(invalidConfigs[0]!)).toThrow(/at least one locale/);
    expect(() => defineI18n(invalidConfigs[1]!)).toThrow(/duplicate/);
    expect(() => defineI18n(invalidConfigs[2]!)).toThrow(/missing dictionary/);
  });
});
