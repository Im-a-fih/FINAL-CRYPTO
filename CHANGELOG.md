# Changelog

All notable changes to this repository are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-27 (pre-publication; npm release pending authentication)

### Added

- Extracted the reusable i18n/RTL core from `apps/otc-desk` into the publishable `@im-a-fih/rtl-i18n-react` library (ESM + CJS + `.d.ts`, zero runtime dependencies, React >= 18.2.0 peer).
- `createI18n()` / `defineI18n()` with compile-time and runtime validation of typed dictionaries and locale sets.
- Hydration-safe `I18nProvider`, `useI18n`, `useDirection` with `localStorage`/cookie/both/disabled persistence, `initialLocale` support, and document attribute sync with cleanup.
- BCP 47 direction detection (`Intl.Locale.getTextInfo`, script and language fallbacks), `resolveLocale`, and `Accept-Language` negotiation with q-values.
- Cached `Intl` formatters with configurable Unicode numbering system (`normalizeIntlLocale`, `createFormatters`), plus `directional` and `mirrorClass`.
- SSR-safe `useMounted`, `useMediaQuery`, and `useDeviceCapabilities` with full listener cleanup.
- 34 Vitest tests covering direction, Intl formatting, config validation, SSR hydration, persistence, and hooks.
- Refactored `apps/otc-desk` to consume the library while preserving its `useLang()` / `useNumberFormat()` API and application behavior.
- Documentation (`README.md`, `docs/API.md`, `docs/ARCHITECTURE.md`), MIT license, contributing/governance/security policies, CI, Dependabot, release and OpenSSF Scorecard workflows.

