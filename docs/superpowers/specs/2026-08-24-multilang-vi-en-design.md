# Savi Multilanguage Design

Date: 2026-08-24
Status: Implemented for MVP strings touched by the Thu Chi finish pass

## Goal

Savi defaults to Vietnamese with diacritics and keeps English available as the first fallback language.

## Decisions

- Default locale is `vi`.
- Supported locales are `vi` and `en`.
- User-facing strings owned by shared finance primitives and the updated MVP screens come from `src/lib/i18n/translations.ts`.
- The translation helper is intentionally small for MVP: `t(key, locale?, params?)`.
- Vietnamese strings must be stored as UTF-8 with proper diacritics, not ASCII approximations and not mojibake.
- English strings live beside Vietnamese strings so tests can verify both languages without a runtime settings UI.

## Date Handling

Finance tests and date parsing use UTC helpers in `src/lib/date/utc.ts`. A `YYYY-MM-DD` input maps to midnight UTC for that calendar date, making validation and month-boundary tests independent of the machine timezone.
