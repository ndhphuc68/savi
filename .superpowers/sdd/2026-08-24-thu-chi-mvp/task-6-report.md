# Task 6 Report - Transaction List, Filters, Edit, Delete

## Status

Implemented in the active route `src/app/(tabs)/transactions.tsx`.

## Summary

- Replaced the starter transaction form/list with a query-backed monthly transaction list.
- Added date-grouped rows with category icon/name, note fallback, account/date metadata, signed VND amounts, edit navigation, and an explicit delete button.
- Added month navigation and a modal filter sheet for type and category filters.
- Added the required loading and empty states, including the exact empty copy: `Chưa có giao dịch nào trong tháng này.`
- Kept transaction writes routed through Task 3 services: create/update remain in `transaction-form`, and delete uses `deleteTransaction`.
- Added `listTransactionCategories` to the finance query layer for filter options.
- Added focused Jest coverage for the screen empty CTA, transaction row actions, month picker, filter sheet, and category query.
- Aligned Jest types with the installed Jest 29 stack and added `nativewind-env.d.ts` to TypeScript includes so the new NativeWind class props typecheck.
- Cleaned an existing lint warning in `src/domain/balance.ts`.

## Verification

- `npm test` - pass, 11 suites / 51 tests.
- `npm exec tsc -- --noEmit` - pass.
- `npm run lint` - pass.

## Concerns

- Jest emits Node's experimental SQLite warning during the full test run; tests still pass.
- I did not commit the untracked `.codegraph/` directory because it appears unrelated to Task 6.
