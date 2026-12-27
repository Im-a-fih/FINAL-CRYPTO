# FINAL-CRYPTO — `@im-a-fih/rtl-i18n-react`

[![CI](https://github.com/Im-a-fih/FINAL-CRYPTO/actions/workflows/ci.yml/badge.svg)](https://github.com/Im-a-fih/FINAL-CRYPTO/actions/workflows/ci.yml)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/Im-a-fih/FINAL-CRYPTO/badge)](https://securityscorecards.dev/viewer/?uri=github.com/Im-a-fih/FINAL-CRYPTO)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

RTL-first, hydration-safe internationalization primitives for **React** and **Next.js**.

This repository is an npm workspaces monorepo:

| Workspace | Description |
|---|---|
| [`packages/rtl-i18n`](packages/rtl-i18n) | The publishable library, **`@im-a-fih/rtl-i18n-react`** (ESM + CJS + TypeScript declarations, zero runtime dependencies) |
| [`apps/otc-desk`](apps/otc-desk) | Reference Next.js application (RECHARGETN OTC desk) consuming the library in production-like code |

## Why this library

Building a multilingual LTR/RTL app (for example English / French / Arabic) in React or Next.js usually means re-solving the same problems by hand:

- **Hydration mismatches** when `localStorage` or the browser locale is read during the first client render.
- **Direction bugs** when `lang` changes but `document.documentElement.dir` does not, or when a script subtag such as `ku-Arab` / `ku-Latn` overrides the base language.
- **Number formatting drift** between server and browser (Arabic locales may use Arabic-Indic digits by default when the UI expects Latin digits).
- **SSR-unsafe media query hooks** for responsive and `prefers-reduced-motion` behavior.

`@im-a-fih/rtl-i18n-react` packages the reusable core extracted from a real trilingual Next.js application into a small, typed, testable library with no runtime dependencies beyond React as a peer dependency.

## Quick start

```bash
npm install @im-a-fih/rtl-i18n-react
```

```tsx
// i18n.ts
import { createI18n } from '@im-a-fih/rtl-i18n-react'

export const i18n = createI18n({
  locales: ['en', 'fr', 'ar'],
  defaultLocale: 'en',
  numberingSystem: 'latn',
  dictionaries: {
    en: { hello: 'Hello' },
    fr: { hello: 'Bonjour' },
    ar: { hello: 'مرحبا' },
  },
})
```

```tsx
// layout.tsx (Next.js App Router)
import { i18n } from './i18n'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <i18n.I18nProvider>{children}</i18n.I18nProvider>
      </body>
    </html>
  )
}
```

```tsx
// component.tsx
import { useI18n } from './i18n'

export function Greeting() {
  const { t, locale, direction, isRtl, setLocale, formatNumber } = useI18n()
  return (
    <div dir={direction}>
      <p>{t.hello} — {formatNumber(1234.5)}</p>
      <button onClick={() => setLocale('ar')}>العربية ({locale})</button>
    </div>
  )
}
```

**Hydration safety:** the server render and the first client render always use `defaultLocale` (or the explicitly passed `initialLocale`). A persisted locale from `localStorage`/cookies is applied in an effect *after* hydration, so React never reports a text or attribute mismatch. Pass `initialLocale` from a server-read cookie if you want the first paint to already be in the user's language.

## Public API

| Export | Purpose |
|---|---|
| `createI18n(config)` | Create a typed `I18nProvider`, `useI18n`, and `useDirection` bound to your locales and dictionaries |
| `defineI18n(config)` | Validate a static i18n config and expose direction/Intl helpers |
| `getDirection(locale)`, `isRtlLocale(locale)` | BCP 47 direction detection (`Intl.Locale.getTextInfo`, ISO 15924 script and ISO 639 fallbacks) |
| `resolveLocale(requested, locales, fallback)` | Exact-then-base-language locale matching |
| `negotiateLocale(acceptLanguage, locales, fallback)` | `Accept-Language` negotiation with q-values |
| `normalizeIntlLocale(locale, numberingSystem)` | Build BCP 47 tags with `-u-nu-` extensions (e.g. `ar-TN-u-nu-latn`) |
| `createFormatters(localeTag)` | Cached `Intl.NumberFormat` / `DateTimeFormat` / `ListFormat` helpers |
| `directional(isRtl, ltr, rtl)`, `mirrorClass(isRtl, base, rtlVariant)` | Direction-aware value and CSS class helpers |
| `useMounted()` | True only after the first client commit (for gating derived animation styles) |
| `useMediaQuery(query, defaultValue?)`, `useDeviceCapabilities()` | SSR-safe reactive media query hooks with full listener cleanup |

Full signatures and examples: [`docs/API.md`](docs/API.md). Design rationale: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Development

Requires Node.js >= 20.

```bash
npm ci
npm run check      # typecheck + 34 Vitest tests + build library & example app
npm run dev        # run the reference OTC desk at apps/otc-desk
```

To verify the exact npm tarball contents:

```bash
npm run build:lib
npm pack --dry-run -w @im-a-fih/rtl-i18n-react
```

## Status and scope

This project is **v0.1.0 (early, actively developed)**. It is a small, general-purpose library extracted from a real application; it is **not** yet widely adopted, and no download counts, dependent counts, or user numbers are claimed. See [`CHANGELOG.md`](CHANGELOG.md) and [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Security & governance

- Report vulnerabilities privately via [`SECURITY.md`](SECURITY.md) (GitHub private vulnerability reporting).
- Code of conduct: [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
- Automated checks: [`ci.yml`](.github/workflows/ci.yml), [`scorecard.yml`](.github/workflows/scorecard.yml), Dependabot.

## License

[MIT](LICENSE) © 2026 Im-a-fih.
