# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Tech stack

This app is a local-first personal finance tracker built on top of the Expo template, with:

- **[NativeWind](https://www.nativewind.dev/)** — Tailwind CSS utility classes for React Native styling.
- **[React Native Reusables](https://reactnativereusables.com/)** — accessible, unstyled-by-default UI primitives (button, card, input, text, etc.) composed with NativeWind.
- **[Drizzle ORM](https://orm.drizzle.team/) + [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/)** — typed local SQLite storage for accounts, categories, and transactions, with the schema pre-shaped for a future sync-by-code feature.
- **[React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/)** — form state and schema validation on the Accounts and Transactions screens.
- **[Zustand](https://zustand.docs.pmnd.rs/)** — lightweight state management, used for the app-lock store.
- **[expo-local-authentication](https://docs.expo.dev/versions/latest/sdk/local-authentication/) + [expo-secure-store](https://docs.expo.dev/versions/latest/sdk/securestore/)** — biometric app lock, toggled from a "Security" section on the Accounts tab, that re-locks automatically whenever the app is backgrounded. On native (iOS/Android) the lock preference is persisted in secure storage via `expo-secure-store`. `expo-secure-store` has no web implementation, so on web the same preference falls back to `localStorage` instead — that is **not** a secure storage boundary, just a way to keep the toggle working in a browser for development/testing. **Note:** account and transaction data itself is stored in a plain, unencrypted SQLite database — the biometric lock is a UI gate on opening the app, not an encryption boundary around the data at rest. Full data-at-rest encryption (e.g. SQLCipher) is a known, explicit gap and a candidate for a future pass, not something this app currently does.
- **[React Native Skia](https://shopify.github.io/react-native-skia/) + [Victory Native](https://commerce.nearform.com/open-source/victory-native/)** — the pie chart on the Reports screen.

## Tabs

- **Home** — the default Expo starter screen.
- **Explore** — the default Expo starter screen.
- **Accounts** — list existing accounts and add new ones (name + starting balance); backed by SQLite via Drizzle.
- **Transactions** — pick an account and one of the seeded default categories, enter an amount and optional note, and record a transaction.
- **Reports** — a pie chart (Skia/Victory Native) of spending totals per category, computed from recorded transactions.

> **Web limitation:** the local SQLite database (`expo-sqlite`'s web/OPFS backend) has a reproducible internal timeout defect in this project's dev environment that no application-level code change can work around (see the Task 9 report for the full diagnosis). Because of that, the **Accounts**, **Transactions**, and **Reports** tabs render a "Not available on web" notice instead of working when running via `npx expo start --web`. They work as described above on iOS, Android, and in an Expo development build.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
