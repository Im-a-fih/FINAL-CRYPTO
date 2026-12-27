# Security Policy

## Supported versions

| Version | Supported |
|---|---|
| 0.1.x | Yes |

The publishable package is `packages/rtl-i18n` (`@im-a-fih/rtl-i18n-react`). The `apps/otc-desk` workspace is a demonstration application and is not intended for production deployment as-is.

## Reporting a vulnerability

**Please do not open a public issue for a security vulnerability.**

Use GitHub's private vulnerability reporting on this repository (**Security → Report a vulnerability**) or email `huriafishy@gmail.com` with:

- affected version and file/function,
- reproduction or proof of concept,
- impact assessment,
- suggested fix, if any.

We will acknowledge reports within **7 days** and aim to provide a substantive response within **30 days**. Fixes will be released as a patch version with a security advisory credited to the reporter unless they prefer anonymity.

## Security practices in this repository

- Zero runtime dependencies in the library; React is the only required peer dependency.
- No secrets, credentials, or personal data are committed (`.gitignore` excludes `.env*`, `*.pem`, `*.key`, `cookies.txt`).
- CI runs typecheck, tests, and builds on every pull request; Dependabot monitors npm dependencies and GitHub Actions.
- OpenSSF Scorecard runs on a weekly schedule and on pushes to `main` (published as a public badge only; we do not game or manipulate scores).
- npm releases are built from tagged commits with npm provenance enabled.

## Scope notes

This library manipulates `document.documentElement` attributes (`lang`, `dir`, `data-locale`) and reads/writes a configured `localStorage` key or cookie. Consumers should treat locale strings from untrusted input as data: always validate against `config.locales` (the provider does this for `setLocale`) before using them in DOM attributes or formatting calls.
