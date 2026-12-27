"use client"

import { createI18n } from "@im-a-fih/rtl-i18n-react"
import { dict, type Dictionary, type Lang } from "@/lib/dictionary"

/**
 * Typed i18n instance for the OTC desk, backed by @im-a-fih/rtl-i18n-react.
 * The same createI18n() API is what external applications use.
 */
export const i18n = createI18n({
  locales: ["en", "fr", "ar"] as const satisfies readonly Lang[],
  defaultLocale: "en",
  dictionaries: dict,
  numberingSystem: "latn",
})

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  return <i18n.I18nProvider>{children}</i18n.I18nProvider>
}

/** Compatible with the app's original useLang() API. */
export function useLang() {
  const { locale, direction, isRtl, t, setLocale, formatLocale, formatNumber } = i18n.useI18n()
  return {
    lang: locale,
    dir: direction,
    isRtl,
    t: t as unknown as Dictionary,
    setLang: setLocale,
    formatLocale,
    formatNumber,
  }
}

/** Localised numeral formatting so even the digits speak the active language. */
export function useNumberFormat() {
  const { formatNumber } = i18n.useI18n()
  return formatNumber
}
