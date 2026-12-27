import { getDirection } from './direction.js';
import { createFormatters, normalizeIntlLocale } from './intl.js';
import type { Dictionary, Direction, I18nConfig } from './types.js';

export interface DefinedI18n<Locale extends string, D extends Dictionary> extends I18nConfig<Locale, D> {
  /** Direction of a configured locale, honouring `directions` overrides. */
  directionOf: (locale: Locale) => Direction;
  /** Cached Intl formatters with the configured numbering system applied. */
  formattersFor: (locale: Locale) => ReturnType<typeof createFormatters>;
  /** BCP 47 tag with the configured numbering system extension. */
  formatLocaleOf: (locale: Locale) => string;
}

/**
 * Validate and annotate a typed i18n configuration.
 *
 * The `dictionaries: Record<Locale, D>` constraint makes TypeScript reject
 * missing locales or dictionaries whose keys differ from the canonical shape.
 */
export function defineI18n<const Locale extends string, const D extends Dictionary>(
  config: I18nConfig<Locale, D>,
): DefinedI18n<Locale, D> {
  if (config.locales.length === 0) {
    throw new Error('defineI18n: "locales" must contain at least one locale.');
  }
  const unique = new Set(config.locales);
  if (unique.size !== config.locales.length) {
    throw new Error('defineI18n: "locales" contains duplicate entries.');
  }
  if (!unique.has(config.defaultLocale)) {
    throw new Error(`defineI18n: defaultLocale "${config.defaultLocale}" is not listed in "locales".`);
  }
  for (const locale of config.locales) {
    if (!Object.prototype.hasOwnProperty.call(config.dictionaries, locale)) {
      throw new Error(`defineI18n: missing dictionary for locale "${locale}".`);
    }
  }

  return {
    ...config,
    directionOf: (locale) => config.directions?.[locale] ?? getDirection(locale),
    formattersFor: (locale) => createFormatters(normalizeIntlLocale(locale, config.numberingSystem)),
    formatLocaleOf: (locale) => normalizeIntlLocale(locale, config.numberingSystem),
  };
}
