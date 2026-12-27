# @im-a-fih/rtl-i18n-react

RTL-first, hydration-safe internationalization primitives for React and Next.js. Zero runtime dependencies (React >= 18.2.0 peer), ESM + CJS + TypeScript declarations.

[Repository](https://github.com/Im-a-fih/FINAL-CRYPTO) · [Full API docs](https://github.com/Im-a-fih/FINAL-CRYPTO/blob/main/docs/API.md) · [Architecture](https://github.com/Im-a-fih/FINAL-CRYPTO/blob/main/docs/ARCHITECTURE.md) · [MIT License](./LICENSE)

## Install

```bash
npm install @im-a-fih/rtl-i18n-react
```

## Usage

```tsx
import { createI18n } from '@im-a-fih/rtl-i18n-react'

export const i18n = createI18n({
  locales: ['en', 'fr', 'ar'],
  defaultLocale: 'en',
  numberingSystem: 'latn', // render Latin digits with Arabic text
  dictionaries: {
    en: { title: 'Balance', submit: 'Send' },
    fr: { title: 'Solde', submit: 'Envoyer' },
    ar: { title: 'الرصيد', submit: 'إرسال' },
  },
})
```

```tsx
import { i18n } from './i18n'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body><i18n.I18nProvider>{children}</i18n.I18nProvider></body>
    </html>
  )
}
```

```tsx
import { i18n } from './i18n'

export function Balance() {
  const { t, direction, isRtl, setLocale, formatNumber, formatCurrency } = i18n.useI18n()
  return (
    <section dir={direction}>
      <h1>{t.title}</h1>
      <p>{formatNumber(1234.5)} · {formatCurrency(42, 'TND')}</p>
      <button onClick={() => setLocale('ar')}>العربية</button>
      <button onClick={() => setLocale('en')}>English ({isRtl ? 'RTL' : 'LTR'})</button>
    </section>
  )
}
```

### Server-known locale (Next.js App Router)

```tsx
// app/layout.tsx (Server Component)
import { cookies } from 'next/headers'
import { i18n } from './i18n'

export default async function RootLayout({ children }) {
  const locale = i18n.config.locales.includes(cookies().get('rtl-i18n.locale')?.value as never)
    ? (cookies().get('rtl-i18n.locale')!.value as 'en' | 'fr' | 'ar')
    : i18n.config.defaultLocale
  return (
    <html lang={locale} dir={i18n.config.directionOf(locale)}>
      <body>
        <i18n.I18nProvider initialLocale={locale} persist="cookie">
          {children}
        </i18n.I18nProvider>
      </body>
    </html>
  )
}
```

Without `initialLocale`, the server and first client render use `defaultLocale`, and a persisted locale is applied after hydration — no mismatch either way.

## Exports summary

- `createI18n`, `defineI18n`
- `getDirection`, `isRtlLocale`, `resolveLocale`, `negotiateLocale`
- `normalizeIntlLocale`, `createFormatters`, `directional`, `mirrorClass`
- `useMounted`, `useMediaQuery`, `useDeviceCapabilities`
- Full TypeScript types (`I18nConfig`, `I18nContextValue`, `I18nProviderProps`, `Direction`, `NumberingSystem`, `DeviceCapabilities`, …)

See [API.md](https://github.com/Im-a-fih/FINAL-CRYPTO/blob/main/docs/API.md) for every signature.

## Status

Early v0.1.0 library extracted from a real trilingual Next.js application. Contributions, bug reports, and direction/RTL edge-case reports are welcome — see [CONTRIBUTING.md](https://github.com/Im-a-fih/FINAL-CRYPTO/blob/main/CONTRIBUTING.md).

## License

MIT © 2026 Im-a-fih
