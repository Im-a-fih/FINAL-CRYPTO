# API Reference — `@im-a-fih/rtl-i18n-react`

All types are exported from the package root. React hooks and providers are marked `'use client'` so they can be imported from Server Component trees in Next.js App Router without adding `"use client"` to your own layout file.

## `createI18n(config)`

```ts
function createI18n<const Locale extends string, const D extends Dictionary>(
  config: I18nConfig<Locale, D>,
): I18nBundle<Locale, D>
```

Creates a typed provider and hooks bound to one set of locales and dictionaries. TypeScript enforces that every locale in `locales` has a dictionary of the exact same shape `D`.

### `I18nConfig<Locale, D>`

| Field | Type | Required | Description |
|---|---|---|---|
| `locales` | `readonly Locale[]` | yes | Non-empty, unique list of supported locale tags |
| `defaultLocale` | `Locale` | yes | Locale used for SSR and the first client render; must be in `locales` |
| `dictionaries` | `Record<Locale, D>` | yes | One dictionary per locale, all with the same shape |
| `numberingSystem` | `NumberingSystem` | no | Unicode numbering system appended via `-u-nu-` (e.g. `'latn'`) |
| `directions` | `Partial<Record<Locale, 'ltr' \| 'rtl'>>` | no | Explicit direction overrides |

Returns `{ config, I18nProvider, useI18n, useDirection }`.

### `<i18n.I18nProvider>`

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` | `ReactNode` | — | App tree |
| `initialLocale` | `Locale` | `defaultLocale` | Locale known on the server (e.g. from an RSC cookie) |
| `storageKey` | `string` | `'rtl-i18n.locale'` | localStorage key and cookie name |
| `persist` | `'localStorage' \| 'cookie' \| 'both' \| false` | `'localStorage'` | Persistence strategy |
| `syncDocument` | `boolean` | `true` | Sync `<html lang>`, `<html dir>`, `<html data-locale>` in an effect; restores previous values on unmount |
| `onLocaleChange` | `(locale: Locale) => void` | — | Callback fired by `setLocale` |

### `useI18n(): I18nContextValue<Locale, D>`

| Member | Type | Description |
|---|---|---|
| `locale` | `Locale` | Active locale |
| `direction` | `'ltr' \| 'rtl'` | Active direction |
| `isRtl` | `boolean` | `direction === 'rtl'` |
| `ready` | `boolean` | `false` on SSR / first client render; `true` after persistence resolution |
| `t` | `D` | Typed dictionary for the active locale |
| `setLocale` | `(locale: Locale) => void` | Validates, updates state, persists, and calls `onLocaleChange` |
| `formatLocale` | `string` | BCP 47 tag with numbering system extension |
| `formatNumber` | `(value, options?) => string` | Cached `Intl.NumberFormat` |
| `formatCurrency` | `(value, currency, options?) => string` | Cached `Intl.NumberFormat` with `style: 'currency'` |
| `formatDate` | `(value, options?) => string` | Cached `Intl.DateTimeFormat` |
| `formatList` | `(values, options?) => string` | Cached `Intl.ListFormat` (falls back to `', '` join) |

### `useDirection()`

Returns `{ direction, isRtl }` from the active provider.

## `defineI18n(config)`

Validates `I18nConfig` at runtime (non-empty unique locales, `defaultLocale` present, dictionary present for every locale) and returns the config plus three helpers:

- `directionOf(locale)` — explicit override or `getDirection(locale)`
- `formatLocaleOf(locale)` — `normalizeIntlLocale(locale, numberingSystem)`
- `formattersFor(locale)` — cached formatters for that locale

## Direction and locale negotiation

### `getDirection(locale: string): 'ltr' | 'rtl'`

Uses `Intl.Locale.prototype.getTextInfo()` when available, then ISO 15924 script subtags (`Arab`, `Hebr`, `Syrc`, `Thaa`, `Nkoo`, `Mand`, `Adlm`, `Rohg`, `Yezi`), then ISO 639 language codes (`ar`, `he`, `fa`, `ur`, `ps`, `sd`, `ug`, `yi`, `dv`, `nqo`, `ssy`, `syr`, `mnk`). Malformed tags resolve to `'ltr'` without throwing.

### `isRtlLocale(locale: string): boolean`

`getDirection(locale) === 'rtl'`.

### `resolveLocale(requested, available, fallback): string`

Canonicalizes tags via `Intl.Locale`, tries exact match, then base-language match (e.g. `fr-FR` → `fr-TN`), then `fallback`.

### `negotiateLocale(acceptLanguage, available, fallback): string`

Parses an HTTP `Accept-Language` header, honours `q` values (ignoring `q=0`), preserves header order for equal weights, and returns the best supported locale or `fallback`.

## Intl and layout helpers

### `normalizeIntlLocale(locale, numberingSystem?): string`

Builds a canonical BCP 47 tag with `-u-nu-<system>` where applicable, e.g. `normalizeIntlLocale('ar-TN', 'latn')` → `'ar-TN-u-nu-latn'`.

### `createFormatters(localeTag): IntlFormatters`

Returns `{ formatNumber, formatCurrency, formatDate, formatList }`, backed by a bounded LRU-style cache (250 entries) to avoid constructing `Intl` instances on every render.

### `directional(isRtl, ltrValue, rtlValue): T`

Selects the value for the active direction, e.g. `directional(isRtl, '→', '←')`.

### `mirrorClass(isRtl, base, rtlVariant): string`

Appends `rtlVariant` only when `isRtl` is true, e.g. `mirrorClass(isRtl, 'flex', 'flex-row-reverse')`.

## React hooks

### `useMounted(): boolean`

`false` during SSR and the first client render, `true` after the first commit. Use it to gate derived animation styles (for example Framer Motion transform values whose float representation differs between Node and browsers), while still rendering markup and text on the server.

### `useMediaQuery(query: string, defaultValue = false): boolean`

SSR-safe subscription to a CSS media query using `addEventListener`/`removeEventListener` when available and legacy `addListener`/`removeListener` otherwise. All listeners are removed on unmount.

### `useDeviceCapabilities(): DeviceCapabilities`

Returns `{ mobile, reducedMotion, finePointer }` from `(max-width: 767px)`, `(prefers-reduced-motion: reduce)`, and `(hover: hover) and (pointer: fine)`. SSR defaults are all `false`.

## Types

`Dictionary`, `Direction`, `Direction` values, `NumberingSystem`, `I18nConfig`, `I18nProviderProps`, `I18nContextValue`, `I18nBundle`, `DefinedI18n`, `IntlFormatters`, `PersistenceMode`, `DeviceCapabilities`.
