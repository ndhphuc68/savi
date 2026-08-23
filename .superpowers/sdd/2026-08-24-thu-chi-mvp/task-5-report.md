# Task 5 report — Shared finance UI and transaction form

## Delivered

- Added reusable labeled `FormField`, signed `AmountText`, type-aware active `CategoryPicker`, and React Hook Form/Zod `TransactionForm` components.
- The form defaults new entries to `Chi` and today, validates positive whole-number amounts, uses `z.input`/`z.output`, trims notes, clears incompatible categories after a type change, and preserves values on validation or save failures.
- Added a root-stack `/transaction-form` route for create/edit. It queries only active categories and calls the Task 3 `createTransaction`/`updateTransaction` services; it never writes transactions through Drizzle directly.
- Moved the existing tab routes into a transparent `(tabs)` group so the form is a stack destination rather than a bottom-tab item. Onboarding was moved out of the routes directory to avoid making it an accidental stack route; web retains the existing SQLite-unsupported screen guard.
- Added component interaction tests for the default state, category invalidation, date/note output, pending save behavior, and safe failed-save retention.

## Changed files

- `src/components/finance/form-field.tsx`
- `src/components/finance/amount-text.tsx`
- `src/components/finance/category-picker.tsx`
- `src/components/finance/transaction-form.tsx`
- `src/components/finance/__tests__/transaction-form.test.tsx`
- `src/app/transaction-form.tsx`
- `src/app/(tabs)/_layout.tsx` and the moved tab screens
- `src/app/_layout.tsx`
- `src/components/onboarding.tsx` (moved from the route directory)
- `src/lib/validation/transaction-schema.ts`

## Verification

```text
# Red phase
npm test -- --runTestsByPath src/components/finance/__tests__/transaction-form.test.tsx
FAIL: transaction-form module did not exist.

# Focused green phase
npm test -- --runTestsByPath src/components/finance/__tests__/transaction-form.test.tsx
PASS: 5 tests.

# Final verification
npx tsc --noEmit
PASS (exit 0)

npm test -- --runInBand
PASS: 7 suites, 45 tests, 0 failures.

npm run lint
PASS (exit 0) with two pre-existing warnings in the legacy transaction screen and balance helper.

git diff --check
PASS (exit 0)
```

Node printed its standard experimental `node:sqlite` warning while running the existing real-SQLite suites.

## Concerns

- Native device checks for small/large screens, landscape, Dynamic Type, and both color themes were not available in this terminal session.
- The existing legacy transaction tab still contains its pre-Task-5 direct-Drizzle form. The supplied plan assigns its replacement and form navigation to Task 6; this task adds the service-only stack form it will use.
- Unrelated `package.json`, `package-lock.json`, `tsconfig.json`, and `.codegraph/` working-tree changes remain excluded from this task.

## Fix round 1 — Archived category invalidation

### Delivered

- Updated the shared transaction form so a non-empty selected category ID that is absent from the current active category list is treated as incompatible when the transaction type changes.
- The form now clears that stale ID and shows the existing category mismatch error, requiring a new active category.
- Added a regression test covering edit mode with an archived category omitted from the active list.

### Verification

```text
# Red phase
npm test -- --runTestsByPath src/components/finance/__tests__/transaction-form.test.tsx
FAIL: archived edit category did not show the mismatch error.

# Focused green verification
npm test -- --runTestsByPath src/components/finance/__tests__/transaction-form.test.tsx
PASS: 6 tests.

# Full verification
npm test -- --runInBand
PASS: 7 suites, 46 tests, 0 failures.

npx tsc --noEmit
PASS (exit 0)

npm run lint
PASS (exit 0) with the same two pre-existing warnings in the legacy transaction screen and balance helper.
```
