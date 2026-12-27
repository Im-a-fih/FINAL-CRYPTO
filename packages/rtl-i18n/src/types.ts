import type { ReactNode } from 'react';

/** Text direction of a locale. */
export type Direction = 'ltr' | 'rtl';

/** Unicode numbering system requested via an `-u-nu-` locale extension. */
export type NumberingSystem =
  | 'latn'
  | 'arab'
  | 'arabext'
  | 'beng'
  | 'deva'
  | 'gujr'
  | 'guru'
  | 'knda'
  | 'mlym'
  | 'orya'
  | 'tamldec'
  | 'telu'
  | 'thai'
  | 'tibt'
  | (string & {});

/** A dictionary whose shape is identical across every configured locale. */
export type Dictionary = Record<string, unknown>;

/** Configuration accepted by defineI18n() and createI18n(). */
export interface I18nConfig<Locale extends string, D extends Dictionary> {
  /** All locales supported by the application. Must be non-empty and unique. */
  locales: readonly Locale[];
  /** Locale used for the initial server render and as a fallback. */
  defaultLocale: Locale;
  /** One dictionary of the exact same shape per locale. */
  dictionaries: Record<Locale, D>;
  /** Numbering system applied to Intl formatters unless overridden per call. */
  numberingSystem?: NumberingSystem;
  /** Explicit direction overrides, useful for locales whose script is ambiguous. */
  directions?: Partial<Record<Locale, Direction>>;
}

/** Where the active locale is persisted between visits. */
export type PersistenceMode = 'localStorage' | 'cookie' | 'both' | false;

/** Options for an I18nProvider instance. */
export interface I18nProviderProps<Locale extends string, D extends Dictionary> {
  children: ReactNode;
  /**
   * Locale known on the server (for example from a cookie in a Next.js RSC).
   * Used for both the server render and the first client render so hydration
   * always matches; client-side persistence is applied after mount.
   */
  initialLocale?: Locale;
  /** Key used for localStorage and cookie persistence. Default: "rtl-i18n.locale". */
  storageKey?: string;
  /** Persistence strategy. Default: "localStorage". */
  persist?: PersistenceMode;
  /** Synchronise document.documentElement lang/dir/data-locale. Default: true. */
  syncDocument?: boolean;
  /** Called whenever setLocale changes the active locale. */
  onLocaleChange?: (locale: Locale) => void;
}

/** Value exposed by useI18n(). */
export interface I18nContextValue<Locale extends string, D extends Dictionary> {
  locale: Locale;
  direction: Direction;
  isRtl: boolean;
  /** False during SSR and the first client render; true after locale resolution. */
  ready: boolean;
  /** Typed dictionary for the active locale. */
  t: D;
  /** Switch locale at runtime, validating against configured locales. */
  setLocale: (locale: Locale) => void;
  /** BCP 47 tag with the configured numberingSystem extension, e.g. "ar-TN-u-nu-latn". */
  formatLocale: string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatCurrency: (value: number, currency: string, options?: Intl.NumberFormatOptions) => string;
  formatDate: (value: Date | number | string, options?: Intl.DateTimeFormatOptions) => string;
  formatList: (values: readonly string[], options?: Intl.ListFormatOptions) => string;
}

/** Device capability snapshot returned by useDeviceCapabilities(). */
export interface DeviceCapabilities {
  mobile: boolean;
  reducedMotion: boolean;
  finePointer: boolean;
}
