# Expo Personal Finance App — Foundation Setup

**Date:** 2026-08-23
**Status:** Approved

## Goal

Set up the foundation for a personal finance management app on Expo (SDK 57): local-only data storage (no backend), NativeWind + shadcn-style components for UI, and a schema designed so that a future "sync via code between devices" feature doesn't require reworking the data model.

## Scope

In scope:
- NativeWind (Tailwind) integration into the existing Expo Router + TypeScript template
- React Native Reusables (shadcn-style components) as the UI component layer
- Local SQLite database via `expo-sqlite` + Drizzle ORM, with an initial schema for accounts/categories/transactions
- Form handling (React Hook Form + Zod)
- Charting for spending/income reports (Skia + Victory Native)
- Lightweight UI state (Zustand) — kept separate from financial data, which lives in SQLite
- App Lock via biometrics (Face ID/Touch ID) gating the root layout
- A small demo screen proving the full pipeline (SQLite → Drizzle → NativeWind UI) works end to end

Out of scope (explicitly deferred):
- The actual cross-device sync mechanism (network/relay, conflict resolution) — only the schema is prepared for it (UUID ids, `updatedAt` timestamps)
- Full business features: budgets, recurring transactions, multi-currency conversion
- Automated test suite — verification for this setup task is manual (run the demo screen)

## Libraries

| Group | Package(s) | Why |
|---|---|---|
| Styling | `nativewind`, `tailwindcss` | Tailwind for RN; project already ships a `global.css` with font vars |
| UI components | React Native Reusables (`rn-primitives` + generated components) | shadcn-style, copy-in components built on NativeWind, fully customizable |
| Icons | `lucide-react-native` | Standard icon set paired with RN Reusables |
| Local DB | `expo-sqlite`, `drizzle-orm`, `drizzle-kit` | Relational, migratable, exportable — needed for future sync |
| Forms | `react-hook-form`, `zod`, `@hookform/resolvers` | Schema validation, integrates with RN Reusables form inputs |
| Charts | `@shopify/react-native-skia`, `victory-native` | Smooth pie/line/bar charts for spending reports |
| State (UI-only) | `zustand` | Theme, filters, app-lock UI state — not financial data |
| App Lock | `expo-local-authentication`, `expo-secure-store` | Biometric gate + secure storage of lock state |
| Dates | `date-fns` | Date formatting and period calculations for reports |

## Configuration changes

- `tailwind.config.js` — new, content globs over `src/**/*.{ts,tsx}`
- `src/global.css` — add `@tailwind base/components/utilities`, keep existing `:root` font vars
- `babel.config.js` — new, extends `babel-preset-expo` + `nativewind/babel`
- `metro.config.js` — new, wraps Expo's default config with `withNativeWind`
- `nativewind-env.d.ts` — new, `/// <reference types="nativewind/types" />`
- `app.json` — no plugin changes needed; `expo-sqlite` and `expo-local-authentication` register via their own config plugins automatically on prebuild
- `tsconfig.json` — unchanged aside from picking up the new `.d.ts` file via existing `include` glob

## Project structure

```
src/
  db/
    schema.ts        # Drizzle schema: accounts, categories, transactions
    client.ts         # expo-sqlite + drizzle client init, migration runner
    migrations/       # drizzle-kit generated SQL
  stores/
    ui-store.ts       # zustand: theme, active filters
    lock-store.ts      # zustand: app-lock enabled/unlocked state
  components/ui/       # React Native Reusables components (button, input, card, sheet, ...)
  features/            # empty for now; future home for transactions/accounts/reports
```

## Data model (initial)

Designed with UUID primary keys and `updatedAt` timestamps from day one, so a future sync-by-code feature can diff records by timestamp without a schema migration.

- **accounts**: `id` (uuid), `name`, `balance`, `currency`, `createdAt`
- **categories**: `id` (uuid), `name`, `icon`, `type` (`income` | `expense`)
- **transactions**: `id` (uuid), `accountId` (fk), `categoryId` (fk), `amount`, `note`, `date`, `createdAt`, `updatedAt`

## App Lock flow

Root layout (`_layout.tsx`) reads `lock-store`. If app-lock is enabled (flag persisted via `expo-secure-store`) and the session is not yet unlocked, render a lock screen that calls `expo-local-authentication` before rendering the app's actual content.

## Verification

Since this is a foundation/setup task rather than a feature with business logic, verification is manual:
1. `npx expo start` runs without config errors.
2. A demo screen renders a list of accounts read from SQLite through Drizzle, styled with NativeWind classes and at least one RN Reusables component (e.g. `Button`, `Card`) — confirming the full pipeline SQLite → Drizzle → NativeWind UI works, not just that packages installed cleanly.
3. Toggling app lock in the demo screen triggers the biometric prompt via `expo-local-authentication`.
