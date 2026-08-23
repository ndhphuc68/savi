# Task 4 report — Read query layer and onboarding

## Delivered

- Added read-only finance queries for the primary account, monthly income/expense/net summary, and filtered newest-first transaction rows. Transaction rows include account/category metadata, note fallback, and signed display amounts.
- Added real in-memory SQLite coverage for empty results, month boundaries, summary signs, ordering, type/category filters, and display metadata.
- Added native onboarding that inserts one `Tài khoản chính` account in `VND`, stores the opening balance/date without creating a transaction, preserves entered values on failure, and shows a safe database error.
- Added a native live-query account gate: loading and error states precede onboarding or the overview; web keeps the existing SQLite-unsupported tab behavior without querying the database.
- Replaced the Expo starter home with a minimal overview placeholder; transaction form/list UI remains out of scope.

## Changed files

- `src/lib/queries/finance-queries.ts`
- `src/lib/queries/__tests__/finance-queries.test.ts`
- `src/app/onboarding.tsx`
- `src/app/_layout.tsx`
- `src/app/index.tsx`
- `.superpowers/sdd/2026-08-24-thu-chi-mvp/task-4-report.md`

## Verification

```text
# Red phase
npm test -- --runTestsByPath src/lib/queries/__tests__/finance-queries.test.ts
FAIL: finance-queries module did not yet exist.

# Focused green phase
npm test -- --runTestsByPath src/lib/queries/__tests__/finance-queries.test.ts
PASS: 4 tests.

# Final verification
npm test -- --runInBand
PASS: 6 suites, 40 tests, 0 failures.

npx tsc --noEmit
PASS (exit 0)

npm run lint
PASS (exit 0) with two pre-existing warnings in src/app/transactions.tsx and src/domain/balance.ts.

git diff --check
PASS (exit 0)
```

Node emitted its standard experimental warning for `node:sqlite`; the tests intentionally use Node's real in-memory SQLite engine through a thin Expo-compatible read adapter.

## Review notes and concerns

- The onboarding form uses the exact required helper copy and retains the entered balance/date after validation or database failure.
- The existing migration hook seeds categories; onboarding only writes the primary account, so the opening balance is not represented as an income transaction.
- `package.json`, `package-lock.json`, `tsconfig.json`, and `.codegraph/` were unrelated working-tree changes and remain unstaged.
- Native device/manual onboarding QA was not run in this terminal-only session.
