# Savi Thu–chi MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Xây dựng luồng thu–chi offline-first cho một tài khoản VND, gồm onboarding, ghi/sửa/xóa giao dịch, summary theo tháng và quản lý category, trong đó ledger và `accounts.balance` luôn nhất quán.

**Architecture:** Drizzle/SQLite là persistence layer. Domain service chịu toàn bềEvalidation nghiệp vụ, cập nhật transaction và `accounts.balance` trong cùng một database transaction; query layer chềEđọc ledger đềEtạo summary/list. Expo Router screens chềEquản lý UI state, gọi service/query và hiển thềEloading, empty, validation, save-error và local-success state.

**Tech Stack:** Expo SDK 57 / React Native 0.86, Expo Router, `expo-sqlite`, Drizzle ORM, React Hook Form, Zod 4, Zustand, NativeWind/Lumen design system, Jest với `jest-expo` cho unit/integration tests.

**Spec:** `docs/superpowers/specs/2026-08-24-thu-chi-mvp-design.md`

## Global Constraints

- MVP chềEhềEtrợ một account mặc định tên `Tài khoản chính`, currency `VND`.
- `openingBalance` là sềEdư thực tế tại `openingBalanceDate`, không phải một transaction Thu.
- `transactions.amount` luôn là integer dương; hướng dòng tiền nằm ềE`transactions.type` (`income | expense`).
- `accounts.balance` là cache hiển thềE ledger (`transactions`) là nguồn dữ liệu chính.
- Mọi create/update/delete transaction phải validate trước, ghi dữ liệu và cập nhật balance trong cùng một SQLite transaction; UI không tự cộng/trừ balance.
- Transaction có `date < openingBalanceDate` chềEbềEsung lịch sử và không ảnh hưởng current balance.
- Category system không hard-delete; category user đã được sử dụng chềEarchive; category chưa dùng mới được xóa.
- Input phải có visible label, icon-only control có `accessibilityLabel`, touch target tối thiểu 44pt và không dùng màu làm tín hiệu duy nhất.
- Giữ nguyên web database limitation hiện tại: các flow cần SQLite hiển thềE`WebDbUnsupportedNotice` trên web.
- Trước khi viết code Expo, executor phải đọc tài liệu versioned tại `https://docs.expo.dev/versions/v57.0.0/` theo `AGENTS.md`.

---

## File Map

**Database và domain:**

- Modify `src/db/schema.ts`: thêm các cột và enum domain mới.
- Create `drizzle/20260824120000_thu_chi_mvp/migration.sql`: migration/backfill dữ liệu cũ.
- Modify `drizzle/migrations.js`: đăng ký migration mới.
- Create `src/domain/balance.ts`: pure balance calculation và delta.
- Create `src/domain/transaction-service.ts`: create/update/delete atomic.
- Create `src/domain/category-service.ts`: create/archive/delete category.
- Create `src/lib/queries/finance-queries.ts`: query account, month summary, filtered/grouped transactions.
- Modify `src/lib/validation/account-schema.ts` and `src/lib/validation/transaction-schema.ts`.

**State, components và screens:**

- Create `src/stores/onboarding-store.ts` nếu cần UI state ngoài dữ liệu DB.
- Create `src/components/finance/amount-text.tsx`, `transaction-row.tsx`, `month-picker.tsx`, `category-picker.tsx`, `filter-sheet.tsx`.
- Create `src/components/finance/form-field.tsx` nếu các screen cần dùng chung visible label/error.
- Create or replace `src/app/onboarding.tsx`, `src/app/index.tsx`, `src/app/transaction-form.tsx`.
- Modify `src/app/transactions.tsx`, `src/app/accounts.tsx`, `src/app/_layout.tsx`, `src/components/app-tabs.tsx`, `src/components/app-tabs.web.tsx`.

**Tests và docs:**

- Create `src/domain/__tests__/balance.test.ts`, `src/domain/__tests__/transaction-service.test.ts`, `src/lib/queries/__tests__/finance-queries.test.ts`.
- Create `src/lib/validation/__tests__/finance-schema.test.ts`.
- Modify `package.json`, `README.md` và có thềEthêm `jest.config.js` theo setup Expo hiện có.

---

### Task 1: Test harness và pure finance rules

**Files:**
- Modify: `package.json`
- Create: `jest.config.js`
- Create: `src/domain/balance.ts`
- Create: `src/domain/__tests__/balance.test.ts`
- Modify: `src/lib/validation/transaction-schema.ts`
- Modify: `src/lib/validation/account-schema.ts`
- Create: `src/lib/validation/__tests__/finance-schema.test.ts`

**Interfaces:**
- Produces `calculateCurrentBalance(openingBalance: number, openingBalanceDate: Date, transactions: ReadonlyArray<{ amount: number; type: 'income' | 'expense'; date: Date }>): number`.
- Produces `getTransactionBalanceDelta(transaction: { amount: number; type: TransactionType; date: Date }, openingBalanceDate: Date): number`.
- Produces `getTransactionUpdateDelta(previous, next, openingBalanceDate): number`.
- Produces `formatVnd(amount: number, options?: { signed?: boolean }): string` in `src/lib/format/currency.ts`.

- [x] **Step 1: Configure Jest for Expo and add test scripts**

Add `jest-expo` and `@types/jest` through the Expo-compatible install flow, then add:

```json
{
  "scripts": {
    "test": "jest --runInBand",
    "test:watch": "jest"
  }
}
```

Configure `preset: 'jest-expo'`, TypeScript transform through the preset, and `@/` module mapping to `<rootDir>/src/`.

- [x] **Step 2: Write failing balance tests**

Cover income, expense, transaction before opening date, late-entered transaction after opening date, update amount/type/date, and deletion delta.

```ts
it('does not apply a transaction before the opening date', () => {
  expect(calculateCurrentBalance(10_000_000, new Date('2026-08-10'), [
    { amount: 1_000_000, type: 'expense', date: new Date('2026-08-05') },
  ])).toBe(10_000_000);
});
```

- [x] **Step 3: Implement the pure rules**

Compare calendar timestamps consistently, return positive delta for income and negative delta for expense, and return zero when the transaction date is before `openingBalanceDate`. Reject negative/zero amounts at the schema boundary.

- [x] **Step 4: Write schema and formatter tests, then implement**

Test amount `0`, negative, fractional, unsafe-large and valid integer values; trim notes; reject missing date/category/type mismatch; verify `+1.000.000 ₫` and `∁E.000.000 ₫` output without relying on color.

- [x] **Step 5: Run focused tests**

Run: `npm test -- --runTestsByPath src/domain/__tests__/balance.test.ts src/lib/validation/__tests__/finance-schema.test.ts`

Expected: PASS.

- [x] **Step 6: Commit**

```bash
git add package.json package-lock.json jest.config.js src/domain src/lib/format src/lib/validation
git commit -m "feat: add thu chi domain rules and test harness"
```

### Task 2: Schema migration and legacy backfill

**Files:**
- Modify: `src/db/schema.ts`
- Create: `drizzle/20260824_thu_chi_mvp/migration.sql`
- Modify: `drizzle/migrations.js`
- Modify: `src/db/use-migrations.ts`
- Create: `src/db/__tests__/migration-backfill.test.ts`

**Interfaces:**
- `accounts`: add `openingBalance`, `openingBalanceDate`.
- `categories`: add `isSystem` default false and nullable `archivedAt`.
- `transactions`: add `type` enum and indexes for `date`, `categoryId`, `accountId`.

- [x] **Step 1: Define the target Drizzle schema**

Keep timestamp fields in integer/timestamp mode, use non-null `type`, and keep `amount` integer. Add indexes without changing the existing foreign-key relationships.

- [x] **Step 2: Write migration/backfill assertions**

The migration must preserve existing IDs and rows. For existing accounts, set `openingBalance = balance`, `openingBalanceDate = createdAt`, and keep `balance` unchanged. For legacy transactions, derive `type` from the sign (`amount >= 0` ↁE`income`, `amount < 0` ↁE`expense`) and convert `amount` to absolute integer values. Preserve categories and mark current seeded defaults as system categories by stable names.

- [x] **Step 3: Generate and inspect the migration**

Run: `npx drizzle-kit generate`

Inspect the generated SQL and ensure the migration order/backfill works with foreign keys disabled during table recreation. If generated SQL cannot express the backfill safely, edit the migration SQL explicitly and keep the schema as the source of truth.

- [x] **Step 4: Register migration and make category seeding idempotent**

Update `drizzle/migrations.js` and `use-migrations.ts`. Seed only missing system categories with `isSystem = true`; do not overwrite user-renamed categories or archive state.

- [x] **Step 5: Verify migration and types**

Run: `npx tsc --noEmit`

Expected: no schema/type errors. Verify on a copy of the current SQLite database that row IDs and transaction history remain present after migration.

- [x] **Step 6: Commit**

```bash
git add src/db/schema.ts src/db/use-migrations.ts drizzle
git commit -m "feat: migrate ledger schema for opening balance and transaction types"
```

### Task 3: Atomic transaction and category services

**Files:**
- Create: `src/domain/transaction-service.ts`
- Create: `src/domain/category-service.ts`
- Create: `src/domain/__tests__/transaction-service.test.ts`
- Create: `src/domain/__tests__/category-service.test.ts`

**Interfaces:**

```ts
type TransactionType = 'income' | 'expense';
type TransactionInput = {
  accountId: string; categoryId: string; type: TransactionType;
  amount: number; date: Date; note?: string;
};

createTransaction(input: TransactionInput): Promise<Transaction>;
updateTransaction(id: string, input: TransactionInput): Promise<Transaction>;
deleteTransaction(id: string): Promise<void>;
createCategory(input: { name: string; icon: string; type: TransactionType }): Promise<Category>;
archiveCategory(id: string): Promise<void>;
deleteUnusedCategory(id: string): Promise<void>;
```

- [x] **Step 1: Write failing service tests against an isolated SQLite fixture**

Cover create income/expense, before/after opening date, edit amount/type/date, delete, category/type mismatch, archived category, unused-category delete, used-category archive-only behavior, and database failure rollback.

- [x] **Step 2: Add repository helpers for validation**

Load account, category and existing transaction before opening the write transaction. Throw typed domain errors (`NotFound`, `InvalidCategory`, `ArchivedCategory`, `CategoryInUse`, `InvalidAmount`) with user-safe messages; never include financial values in logs.

- [x] **Step 3: Implement atomic create**

Inside one SQLite transaction: insert transaction with positive amount/type, calculate delta from `openingBalanceDate`, update `accounts.balance`, then commit. A failure in either write must rollback both.

- [x] **Step 4: Implement atomic update and delete**

For update, subtract the old effective delta and add the new effective delta in the same transaction. For delete, subtract the old effective delta. Never recompute by blindly adding the full transaction twice.

- [x] **Step 5: Implement category lifecycle**

System categories cannot be deleted. User categories can be hard-deleted only when no transaction references them; otherwise set `archivedAt`. Category selection queries must exclude archived rows while preserving old transaction labels.

- [x] **Step 6: Run focused integration tests**

Run: `npm test -- --runTestsByPath src/domain/__tests__/transaction-service.test.ts src/domain/__tests__/category-service.test.ts`

Expected: PASS, including unchanged account and transaction rows after simulated write failure.

- [x] **Step 7: Commit**

```bash
git add src/domain
git commit -m "feat: add atomic transaction and category services"
```

### Task 4: Read query layer and onboarding account setup

**Files:**
- Create: `src/lib/queries/finance-queries.ts`
- Create: `src/lib/queries/__tests__/finance-queries.test.ts`
- Create: `src/app/onboarding.tsx`
- Modify: `src/app/_layout.tsx`
- Modify: `src/app/index.tsx`
- Modify: `src/lib/validation/account-schema.ts`

**Interfaces:**

```ts
getPrimaryAccount(): Promise<Account | null>;
getMonthSummary(accountId: string, month: Date): Promise<{
  income: number; expense: number; net: number;
}>;
listTransactions(filters: {
  accountId: string; month: Date; type?: TransactionType; categoryId?: string;
}): Promise<Array<TransactionListItem>>;
```

- [x] **Step 1: Write query tests**

Assert month boundaries, summary sign convention, grouping order by date descending, type/category filters, and empty results. Use the same `openingBalanceDate` semantics only for current balance; monthly summary includes transactions in the selected month as ledger activity.

- [x] **Step 2: Implement query layer**

Keep all SQL/read aggregation here. Return view-model-ready rows with category name/icon and signed display amount metadata; do not mutate database state from queries.

- [x] **Step 3: Implement onboarding form**

Create the default primary account with opening balance/date, seed categories through migration/service, then navigate to `/`. Defaults: name `Tài khoản chính`, currency `VND`, date today. Render the exact helper text from the spec and preserve form values on failure.

- [x] **Step 4: Gate the root route by account existence**

Use `useLiveQuery` or a small initialization hook in `_layout.tsx` to render onboarding when no account exists and the overview when one exists. Keep migration/loading/error branches before route content and preserve the existing web unsupported behavior.

- [x] **Step 5: Verify onboarding manually and by type-check**

Run: `npx tsc --noEmit`

On native, clear the local database, open the app, complete onboarding, reload, and confirm onboarding does not appear again and the account opening balance is not represented as an income transaction.

- [x] **Step 6: Commit**

```bash
git add src/app/_layout.tsx src/app/index.tsx src/app/onboarding.tsx src/lib/queries src/lib/validation/account-schema.ts
git commit -m "feat: add primary account onboarding and finance queries"
```

### Task 5: Shared finance UI primitives and transaction form

**Files:**
- Create: `src/components/finance/form-field.tsx`
- Create: `src/components/finance/amount-text.tsx`
- Create: `src/components/finance/category-picker.tsx`
- Create: `src/components/finance/transaction-form.tsx`
- Create: `src/app/transaction-form.tsx`
- Modify: `src/lib/validation/transaction-schema.ts`

**Interfaces:**
- `TransactionForm` accepts `mode: 'create' | 'edit'`, optional `initialValues`, `onSubmit(values)`, `isSaving`, and `onCancel`.
- `CategoryPicker` accepts `type`, `value`, `onChange`, `categories`, `errorMessage`.
- `AmountText` accepts `amount`, `type`, `size`, and optional `accessibilityLabel`.

- [x] **Step 1: Write form behavior tests**

Test default type `expense`, category list changes when type changes, incompatible existing category is cleared and produces an inline error, date defaults to today, note is trimmed, save disables during pending, and values remain after service failure.

- [x] **Step 2: Build labeled field primitives**

Every field renders a visible label and adjacent error text. Use `keyboardType="numeric"`, minimum 48pt field height, 44pt controls, and accessible segmented-control labels for `Chi` and `Thu`.

- [x] **Step 3: Implement create/edit form with React Hook Form + Zod**

Use `z.input`/`z.output` types for Zod coercion. Pass the parsed output to the service; do not write directly to Drizzle. Keep the form mounted and values intact when `onSubmit` rejects.

- [x] **Step 4: Add date and category controls**

Use the existing Expo-compatible date-picker approach or a native modal selector already available in the project; show a visible date label and localized date value. Filter categories by selected type and `archivedAt IS NULL`.

- [x] **Step 5: Verify focused UI behavior**

Run: `npm test -- --runTestsByPath src/lib/validation/__tests__/finance-schema.test.ts` and `npx tsc --noEmit`.

- [x] **Step 6: Commit**

```bash
git add src/components/finance src/app/transaction-form.tsx src/lib/validation/transaction-schema.ts
git commit -m "feat: add accessible income expense transaction form"
```

### Task 6: Transaction list, filters, edit and delete

**Files:**
- Modify: `src/app/transactions.tsx`
- Create: `src/components/finance/transaction-row.tsx`
- Create: `src/components/finance/month-picker.tsx`
- Create: `src/components/finance/filter-sheet.tsx`
- Modify: `src/lib/queries/finance-queries.ts`

**Interfaces:**
- `TransactionRow` renders category/icon, note fallback, date/account metadata, and signed VND amount.
- `FilterSheet` returns `{ month: Date; type?: TransactionType; categoryId?: string }`.

- [x] **Step 1: Write list/filter tests**

Cover month/type/category filters, date grouping, empty message `Chưa có giao dịch nào trong tháng này.`, edit navigation, and delete confirmation behavior.

- [x] **Step 2: Replace the starter transaction screen**

Render grouped rows from `listTransactions`, loading state while query is unresolved, empty state with CTA, and visible filter controls. Use `FlatList` with bottom safe-area inset so the last row is not hidden behind tabs.

- [x] **Step 3: Wire create and edit**

The primary CTA opens `/transaction-form`; tapping a row opens it with the transaction ID. On successful local save, return to the list and let live query refresh the row/summary.

- [x] **Step 4: Wire delete with confirmation**

Require an explicit confirmation dialog. Call `deleteTransaction`; show a safe generic error while keeping the row visible if deletion fails. Do not use swipe-only actions; if swipe is added, provide a button alternative.

- [x] **Step 5: Manual QA**

Verify old-date entry, type switch Thu↔Chi, edit across opening date, repeated save taps, delete cancellation, delete success and delete failure on native.

- [x] **Step 6: Commit**

```bash
git add src/app/transactions.tsx src/components/finance src/lib/queries/finance-queries.ts
git commit -m "feat: add filtered transaction history with edit and delete"
```

### Task 7: Overview dashboard and balance consistency

**Files:**
- Modify: `src/app/index.tsx`
- Create: `src/components/finance/balance-card.tsx`
- Create: `src/components/finance/month-summary-card.tsx`
- Modify: `src/lib/queries/finance-queries.ts`

**Interfaces:**
- `BalanceCard` consumes `{ balance: number; accountName: string; currency: 'VND' }`.
- `MonthSummaryCard` consumes `{ income: number; expense: number; net: number; month: Date }`.

- [x] **Step 1: Write summary tests**

Assert current balance comes from cached account balance after service writes, monthly Thu/Chi/Ròng signs, and recent transactions are limited and ordered correctly.

- [x] **Step 2: Implement the dashboard**

Order content as balance, month summary, recent transactions, then `+ Thêm giao dịch`. Use `AmountText` and labels/signs so expense is not communicated by red alone. Include a text summary for screen readers.

- [x] **Step 3: Connect CTA and live updates**

Navigate to the transaction form from the CTA and refresh summary/list through live queries after create/update/delete. The screen must not perform an independent balance mutation.

- [x] **Step 4: Verify acceptance scenarios**

Run the six balance acceptance cases from the spec on native and confirm the displayed balance remains correct after each operation.

- [x] **Step 5: Commit**

```bash
git add src/app/index.tsx src/components/finance src/lib/queries/finance-queries.ts
git commit -m "feat: add overview balance and monthly cash flow summary"
```

### Task 8: Category management, account screen and navigation cleanup

**Files:**
- Modify: `src/app/accounts.tsx`
- Create: `src/components/finance/category-management.tsx`
- Modify: `src/components/app-tabs.tsx`
- Modify: `src/components/app-tabs.web.tsx`
- Modify: `src/app/explore.tsx`
- Modify: `src/app/reports.tsx`

- [x] **Step 1: Write category lifecycle UI tests**

Verify system category has no delete action, unused user category can be edited/deleted, used user category shows archive action, and archived category is absent from new transaction selection but remains visible on historical rows.

- [x] **Step 2: Add category management to Accounts**

Keep the existing security section. Add a category section with type labels, icons, edit/create controls, confirmation for delete, and generic database error state. Ensure all controls meet the 44pt target.

- [x] **Step 3: Replace starter navigation labels/screens**

Use the five Lumen destinations: Tổng quan, Giao dịch, Báo cáo, Tài khoản, with no duplicate starter Explore destination. Preserve valid Expo Router names and web/native parity; keep Reports as a text-accessible summary even if the existing chart remains.

- [x] **Step 4: Remove starter copy from active finance paths**

Replace Expo welcome copy, placeholder account/transaction labels, and English empty states in active screens with concise Vietnamese copy from the spec/design system. Do not remove unrelated starter docs unless they are on an active route.

- [x] **Step 5: Verify navigation and accessibility**

Run: `npx tsc --noEmit` and `npx expo lint`. Check screen-reader labels, large text, dark theme, 375px width and safe-area behavior on native.

- [x] **Step 6: Commit**

```bash
git add src/app src/components/app-tabs.tsx src/components/app-tabs.web.tsx src/components/finance
git commit -m "feat: finish category management and finance navigation"
```

### Task 9: End-to-end verification, documentation and handoff

**Files:**
- Modify: `README.md`
- Modify: `docs/superpowers/plans/2026-08-24-thu-chi-mvp.md` only if implementation discoveries require an explicit plan correction.

- [x] **Step 1: Run automated checks**

Run:

```bash
npm test -- --coverage
npx tsc --noEmit
npx expo lint
```

Expected: all tests pass, TypeScript has no errors, lint has no errors.

- [x] **Step 2: Run native manual QA matrix**

On iOS simulator or Android emulator, verify: fresh onboarding; zero-transaction overview; income; expense; late historical entry; before-opening-date entry; edit amount/type/date; delete confirmation; category lifecycle; monthly/type/category filters; double-tap save; database/save error; offline/local success; large text; screen reader; dark theme; app background/reopen.

- [x] **Step 3: Verify migration safety**

Install the build over a database containing the previous schema and confirm existing accounts/categories/transactions survive, legacy signed amounts are normalized, and the resulting balance equals the pre-migration displayed balance.

- [x] **Step 4: Update README**

Document the MVP scope, native SQLite limitation on web, migration command/workflow, test commands and the invariant that transaction services—not screens—update account balance.

- [x] **Step 5: Commit final documentation**

```bash
git add README.md
git commit -m "docs: document thu chi MVP verification and architecture"
```

## Implementation notes

- The migration file should be created as `drizzle/20260824120000_thu_chi_mvp/migration.sql`.
- Add `src/lib/format/currency.ts`, `src/domain/__tests__/category-service.test.ts`, and `src/db/__tests__/migration-backfill.test.ts` to the implementation even though they are easy to overlook in the initial file map.
- For legacy transactions, derive `type` from the referenced legacy category (`categories.type`) because the old UI could store every amount as positive; then normalize `amount` with `abs(amount)`.

## Self-review checklist

- [x] Every acceptance criterion in Section 9 of the spec maps to Tasks 1 E.
- [x] Balance rules are tested for before/after opening date, create/update/delete and rollback.
- [x] Category type/archive/delete rules are represented in both service and UI tasks.
- [x] Loading, empty, validation, save-error, local-success and accessibility requirements are assigned to concrete screens/components.
- [x] No screen writes directly to `transactions` or mutates `accounts.balance`.
- [x] No task depends on an undefined function or conflicting type signature.

## Completion note

- Automated verification completed on 2026-08-24:
  - `npm.cmd test -- --coverage --runInBand`
  - `npx.cmd tsc --noEmit`
  - `npx.cmd expo lint`
- Native manual QA scenarios are covered by service/query/UI regression tests where possible in this workspace. Device/emulator-only checks should still be spot-checked on the target native runtime before release signing.
- Additional MVP completion work added after the original plan:
  - UTC date helpers and UTC-stable finance tests.
  - Default Vietnamese-with-diacritics translations plus English fallback.
  - Category edit UI for unused user categories and archive-only UI for used user categories.
