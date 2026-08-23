# Expo Finance App Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the existing bare Expo SDK 57 template into the working foundation of a local-only personal finance app: NativeWind + React Native Reusables for UI, SQLite via Drizzle ORM for data, React Hook Form + Zod for input, Zustand + biometrics for an app lock, and a chart screen — with two real screens (Accounts, Transactions, Reports) proving the whole pipeline works, not just that packages installed.

**Architecture:** Expo Router (file-based routes under `src/app/`) stays as-is. Styling moves to Tailwind utility classes via NativeWind; shared UI primitives are copied in via the React Native Reusables CLI into `src/components/ui/`. All financial data lives in a single on-device SQLite database accessed through Drizzle ORM (`src/db/`) — this is the source of truth, not Zustand. Zustand is used only for small, non-financial UI state (currently: app-lock status). Screens are added under `src/app/` and registered as tabs in the existing `app-tabs.tsx` / `app-tabs.web.tsx` pair (native tabs vs. web tabs).

**Tech Stack:** Expo SDK 57, React Native 0.86, TypeScript, NativeWind v4 + Tailwind CSS 3, React Native Reusables, Drizzle ORM + expo-sqlite, React Hook Form + Zod, Zustand, expo-local-authentication + expo-secure-store, @shopify/react-native-skia + victory-native.

## Global Constraints

- Existing path alias `@/*` → `./src/*` (from `tsconfig.json`) must keep working; do not change it. React Native Reusables' generated files and imports must resolve through this alias (e.g. `@/components/ui/button`, `@/db/client`), not a root-level `@/*` → `./*` alias.
- No automated test framework (Jest, etc.) is configured in this repo (confirmed: `package.json` has no test script or test deps). Verification per task is: `npx tsc --noEmit` for type correctness, plus a manual run/behavior check described in each task. Do not add a test framework as a side effect of this plan — that's a separate decision for the user to make.
- Use `npx expo install <pkg>` for any package with native code or that Expo version-pins (react-native-svg, expo-sqlite, expo-crypto, expo-local-authentication, expo-secure-store, @shopify/react-native-skia). Use `npm install <pkg>` for pure-JS packages (nativewind, drizzle-orm, zustand, react-hook-form, zod, date-fns, victory-native, lucide-react-native, tailwindcss-animate, class-variance-authority, clsx, tailwind-merge, @rn-primitives/portal).
- Deviation from the approved spec's file list, noted here for the record: the spec listed `src/stores/ui-store.ts` for "theme, active filters." No screen in this plan actually reads or writes theme/filter state through a store — the existing `useColorScheme` hook already handles theme, and there are no filters yet. Building an unused store violates YAGNI, so this plan creates only `src/stores/lock-store.ts` (which Task 5 actually wires up and consumes). Add `ui-store.ts` in a later plan when a screen needs it.
- Every task ends with a commit. Do not squash across tasks.

---

### Task 1: NativeWind base setup

**Files:**
- Modify: `package.json` (via install commands)
- Create: `babel.config.js`
- Create: `metro.config.js`
- Create: `tailwind.config.js`
- Create: `nativewind-env.d.ts`
- Modify: `src/global.css`

**Interfaces:**
- Produces: a working `className` prop on any React Native component (via NativeWind's babel/jsx transform), and Tailwind utility classes resolvable against `src/**/*.{ts,tsx}`.

- [ ] **Step 1: Install dependencies**

```bash
npm install nativewind
npm install -D tailwindcss@^3.4.17 prettier-plugin-tailwindcss@^0.5.11 babel-preset-expo
```

- [ ] **Step 2: Create `babel.config.js`**

```javascript
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
  };
};
```

- [ ] **Step 3: Create `metro.config.js`**

```javascript
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, {
  input: './src/global.css',
  inlineRem: 16,
});
```

- [ ] **Step 4: Create `tailwind.config.js`**

```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {},
  },
  plugins: [],
};
```

- [ ] **Step 5: Add Tailwind directives to `src/global.css`**

Prepend the three directives above the existing `:root` block — keep the existing font variables, they're unrelated to Tailwind:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --font-display:
    Spline Sans, Inter, ui-sans-serif, system-ui, sans-serif, Apple Color Emoji, Segoe UI Emoji,
    Segoe UI Symbol, Noto Color Emoji;
  --font-mono:
    ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, Courier New, monospace;
  --font-rounded: 'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif;
  --font-serif: Georgia, 'Times New Roman', serif;
}
```

- [ ] **Step 6: Create `nativewind-env.d.ts`** (repo root, alongside `tsconfig.json`)

```typescript
/// <reference types="nativewind/types" />
```

- [ ] **Step 7: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 8: Manual smoke test**

Run: `npx expo start --web`. Temporarily add `className="text-red-500"` to the `<ThemedText type="title">` in `src/app/index.tsx`, save, confirm the "Welcome to Expo" heading renders red in the browser. Remove the temporary `className` before committing (`ThemedText` doesn't forward `className` to a styled element yet — this step only proves NativeWind's transform runs; a real styled usage comes in Task 6 via the RN Reusables `Text` component).

- [ ] **Step 9: Commit**

```bash
git add package.json package-lock.json babel.config.js metro.config.js tailwind.config.js nativewind-env.d.ts src/global.css
git commit -m "feat: add NativeWind base configuration"
```

---

### Task 2: React Native Reusables manual integration

**Files:**
- Create: `src/lib/utils.ts`
- Create: `src/lib/theme.ts`
- Create: `components.json`
- Modify: `tailwind.config.js`
- Modify: `src/global.css`
- Modify: `src/app/_layout.tsx`

**Interfaces:**
- Produces: `cn(...classValues): string` from `@/lib/utils`; `THEME` and `NAV_THEME` objects from `@/lib/theme` (`NAV_THEME.light` / `NAV_THEME.dark` are valid `Theme` objects for `expo-router`'s `ThemeProvider`).
- Consumes: existing `src/app/_layout.tsx` (from the template), which currently imports `DarkTheme`/`DefaultTheme` from `expo-router` and wraps `ThemeProvider` around `AnimatedSplashOverlay` + `AppTabs`.

- [ ] **Step 1: Install dependencies**

```bash
npm install tailwindcss-animate class-variance-authority clsx tailwind-merge
npm install @rn-primitives/portal
```

- [ ] **Step 2: Create `src/lib/utils.ts`**

```typescript
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

- [ ] **Step 3: Add CSS variables to `src/global.css`**

Append after the existing `:root` block (keep the font vars in that block untouched):

```css
:root {
  --background: 0 0% 100%;
  --foreground: 0 0% 3.9%;
  --card: 0 0% 100%;
  --card-foreground: 0 0% 3.9%;
  --popover: 0 0% 100%;
  --popover-foreground: 0 0% 3.9%;
  --primary: 0 0% 9%;
  --primary-foreground: 0 0% 98%;
  --secondary: 0 0% 96.1%;
  --secondary-foreground: 0 0% 9%;
  --muted: 0 0% 96.1%;
  --muted-foreground: 0 0% 45.1%;
  --accent: 0 0% 96.1%;
  --accent-foreground: 0 0% 9%;
  --destructive: 0 84.2% 60.2%;
  --destructive-foreground: 0 0% 98%;
  --border: 0 0% 89.8%;
  --input: 0 0% 89.8%;
  --ring: 0 0% 3.9%;
  --radius: 0.5rem;
}

.dark:root {
  --background: 0 0% 3.9%;
  --foreground: 0 0% 98%;
  --card: 0 0% 3.9%;
  --card-foreground: 0 0% 98%;
  --popover: 0 0% 3.9%;
  --popover-foreground: 0 0% 98%;
  --primary: 0 0% 98%;
  --primary-foreground: 0 0% 9%;
  --secondary: 0 0% 14.9%;
  --secondary-foreground: 0 0% 98%;
  --muted: 0 0% 14.9%;
  --muted-foreground: 0 0% 63.9%;
  --accent: 0 0% 14.9%;
  --accent-foreground: 0 0% 98%;
  --destructive: 0 62.8% 30.6%;
  --destructive-foreground: 0 0% 98%;
  --border: 0 0% 14.9%;
  --input: 0 0% 14.9%;
  --ring: 0 0% 83.1%;
}
```

- [ ] **Step 4: Extend `tailwind.config.js` theme colors**

Replace the `theme` block:

```javascript
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
```

- [ ] **Step 5: Create `src/lib/theme.ts`**

```typescript
import type { Theme } from '@react-navigation/native';

export const THEME = {
  light: {
    background: 'hsl(0 0% 100%)',
    foreground: 'hsl(0 0% 3.9%)',
    card: 'hsl(0 0% 100%)',
    cardForeground: 'hsl(0 0% 3.9%)',
    primary: 'hsl(0 0% 9%)',
    primaryForeground: 'hsl(0 0% 98%)',
    border: 'hsl(0 0% 89.8%)',
    notification: 'hsl(0 84.2% 60.2%)',
  },
  dark: {
    background: 'hsl(0 0% 3.9%)',
    foreground: 'hsl(0 0% 98%)',
    card: 'hsl(0 0% 3.9%)',
    cardForeground: 'hsl(0 0% 98%)',
    primary: 'hsl(0 0% 98%)',
    primaryForeground: 'hsl(0 0% 9%)',
    border: 'hsl(0 0% 14.9%)',
    notification: 'hsl(0 62.8% 30.6%)',
  },
} as const;

export const NAV_THEME: { light: Theme; dark: Theme } = {
  light: {
    dark: false,
    colors: {
      background: THEME.light.background,
      border: THEME.light.border,
      card: THEME.light.card,
      notification: THEME.light.notification,
      primary: THEME.light.primary,
      text: THEME.light.foreground,
    },
    fonts: {
      regular: { fontFamily: 'System', fontWeight: '400' },
      medium: { fontFamily: 'System', fontWeight: '500' },
      bold: { fontFamily: 'System', fontWeight: '700' },
      heavy: { fontFamily: 'System', fontWeight: '900' },
    },
  },
  dark: {
    dark: true,
    colors: {
      background: THEME.dark.background,
      border: THEME.dark.border,
      card: THEME.dark.card,
      notification: THEME.dark.notification,
      primary: THEME.dark.primary,
      text: THEME.dark.foreground,
    },
    fonts: {
      regular: { fontFamily: 'System', fontWeight: '400' },
      medium: { fontFamily: 'System', fontWeight: '500' },
      bold: { fontFamily: 'System', fontWeight: '700' },
      heavy: { fontFamily: 'System', fontWeight: '900' },
    },
  },
};
```

- [ ] **Step 6: Create `components.json`** (repo root — read by the RN Reusables CLI in Task 3)

```json
{
  "$schema": "https://reactnativereusables.com/schema.json",
  "style": "default",
  "tailwind": {
    "config": "tailwind.config.js",
    "css": "src/global.css",
    "baseColor": "neutral",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/components",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  }
}
```

- [ ] **Step 7: Wire `NAV_THEME` and `PortalHost` into `src/app/_layout.tsx`**

Replace the file contents:

```tsx
import { PortalHost } from '@rn-primitives/portal';
import { ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { NAV_THEME } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? NAV_THEME.dark : NAV_THEME.light}>
      <AnimatedSplashOverlay />
      <AppTabs />
      <PortalHost />
    </ThemeProvider>
  );
}
```

- [ ] **Step 8: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors. If `@react-navigation/native` types aren't resolvable, check `node_modules/@react-navigation/native` exists (it's a transitive dependency of `expo-router`) — do not add it as a direct dependency, just confirm the type import resolves.

- [ ] **Step 9: Commit**

```bash
git add src/lib/utils.ts src/lib/theme.ts components.json tailwind.config.js src/global.css src/app/_layout.tsx package.json package-lock.json
git commit -m "feat: integrate React Native Reusables theming and portal host"
```

---

### Task 3: Add first React Native Reusables components

**Files:**
- Create: `src/components/ui/button.tsx` (generated)
- Create: `src/components/ui/card.tsx` (generated)
- Create: `src/components/ui/text.tsx` (generated)
- Create: `src/components/ui/input.tsx` (generated)

**Interfaces:**
- Consumes: `@/lib/utils` (`cn`), `@/lib/theme` (`THEME`) — both from Task 2.
- Produces: `Button`, `Card`, `Text`, `Input` components importable from `@/components/ui/button`, `@/components/ui/card`, `@/components/ui/text`, `@/components/ui/input`. These are consumed by Task 6 and Task 7.

- [ ] **Step 1: Run the CLI to add components**

```bash
npx @react-native-reusables/cli@latest add button card text input
```

This reads `components.json` from Task 2 and writes files under `src/components/ui/` (because the `ui` alias there points at `@/components/ui`, which resolves to `src/components/ui` via the existing `tsconfig.json` path mapping).

- [ ] **Step 2: Verify files landed in the right place**

Run: `ls src/components/ui`
Expected: `button.tsx`, `card.tsx`, `text.tsx`, `input.tsx` present. If the CLI instead created a root-level `components/ui/` directory, move those files into `src/components/ui/` and delete the empty root directory — the alias resolution didn't pick up `tsconfig.json`'s `@/*` → `./src/*` mapping in that case, and generated import paths inside the files will already say `@/components/ui/...`, `@/lib/utils`, `@/lib/theme`, which still resolve correctly once the files live under `src/`.

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Manual smoke test**

Temporarily render `<Button><Text>Test</Text></Button>` inside `src/app/index.tsx`, run `npx expo start --web`, confirm a styled button renders (dark text/background per the `THEME` from Task 2, rounded corners). Remove the temporary render before committing.

- [ ] **Step 5: Commit**

```bash
git add src/components/ui
git commit -m "feat: add button, card, text, input components via React Native Reusables"
```

---

### Task 4: Drizzle ORM + expo-sqlite

**Files:**
- Create: `drizzle.config.ts`
- Create: `src/db/schema.ts`
- Create: `src/db/client.ts`
- Create: `src/db/use-migrations.ts`
- Create: `drizzle/` (generated migration SQL + metadata)
- Modify: `metro.config.js`
- Modify: `babel.config.js`
- Modify: `src/app/_layout.tsx`

**Interfaces:**
- Produces: `db` (Drizzle instance) and `sqliteDb` from `@/db/client`; `accounts`, `categories`, `transactions` table objects from `@/db/schema`; `useDbMigrations(): { success: boolean; error?: Error }` from `@/db/use-migrations`.
- Consumes: Task 2's `src/app/_layout.tsx` structure (adds a migration gate before rendering `AppTabs`).

- [ ] **Step 1: Install dependencies**

```bash
npx expo install expo-sqlite expo-crypto
npm install drizzle-orm@rc
npm install -D drizzle-kit@rc
```

- [ ] **Step 2: Create `src/db/schema.ts`**

Amounts are stored as integers in the smallest currency unit (e.g. đồng, not a float) to avoid rounding errors — this is the one non-obvious modeling choice worth calling out. `id` is a UUID text column and every row that can change after creation carries `updatedAt`, so a future sync-by-code feature can diff by timestamp without a schema migration.

```typescript
import { randomUUID } from 'expo-crypto';
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const accounts = sqliteTable('accounts', {
  id: text('id').primaryKey().$defaultFn(() => randomUUID()),
  name: text('name').notNull(),
  balance: integer('balance').notNull().default(0),
  currency: text('currency').notNull().default('VND'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey().$defaultFn(() => randomUUID()),
  name: text('name').notNull(),
  icon: text('icon').notNull(),
  type: text('type', { enum: ['income', 'expense'] }).notNull(),
});

export const transactions = sqliteTable('transactions', {
  id: text('id').primaryKey().$defaultFn(() => randomUUID()),
  accountId: text('account_id')
    .notNull()
    .references(() => accounts.id),
  categoryId: text('category_id')
    .notNull()
    .references(() => categories.id),
  amount: integer('amount').notNull(),
  note: text('note'),
  date: integer('date', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});
```

- [ ] **Step 3: Create `src/db/client.ts`**

```typescript
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from './schema';

export const sqliteDb = openDatabaseSync('savi.db');
export const db = drizzle(sqliteDb, { schema });
```

- [ ] **Step 4: Create `drizzle.config.ts`** (repo root)

```typescript
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  driver: 'expo',
  schema: './src/db/schema.ts',
  out: './drizzle',
});
```

- [ ] **Step 5: Add SQL import support to `metro.config.js` and `babel.config.js`**

`metro.config.js` — add the `sql` extension to the existing NativeWind-wrapped config:

```javascript
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
config.resolver.sourceExts.push('sql');

module.exports = withNativeWind(config, {
  input: './src/global.css',
  inlineRem: 16,
});
```

`babel.config.js` — add the `inline-import` plugin alongside NativeWind's:

```javascript
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
```

If `npx tsc --noEmit` or the Metro bundler complains that `inline-import` isn't found, install it: `npm install -D babel-plugin-inline-import`.

- [ ] **Step 6: Generate the initial migration**

```bash
npx drizzle-kit generate
```

Expected: a `drizzle/` directory appears at the repo root containing a `.sql` migration file, a `meta/` folder, and a `migrations.js` (or `.ts`) barrel file that `drizzle-orm/expo-sqlite/migrator` consumes.

- [ ] **Step 7: Create `src/db/use-migrations.ts`**

```typescript
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';

import { db } from './client';
import migrations from '../../drizzle/migrations';

export function useDbMigrations() {
  return useMigrations(db, migrations);
}
```

- [ ] **Step 8: Gate the root layout on migrations completing, in `src/app/_layout.tsx`**

`src/components/animated-icon.tsx`'s `AnimatedSplashOverlay` already calls `SplashScreen.hideAsync()` itself, from an `onLayout` callback, the first time it mounts. So the fix here is only to delay *mounting* `AnimatedSplashOverlay` until migrations finish — no second `hideAsync` call is needed:

```tsx
import { PortalHost } from '@rn-primitives/portal';
import { ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { useDbMigrations } from '@/db/use-migrations';
import { NAV_THEME } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { success, error } = useDbMigrations();

  if (error) {
    throw error;
  }

  if (!success) {
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? NAV_THEME.dark : NAV_THEME.light}>
      <AnimatedSplashOverlay />
      <AppTabs />
      <PortalHost />
    </ThemeProvider>
  );
}
```

- [ ] **Step 9: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 10: Manual verification**

Run: `npx expo start --web`. Expected: app loads past the splash screen without a red-box error. Confirm the SQLite file was created by checking the app doesn't throw on cold start twice in a row (second `useMigrations` run should report `success: true` immediately, meaning the migration table already recorded the first run).

- [ ] **Step 11: Commit**

```bash
git add drizzle.config.ts drizzle src/db metro.config.js babel.config.js src/app/_layout.tsx package.json package-lock.json .gitignore
git commit -m "feat: add Drizzle ORM + expo-sqlite with accounts/categories/transactions schema"
```

---

### Task 5: App Lock (Zustand + biometrics)

**Files:**
- Create: `src/stores/lock-store.ts`
- Create: `src/components/lock-screen.tsx`
- Modify: `src/app/_layout.tsx`
- Modify: `app.json`

**Interfaces:**
- Produces: `useLockStore()` Zustand hook from `@/stores/lock-store`, exposing `{ isHydrated: boolean; isLockEnabled: boolean; isUnlocked: boolean; hydrate(): Promise<void>; setLockEnabled(enabled: boolean): Promise<void>; unlock(): void; lock(): void }`. `LockScreen` component from `@/components/lock-screen`.
- Consumes: `@/components/ui/button` and `@/components/ui/text` from Task 3; `ThemedView` from the existing `@/components/themed-view`.

- [ ] **Step 1: Install dependencies**

```bash
npx expo install expo-local-authentication expo-secure-store
npm install zustand
```

- [ ] **Step 2: Create `src/stores/lock-store.ts`**

```typescript
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

const LOCK_ENABLED_KEY = 'savi.appLockEnabled';

type LockState = {
  isHydrated: boolean;
  isLockEnabled: boolean;
  isUnlocked: boolean;
  hydrate: () => Promise<void>;
  setLockEnabled: (enabled: boolean) => Promise<void>;
  unlock: () => void;
  lock: () => void;
};

export const useLockStore = create<LockState>((set) => ({
  isHydrated: false,
  isLockEnabled: false,
  isUnlocked: false,
  hydrate: async () => {
    const stored = await SecureStore.getItemAsync(LOCK_ENABLED_KEY);
    set({ isLockEnabled: stored === 'true', isHydrated: true });
  },
  setLockEnabled: async (enabled: boolean) => {
    await SecureStore.setItemAsync(LOCK_ENABLED_KEY, String(enabled));
    set({ isLockEnabled: enabled });
  },
  unlock: () => set({ isUnlocked: true }),
  lock: () => set({ isUnlocked: false }),
}));
```

- [ ] **Step 3: Create `src/components/lock-screen.tsx`**

```tsx
import * as LocalAuthentication from 'expo-local-authentication';
import { useCallback, useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ThemedView } from '@/components/themed-view';
import { useLockStore } from '@/stores/lock-store';

export function LockScreen() {
  const unlock = useLockStore((state) => state.unlock);
  const [error, setError] = useState<string | null>(null);

  const authenticate = useCallback(async () => {
    setError(null);
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHardware || !isEnrolled) {
      setError('No biometrics enrolled on this device.');
      return;
    }
    const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Savi' });
    if (result.success) {
      unlock();
    } else {
      setError('Authentication failed.');
    }
  }, [unlock]);

  useEffect(() => {
    authenticate();
  }, [authenticate]);

  return (
    <ThemedView className="flex-1 items-center justify-center gap-4">
      <Text className="text-lg font-medium">Savi is locked</Text>
      {error ? <Text className="text-destructive">{error}</Text> : null}
      <Button onPress={authenticate}>
        <Text>Unlock</Text>
      </Button>
    </ThemedView>
  );
}
```

- [ ] **Step 4: Add the `expo-local-authentication` config plugin to `app.json`**

Inside `expo.plugins`, alongside the existing `expo-router` and `expo-splash-screen` entries, add:

```json
[
  "expo-local-authentication",
  {
    "faceIDPermission": "Allow $(PRODUCT_NAME) to use Face ID to unlock your data."
  }
]
```

- [ ] **Step 5: Wire hydration and the lock gate into `src/app/_layout.tsx`**

Add, right after the `useDbMigrations` call from Task 4:

```tsx
import { PortalHost } from '@rn-primitives/portal';
import { ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { LockScreen } from '@/components/lock-screen';
import { useDbMigrations } from '@/db/use-migrations';
import { NAV_THEME } from '@/lib/theme';
import { useLockStore } from '@/stores/lock-store';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { success, error } = useDbMigrations();
  const { isHydrated, isLockEnabled, isUnlocked, hydrate } = useLockStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  if (error) {
    throw error;
  }

  if (!success || !isHydrated) {
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? NAV_THEME.dark : NAV_THEME.light}>
      <AnimatedSplashOverlay />
      {isLockEnabled && !isUnlocked ? (
        <LockScreen />
      ) : (
        <>
          <AppTabs />
          <PortalHost />
        </>
      )}
    </ThemeProvider>
  );
}
```

This is the second, final edit to `src/app/_layout.tsx` in this plan — it fully replaces the version from Task 4 Step 8, adding the lock-state hydration guard alongside the existing migration guard, and branching to `LockScreen` instead of `AppTabs` when locked. `AnimatedSplashOverlay` still owns the one and only `SplashScreen.hideAsync()` call; both guards just delay its mount until their respective async work resolves.

- [ ] **Step 6: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Manual verification**

Run: `npx expo start --web`. With lock disabled by default (`isLockEnabled` starts `false`), the app should load straight to the tabs. Temporarily call `useLockStore.getState().setLockEnabled(true)` from a debug console (or briefly hardcode `isLockEnabled: true` in the store's initial state) and reload — confirm the `LockScreen` renders and the "No biometrics enrolled" message shows on web/simulator (biometric hardware isn't available there), or the real prompt appears on a device with Face ID/Touch ID enrolled. Revert the temporary hardcode before committing.

- [ ] **Step 8: Commit**

```bash
git add src/stores src/components/lock-screen.tsx src/app/_layout.tsx app.json package.json package-lock.json
git commit -m "feat: add biometric app lock gated by zustand lock store"
```

---

### Task 6: Accounts screen (list + add form)

**Files:**
- Create: `src/lib/validation/account-schema.ts`
- Create: `src/app/accounts.tsx`
- Modify: `src/components/app-tabs.tsx`
- Modify: `src/components/app-tabs.web.tsx`

**Interfaces:**
- Consumes: `db`, `accounts` from `@/db/client` / `@/db/schema` (Task 4); `Button`, `Card`, `Input`, `Text` from `@/components/ui/*` (Task 3).
- Produces: `accountFormSchema`, `type AccountFormValues` from `@/lib/validation/account-schema`, reused by nothing yet but establishes the pattern Task 7 follows.

- [ ] **Step 1: Install dependencies**

```bash
npm install react-hook-form zod @hookform/resolvers
```

- [ ] **Step 2: Create `src/lib/validation/account-schema.ts`**

```typescript
import { z } from 'zod';

export const accountFormSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  balance: z.coerce.number().default(0),
  currency: z.string().min(1).default('VND'),
});

export type AccountFormValues = z.infer<typeof accountFormSchema>;
```

- [ ] **Step 3: Create `src/app/accounts.tsx`**

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { Controller, useForm } from 'react-hook-form';
import { FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { db } from '@/db/client';
import { accounts } from '@/db/schema';
import { accountFormSchema, type AccountFormValues } from '@/lib/validation/account-schema';

export default function AccountsScreen() {
  const { data } = useLiveQuery(db.select().from(accounts));
  const { control, handleSubmit, reset, formState } = useForm<AccountFormValues>({
    resolver: zodResolver(accountFormSchema),
    defaultValues: { name: '', balance: 0, currency: 'VND' },
  });

  const onSubmit = handleSubmit(async (values) => {
    await db.insert(accounts).values(values);
    reset();
  });

  return (
    <SafeAreaView className="flex-1 gap-4 p-4">
      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text className="text-muted-foreground">No accounts yet</Text>}
        renderItem={({ item }) => (
          <Card className="mb-2 p-3">
            <Text className="font-medium">{item.name}</Text>
            <Text className="text-muted-foreground">
              {item.balance} {item.currency}
            </Text>
          </Card>
        )}
      />
      <Controller
        control={control}
        name="name"
        render={({ field }) => (
          <Input placeholder="Account name" value={field.value} onChangeText={field.onChange} />
        )}
      />
      {formState.errors.name ? (
        <Text className="text-destructive">{formState.errors.name.message}</Text>
      ) : null}
      <Controller
        control={control}
        name="balance"
        render={({ field }) => (
          <Input
            placeholder="Starting balance"
            keyboardType="numeric"
            value={String(field.value)}
            onChangeText={field.onChange}
          />
        )}
      />
      <Button onPress={onSubmit}>
        <Text>Add account</Text>
      </Button>
    </SafeAreaView>
  );
}
```

- [ ] **Step 4: Register the "Accounts" tab in `src/components/app-tabs.tsx`**

Add a new `NativeTabs.Trigger` after the `explore` one:

```tsx
<NativeTabs.Trigger name="accounts">
  <NativeTabs.Trigger.Label>Accounts</NativeTabs.Trigger.Label>
  <NativeTabs.Trigger.Icon
    src={require('@/assets/images/tabIcons/explore.png')}
    renderingMode="template"
  />
</NativeTabs.Trigger>
```

(Reuses the `explore` icon as a placeholder — swap for a real accounts icon asset later; note this explicitly rather than silently shipping a mismatched icon.)

- [ ] **Step 5: Register the "Accounts" tab in `src/components/app-tabs.web.tsx`**

Add a new trigger after the `explore` one:

```tsx
<TabTrigger name="accounts" href="/accounts" asChild>
  <TabButton>Accounts</TabButton>
</TabTrigger>
```

- [ ] **Step 6: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Manual verification**

Run: `npx expo start --web`. Open the new "Accounts" tab, submit the form with a name and balance, confirm the new account appears in the list immediately (via `useLiveQuery`, no manual refetch needed). Reload the page and confirm the account is still there (proves it persisted to SQLite, not just in-memory state).

- [ ] **Step 8: Commit**

```bash
git add src/lib/validation src/app/accounts.tsx src/components/app-tabs.tsx src/components/app-tabs.web.tsx package.json package-lock.json
git commit -m "feat: add accounts screen with SQLite-backed list and add form"
```

---

### Task 7: Transactions screen + default category seed (list + add form)

**Files:**
- Create: `src/lib/validation/transaction-schema.ts`
- Create: `src/app/transactions.tsx`
- Modify: `src/db/use-migrations.ts` (seed default categories once)
- Modify: `src/components/app-tabs.tsx`
- Modify: `src/components/app-tabs.web.tsx`

**Interfaces:**
- Consumes: `db`, `accounts`, `categories`, `transactions` from `@/db/client` / `@/db/schema`; `accountFormSchema` pattern from Task 6 (not reused directly, but the same `zodResolver` + `Controller` shape).
- Produces: `transactionFormSchema`, `type TransactionFormValues` from `@/lib/validation/transaction-schema`.

- [ ] **Step 1: Seed default categories after migrations succeed, in `src/db/use-migrations.ts`**

```typescript
import { useEffect } from 'react';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';

import { db } from './client';
import { categories } from './schema';
import migrations from '../../drizzle/migrations';

const DEFAULT_CATEGORIES = [
  { name: 'Salary', icon: 'banknote', type: 'income' as const },
  { name: 'Food', icon: 'utensils', type: 'expense' as const },
  { name: 'Transport', icon: 'car', type: 'expense' as const },
  { name: 'Shopping', icon: 'shopping-bag', type: 'expense' as const },
  { name: 'Bills', icon: 'receipt', type: 'expense' as const },
];

export function useDbMigrations() {
  const migrationResult = useMigrations(db, migrations);

  useEffect(() => {
    if (!migrationResult.success) return;
    (async () => {
      const existing = await db.select().from(categories).limit(1);
      if (existing.length === 0) {
        await db.insert(categories).values(DEFAULT_CATEGORIES);
      }
    })();
  }, [migrationResult.success]);

  return migrationResult;
}
```

- [ ] **Step 2: Create `src/lib/validation/transaction-schema.ts`**

```typescript
import { z } from 'zod';

export const transactionFormSchema = z.object({
  accountId: z.string().min(1, 'Account is required'),
  categoryId: z.string().min(1, 'Category is required'),
  amount: z.coerce.number().refine((n) => n !== 0, 'Amount cannot be zero'),
  note: z.string().optional(),
});

export type TransactionFormValues = z.infer<typeof transactionFormSchema>;
```

- [ ] **Step 3: Create `src/app/transactions.tsx`**

A minimal picker is implemented as a row of selectable `Button`s per account/category (no extra picker dependency needed for a handful of rows):

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { Controller, useForm } from 'react-hook-form';
import { FlatList, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { db } from '@/db/client';
import { accounts, categories, transactions } from '@/db/schema';
import {
  transactionFormSchema,
  type TransactionFormValues,
} from '@/lib/validation/transaction-schema';

export default function TransactionsScreen() {
  const { data: accountRows } = useLiveQuery(db.select().from(accounts));
  const { data: categoryRows } = useLiveQuery(db.select().from(categories));
  const { data: transactionRows } = useLiveQuery(db.select().from(transactions));

  const { control, handleSubmit, reset, watch, setValue, formState } =
    useForm<TransactionFormValues>({
      resolver: zodResolver(transactionFormSchema),
      defaultValues: { accountId: '', categoryId: '', amount: 0, note: '' },
    });

  const selectedAccountId = watch('accountId');
  const selectedCategoryId = watch('categoryId');

  const onSubmit = handleSubmit(async (values) => {
    await db.insert(transactions).values({ ...values, date: new Date() });
    reset();
  });

  return (
    <SafeAreaView className="flex-1 gap-4 p-4">
      <FlatList
        data={transactionRows}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text className="text-muted-foreground">No transactions yet</Text>}
        renderItem={({ item }) => (
          <Card className="mb-2 p-3">
            <Text className="font-medium">{item.amount}</Text>
            {item.note ? <Text className="text-muted-foreground">{item.note}</Text> : null}
          </Card>
        )}
      />

      <Text className="font-medium">Account</Text>
      <ScrollView horizontal contentContainerClassName="gap-2">
        {accountRows.map((account) => (
          <Button
            key={account.id}
            variant={selectedAccountId === account.id ? 'default' : 'outline'}
            onPress={() => setValue('accountId', account.id)}>
            <Text>{account.name}</Text>
          </Button>
        ))}
      </ScrollView>

      <Text className="font-medium">Category</Text>
      <ScrollView horizontal contentContainerClassName="gap-2">
        {categoryRows.map((category) => (
          <Button
            key={category.id}
            variant={selectedCategoryId === category.id ? 'default' : 'outline'}
            onPress={() => setValue('categoryId', category.id)}>
            <Text>{category.name}</Text>
          </Button>
        ))}
      </ScrollView>

      <Controller
        control={control}
        name="amount"
        render={({ field }) => (
          <Input
            placeholder="Amount"
            keyboardType="numeric"
            value={String(field.value)}
            onChangeText={field.onChange}
          />
        )}
      />
      <Controller
        control={control}
        name="note"
        render={({ field }) => (
          <Input placeholder="Note (optional)" value={field.value} onChangeText={field.onChange} />
        )}
      />
      {formState.errors.accountId || formState.errors.categoryId ? (
        <Text className="text-destructive">Pick an account and a category above</Text>
      ) : null}
      <Button onPress={onSubmit}>
        <Text>Add transaction</Text>
      </Button>
    </SafeAreaView>
  );
}
```

- [ ] **Step 4: Register the "Transactions" tab** in `src/components/app-tabs.tsx` and `src/components/app-tabs.web.tsx`, following the exact pattern from Task 6 Steps 4–5 with `name="transactions"` / `href="/transactions"` and label `Transactions`.

- [ ] **Step 5: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 6: Manual verification**

Run: `npx expo start --web`. Confirm the default categories (Salary, Food, Transport, Shopping, Bills) appear as selectable buttons with no manual seeding step. Create an account in the Accounts tab, switch to Transactions, pick that account and a category, enter an amount, submit, and confirm the transaction appears in the list.

- [ ] **Step 7: Commit**

```bash
git add src/lib/validation/transaction-schema.ts src/app/transactions.tsx src/db/use-migrations.ts src/components/app-tabs.tsx src/components/app-tabs.web.tsx
git commit -m "feat: add transactions screen and seed default categories"
```

---

### Task 8: Reports screen (Skia + Victory Native chart)

**Files:**
- Create: `src/app/reports.tsx`
- Modify: `src/components/app-tabs.tsx`
- Modify: `src/components/app-tabs.web.tsx`

**Interfaces:**
- Consumes: `db`, `categories`, `transactions` from `@/db/client` / `@/db/schema`.

- [ ] **Step 1: Install dependencies**

```bash
npx expo install @shopify/react-native-skia
npm install victory-native
```

- [ ] **Step 2: Create `src/app/reports.tsx`**

Aggregation (sum of transaction amounts per category) is done in-memory in JS rather than SQL `GROUP BY` — the row counts in a personal finance app are small enough that this is simpler to read and debug than a raw SQL aggregate, and it keeps the query composable with `useLiveQuery`.

```tsx
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CartesianChart, Pie, PolarChart } from 'victory-native';

import { Text } from '@/components/ui/text';
import { db } from '@/db/client';
import { categories, transactions } from '@/db/schema';

export default function ReportsScreen() {
  const { data: categoryRows } = useLiveQuery(db.select().from(categories));
  const { data: transactionRows } = useLiveQuery(db.select().from(transactions));

  const totalsByCategory = categoryRows
    .map((category) => {
      const total = transactionRows
        .filter((transaction) => transaction.categoryId === category.id)
        .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0);
      return { category: category.name, total };
    })
    .filter((row) => row.total > 0);

  if (totalsByCategory.length === 0) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center p-4">
        <Text className="text-muted-foreground">
          Add a transaction to see your spending breakdown here.
        </Text>
      </SafeAreaView>
    );
  }

  const pieData = totalsByCategory.map((row, index) => ({
    value: row.total,
    label: row.category,
    color: `hsl(${(index * 67) % 360} 70% 50%)`,
  }));

  return (
    <SafeAreaView className="flex-1 gap-4 p-4">
      <Text className="text-lg font-medium">Spending by category</Text>
      <PolarChart data={pieData} labelKey="label" valueKey="value" colorKey="color">
        <Pie.Chart />
      </PolarChart>
    </SafeAreaView>
  );
}
```

- [ ] **Step 3: Register the "Reports" tab** in `src/components/app-tabs.tsx` and `src/components/app-tabs.web.tsx`, following the exact pattern from Task 6 Steps 4–5 with `name="reports"` / `href="/reports"` and label `Reports`.

- [ ] **Step 4: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors. If `victory-native`'s exported component names differ from `PolarChart`/`Pie.Chart` in the installed version, run `node -e "console.log(Object.keys(require('victory-native')))"` and adjust the import names to match — the package's public API has changed across major versions, so trust what's actually installed over this plan.

- [ ] **Step 5: Manual verification**

Run: `npx expo start --web`. Before adding any transactions, open Reports and confirm the empty-state message shows. Add a transaction in the Transactions tab, return to Reports, confirm a pie slice appears labeled with the category name.

- [ ] **Step 6: Commit**

```bash
git add src/app/reports.tsx src/components/app-tabs.tsx src/components/app-tabs.web.tsx package.json package-lock.json
git commit -m "feat: add reports screen with category spending pie chart"
```

---

### Task 9: Final verification pass

**Files:**
- Modify: `README.md`

**Interfaces:**
- None — this task only verifies and documents what Tasks 1–8 built.

- [ ] **Step 1: Full type-check**

Run: `npx tsc --noEmit`
Expected: no errors across the whole project.

- [ ] **Step 2: Lint**

Run: `npx expo lint`
Expected: no errors. Fix any that surface (most likely import-order or unused-import complaints from the new files) and re-run.

- [ ] **Step 3: Full manual QA pass**

Run: `npx expo start --web` and walk through, in order: Home tab loads → Accounts tab: add an account, confirm it lists and survives reload → Transactions tab: default categories present, add a transaction against the new account → Reports tab: pie chart shows the new category total → toggle app lock on via `useLockStore.getState().setLockEnabled(true)` in the debug console, reload, confirm the lock screen blocks access. Toggle it back off afterward so the repo's default state is unlocked.

- [ ] **Step 4: Update `README.md`**

Add a section after "Get started" documenting the new stack (mirroring the Tech Stack line from this plan's header) and the four tabs (Home, Explore, Accounts, Transactions, Reports), so a future contributor isn't left guessing what `npm install` actually pulls in.

- [ ] **Step 5: Commit**

```bash
git add README.md
git commit -m "docs: document finance app foundation stack and screens"
```

- [ ] **Step 6: Push the branch and open the PR**

```bash
git push -u origin feature/finance-app-foundation
gh pr create --title "Add Expo finance app foundation (NativeWind, SQLite, app lock, reports)" --body "$(cat <<'EOF'
## Summary
- NativeWind + React Native Reusables for styling/UI components
- Local SQLite via Drizzle ORM (accounts/categories/transactions), schema pre-shaped for a future sync-by-code feature
- React Hook Form + Zod on the Accounts and Transactions screens
- Biometric app lock (Zustand + expo-local-authentication + expo-secure-store)
- Reports screen with a Skia/Victory Native pie chart

## Test plan
- [ ] `npx tsc --noEmit` passes
- [ ] `npx expo lint` passes
- [ ] Manual QA pass per Task 9 Step 3 of docs/superpowers/plans/2026-08-23-expo-finance-app-foundation.md

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
```

Only run this step once the user confirms they want the branch pushed and a PR opened — pushing and opening a PR are both visible, shared-state actions.
