# Architecture — `@im-a-fih/rtl-i18n-react`

## Repository layout

```
FINAL-CRYPTO/
├── packages/rtl-i18n/       # publishable library (@im-a-fih/rtl-i18n-react)
│   ├── src/
│   │   ├── types.ts         # public TypeScript contracts
│   │   ├── direction.ts     # BCP 47 direction detection + locale negotiation
│   │   ├── intl.ts          # normalizeIntlLocale, cached Intl formatters, layout helpers
│   │   ├── define-i18n.ts   # config validation + derived helpers
│   │   ├── i18n-provider.tsx# createI18n(), provider, useI18n(), useDirection()
│   │   ├── hooks.ts         # useMounted, useMediaQuery, useDeviceCapabilities
│   │   └── index.ts         # public barrel
│   ├── test/                # Vitest + React Testing Library + SSR hydration tests
│   ├── tsconfig.build.json  # ESM build + .d.ts
│   └── tsconfig.cjs.json    # CJS build
├── apps/otc-desk/           # RECHARGETN Next.js reference app consuming the package
└── docs/                    # API and architecture documentation
```

## Core design decisions

### 1. Two layers: pure functions, then a typed React binding

`direction.ts` and `intl.ts` contain no React code and have zero dependencies. They can be used in Server Components, API routes, middleware, or plain TypeScript backends. `createI18n()` binds those functions to a static configuration and produces the React provider/hooks.

### 2. Static dictionary typing instead of stringly-typed keys

`createI18n` constrains `dictionaries: Record<Locale, D>`, so:

- forgetting a locale's dictionary is a compile-time error,
- a dictionary with a different key set from the others is rejected by inference of `D`,
- `t.hello` is autocompleted and type-checked against your own dictionary shape.

`defineI18n()` repeats the essential invariants at runtime for JavaScript consumers and dynamic configurations.

### 3. Hydration safety by construction

React hydration requires the server HTML and the first client render to be identical. Reading `localStorage` or `document.cookie` during render breaks that invariant whenever the stored locale differs from the server locale.

The provider therefore:

1. Renders with `initialLocale ?? defaultLocale` on both server and first client pass (`ready === false`).
2. Resolves persisted locale inside `useEffect` and only then calls `setLocaleState` (`ready === true`).
3. Applies `lang` / `dir` / `data-locale` to `document.documentElement` in an effect (never during render) and restores the previous attributes on unmount.

If the server knows the user's locale (for example from a cookie in a Next.js Server Component), pass `initialLocale` and optionally `persist="cookie"` so the very first paint is localized *and* hydration-safe.

### 4. Direction derived from BCP 47, not from a hardcoded locale list

`getDirection` uses `Intl.Locale.prototype.getTextInfo()` when the runtime supports it, then ISO 15924 script subtags (`ku-Arab` vs `ku-Latn`), then a curated list of RTL base languages. `directions` on `I18nConfig` provides an explicit escape hatch for application-specific overrides.

### 5. Latin digit normalization is opt-in via config

Many Arabic/French UIs in North Africa display Arabic text with Latin numerals. Setting `numberingSystem: 'latn'` produces tags such as `ar-TN-u-nu-latn`, so `Intl.NumberFormat` and `Intl.DateTimeFormat` format digits consistently across server and browser without custom string replacement. Omit it to use the locale's native numbering system.

### 6. Bounded Intl formatter cache

`Intl.NumberFormat`, `DateTimeFormat`, and `ListFormat` construction is relatively expensive. Formatters are cached by `(kind, localeTag, options)` up to 250 entries (cleared when full), keeping renders cheap without unbounded memory growth.

### 7. No runtime dependencies, dual module output

The only peer dependency is React >= 18.2.0 (`react-dom` optional). Build output is:

- `dist/esm/` — ES modules + `.d.ts` + `.d.ts.map` + `sourceMap`, with `{"type":"module"}`
- `dist/cjs/` — CommonJS + `sourceMap`, with `{"type":"commonjs"}`

`'use client'` directives are preserved in the built provider and hooks modules so Next.js App Router treats them as client boundaries correctly.

### 8. Reference application as a real consumer

`apps/otc-desk` is the original RECHARGETN Next.js application, restructured into the workspace with its functionality preserved. Its `components/language-provider.tsx` is now a thin adapter over `createI18n`, keeping the app's original `useLang()` / `useNumberFormat()` API while delegating direction, persistence, hydration safety, formatting, and device capability detection to the library. `hooks/use-device-capabilities.ts` and `lib/use-mounted.ts` re-export library hooks. This gives continuous integration a realistic consumer build on every commit.

## Testing strategy

Vitest with jsdom covers:

- direction detection, script overrides, `resolveLocale`, `Accept-Language` negotiation;
- config validation and direction overrides;
- Intl formatting (including Latin digits in Arabic locales) and layout helpers;
- real `renderToStaticMarkup` → `hydrateRoot` comparison asserting **zero hydration errors**;
- post-mount persistence resolution, `localStorage`/cookie modes, document attribute sync and cleanup;
- `useMounted`, `useMediaQuery` (modern and legacy APIs), `useDeviceCapabilities`, and listener cleanup on unmount.

`npm run check` runs typecheck (both workspaces), all tests, the library build, and the Next.js production build.
