# Task 3 report — Atomic transaction and category services

## Delivered

- Added `src/domain/transaction-service.ts` with atomic create, update, and delete operations. Each operation validates records before writing and updates `accounts.balance` inside the same SQLite transaction using the Task 1 effective-delta helpers.
- Added typed `DomainError` codes and user-safe messages in `src/domain/errors.ts`.
- Added `src/domain/category-service.ts` for user-category creation, archiving, deletion of unused categories, automatic archiving of used categories, and active-category selection that excludes archived rows.
- Added real isolated SQLite tests, with the Expo SQLite client boundary adapted to Node 24's in-memory SQLite implementation.

## Changed files

- `src/domain/errors.ts`
- `src/domain/transaction-service.ts`
- `src/domain/category-service.ts`
- `src/domain/__tests__/transaction-service.test.ts`
- `src/domain/__tests__/category-service.test.ts`
- `.superpowers/sdd/2026-08-24-thu-chi-mvp/task-3-report.md`

## Test and check output

Red phase:

```text
npm test -- --runTestsByPath src/domain/__tests__/transaction-service.test.ts src/domain/__tests__/category-service.test.ts
FAIL: the required transaction/category service modules did not yet exist.
```

Focused green verification:

```text
npm test -- --runTestsByPath src/domain/__tests__/transaction-service.test.ts src/domain/__tests__/category-service.test.ts
PASS: 2 suites, 14 tests.
```

Final verification:

```text
npx tsc --noEmit
PASS (exit 0)

npm test -- --runInBand
PASS: 5 suites, 31 tests, 0 failures.

npm run lint
PASS (exit 0) with 2 pre-existing warnings in src/app/transactions.tsx and src/domain/balance.ts.

git diff --check
PASS (exit 0)
```

Node emitted its standard experimental warning for `node:sqlite`; the fixture intentionally uses this built-in module so tests exercise real SQLite transaction and rollback behavior without adding a dependency.

## Self-review

- Create, update, and delete validate account/category/transaction records and reject invalid amounts, archived categories, and category/type mismatches with typed, user-safe domain errors.
- Amounts are persisted as positive integers; type controls the signed effective balance delta.
- Create/update/delete mutate the transaction row and account balance together in `withTransactionSync`; the rollback test forces a balance-write failure and verifies that the transaction insert is undone.
- Updates use `getTransactionUpdateDelta` for changes within an account and correctly reverse/apply deltas when a transaction changes accounts.
- System categories cannot be archived or deleted. Unused user categories are deleted; used user categories are archived while historical transaction rows retain their category references.
- `listActiveCategories` filters `archived_at IS NULL` for future transaction selection. Screens were intentionally not changed, per the task brief.
- No unrelated working-tree changes were staged: `package.json`, `package-lock.json`, `tsconfig.json`, and `.codegraph/` remain preserved and outside this task.

## Concerns

- The repository has two existing lint warnings outside Task 3.
- The untouched working tree contains unrelated dependency/configuration changes and `.codegraph/`; they are deliberately excluded from the task commit.

---

## Fix round 1 — Duplicate categories and rollback coverage

### Delivered

- Duplicate category names are translated from SQLite's unique-constraint failure into `DomainError('CATEGORY_NAME_TAKEN')` with the user-safe message: “A category with this name already exists.”
- `archiveCategory` now uses an explicit `archivedAt !== null` guard.
- Added isolated SQLite regression coverage for updates across accounts with distinct opening dates, and for update/delete rollback when the balance write fails.
- Screens remain untouched; the direct-write UI migration is deferred to Tasks 5–6.

### Commands and output

```text
# Red phase
npm test -- --runTestsByPath src/domain/__tests__/transaction-service.test.ts src/domain/__tests__/category-service.test.ts
FAIL: duplicate-category regression received raw SQLite code ERR_SQLITE_ERROR.

# Focused green verification
npm test -- --runTestsByPath src/domain/__tests__/transaction-service.test.ts src/domain/__tests__/category-service.test.ts
PASS: 2 suites, 18 tests, 0 failures.

npx tsc --noEmit
PASS (exit 0)

npm test -- --runInBand
PASS: 5 suites, 35 tests, 0 failures.

npm run lint
PASS (exit 0) with the same 2 pre-existing warnings in src/app/transactions.tsx and src/domain/balance.ts.

git diff --check
PASS (exit 0)
```

### Self-review and concerns

- The duplicate-name translator uses the SQLite constraint text rather than `instanceof Error`, because the Jest-native SQLite error crosses a realm boundary and fails that identity check.
- Transfer updates calculate the reversal with the source account’s opening date and the new delta with the destination account’s opening date.
- Rollback tests use real SQLite triggers and verify both the account balance and transaction row remain unchanged after failure.
- Node continues to emit its standard experimental `node:sqlite` warning; no new lint errors were introduced.
