# Savi

Savi is an offline-first personal finance MVP for one primary VND account. It supports onboarding with an opening balance, local income/expense transactions, monthly summaries, filtered transaction history, and category lifecycle management.

## MVP Scope

- One primary account named `Tài khoản chính`, currency `VND`.
- `openingBalance` is the real balance at `openingBalanceDate`; it is not stored as an income transaction.
- Transactions always store a positive integer `amount`; direction is stored in `type` (`income` or `expense`).
- `accounts.balance` is a cached current balance. The transaction service, not screens, updates it in the same SQLite transaction as create/update/delete writes.
- Transactions dated before `openingBalanceDate` remain in history but do not affect current balance.
- System categories cannot be deleted. User categories are deleted only when unused; used categories are archived so historical rows keep their labels.

## Tech Stack

- Expo SDK 57, React Native 0.86, Expo Router
- `expo-sqlite` with Drizzle ORM
- React Hook Form and Zod
- Zustand for the app lock store
- NativeWind/Lumen-style React Native UI primitives
- Jest with `jest-expo`

## Language

The default locale is Vietnamese (`vi`) with proper diacritics. English (`en`) translations are available in `src/lib/i18n/translations.ts` as the first fallback language.

## Local Development

```bash
npm install
npx expo start
```

Useful checks:

```bash
npm test -- --coverage
npx tsc --noEmit
npx expo lint
```

Generate database migrations after schema changes:

```bash
npx drizzle-kit generate
```

## Web Limitation

Finance flows depend on SQLite. In this project, web intentionally renders `WebDbUnsupportedNotice` for database-backed screens because the current `expo-sqlite` web backend is not a supported target for the MVP. Use iOS, Android, or an Expo development build for the full app.

## Architecture Notes

Domain services in `src/domain` own financial writes and balance deltas. Query helpers in `src/lib/queries/finance-queries.ts` own read aggregation for account, month summary, category options, transaction lists, and recent transactions. Screens should call these layers instead of writing directly to `transactions` or mutating `accounts.balance`.
