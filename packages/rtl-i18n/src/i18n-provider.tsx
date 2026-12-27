'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { defineI18n, type DefinedI18n } from './define-i18n.js';
import { createFormatters, normalizeIntlLocale } from './intl.js';
import type {
  Dictionary,
  I18nConfig,
  I18nContextValue,
  I18nProviderProps,
  PersistenceMode,
} from './types.js';

const DEFAULT_STORAGE_KEY = 'rtl-i18n.locale';

function readCookie(key: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${encodeURIComponent(key)}=`;
  for (const part of document.cookie.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        return decodeURIComponent(trimmed.slice(prefix.length));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function writeCookie(key: string, value: string): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${encodeURIComponent(key)}=${encodeURIComponent(value)}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

function readPersisted(storageKey: string, mode: PersistenceMode): string | null {
  if (!mode) return null;
  if (mode === 'localStorage' || mode === 'both') {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) return stored;
    } catch {
      // Storage may be blocked in private browsing; fall back to cookies when allowed.
    }
  }
  if (mode === 'cookie' || mode === 'both') return readCookie(storageKey);
  return null;
}

function writePersisted(storageKey: string, value: string, mode: PersistenceMode): void {
  if (!mode) return;
  if (mode === 'localStorage' || mode === 'both') {
    try {
      window.localStorage.setItem(storageKey, value);
    } catch {
      // Ignore quota/privacy errors; in-memory state still works.
    }
  }
  if (mode === 'cookie' || mode === 'both') writeCookie(storageKey, value);
}

export interface I18nBundle<Locale extends string, D extends Dictionary> {
  config: DefinedI18n<Locale, D>;
  I18nProvider: (props: I18nProviderProps<Locale, D>) => ReactNode;
  useI18n: () => I18nContextValue<Locale, D>;
  useDirection: () => { direction: 'ltr' | 'rtl'; isRtl: boolean };
}

/**
 * Create a fully typed provider + hooks pair for a static set of locales and
 * dictionaries. Server rendering and the first client render always use the
 * same locale, preventing hydration mismatches; persistence is applied after
 * mount.
 */
export function createI18n<const Locale extends string, const D extends Dictionary>(
  configInput: I18nConfig<Locale, D>,
): I18nBundle<Locale, D> {
  const config = defineI18n(configInput);
  const Context = createContext<I18nContextValue<Locale, D> | null>(null);

  const isLocale = (candidate: unknown): candidate is Locale =>
    typeof candidate === 'string' && (config.locales as readonly string[]).includes(candidate);

  function I18nProvider({
    children,
    initialLocale,
    storageKey = DEFAULT_STORAGE_KEY,
    persist = 'localStorage',
    syncDocument = true,
    onLocaleChange,
  }: I18nProviderProps<Locale, D>): ReactNode {
    const resolvedInitial: Locale =
      initialLocale !== undefined && isLocale(initialLocale) ? initialLocale : config.defaultLocale;
    const [locale, setLocaleState] = useState<Locale>(resolvedInitial);
    const [ready, setReady] = useState(false);

    // Resolve persisted locale only after hydration so SSR and first client render agree.
    useEffect(() => {
      const persisted = readPersisted(storageKey, persist);
      if (isLocale(persisted) && persisted !== resolvedInitial) {
        setLocaleState(persisted);
      }
      setReady(true);
    }, [storageKey, persist, resolvedInitial]);

    const direction = config.directionOf(locale);
    const formatLocale = useMemo(
      () => normalizeIntlLocale(locale, config.numberingSystem),
      [locale, config.numberingSystem],
    );
    const formatters = useMemo(() => createFormatters(formatLocale), [formatLocale]);

    useEffect(() => {
      if (!syncDocument || typeof document === 'undefined') return;
      const root = document.documentElement;
      const previous = {
        lang: root.getAttribute('lang'),
        dir: root.getAttribute('dir'),
        dataLocale: root.getAttribute('data-locale'),
      };
      root.setAttribute('lang', locale);
      root.setAttribute('dir', direction);
      root.setAttribute('data-locale', locale);
      return () => {
        for (const [attr, value] of [
          ['lang', previous.lang],
          ['dir', previous.dir],
          ['data-locale', previous.dataLocale],
        ] as const) {
          if (value === null) root.removeAttribute(attr);
          else root.setAttribute(attr, value);
        }
      };
    }, [syncDocument, locale, direction]);

    const setLocale = useCallback(
      (next: Locale) => {
        if (!isLocale(next)) {
          throw new Error(`I18nProvider: unsupported locale "${String(next)}".`);
        }
        setLocaleState(next);
        writePersisted(storageKey, next, persist);
        onLocaleChange?.(next);
      },
      [storageKey, persist, onLocaleChange],
    );

    const value = useMemo<I18nContextValue<Locale, D>>(
      () => ({
        locale,
        direction,
        isRtl: direction === 'rtl',
        ready,
        t: config.dictionaries[locale],
        setLocale,
        formatLocale,
        ...formatters,
      }),
      [locale, direction, ready, setLocale, formatLocale, formatters],
    );

    return <Context.Provider value={value}>{children}</Context.Provider>;
  }

  function useI18n(): I18nContextValue<Locale, D> {
    const ctx = useContext(Context);
    if (!ctx) throw new Error('useI18n must be used inside the I18nProvider created by createI18n().');
    return ctx;
  }

  function useDirection(): { direction: 'ltr' | 'rtl'; isRtl: boolean } {
    const { direction, isRtl } = useI18n();
    return { direction, isRtl };
  }

  return { config, I18nProvider, useI18n, useDirection };
}
