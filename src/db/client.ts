import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import { Platform } from 'react-native';

type SqliteDb = ReturnType<typeof openDatabaseSync>;
type Db = ReturnType<typeof drizzle>;

let sqliteDbImpl: SqliteDb;
let dbImpl: Db;

if (Platform.OS === 'web') {
  // expo-sqlite's web backend opens the database through a WASM/OPFS worker.
  // In this project's dev environment that handshake is verified to time out
  // ("Sync operation timeout") ~2ms after being requested — well before the
  // worker bundle and wa-sqlite.wasm asset finish loading over the metro dev
  // server (confirmed via network trace: the wasm request/response pair
  // completes ~40-50ms *after* the timeout error already fired). This
  // reproduces 100% of the time regardless of whether `openDatabaseSync` is
  // called eagerly at module scope or deferred to first access from inside a
  // React effect, so it is not a timing bug in this app's code — it's a
  // hardcoded, too-short spin/timeout budget in the installed expo-sqlite
  // (57.0.1) web implementation itself.
  //
  // Rather than have every consumer of `db`/`sqliteDb` crash the whole app,
  // we export proxies that throw a clear, catchable error on web. Screens
  // that need the database (Accounts/Transactions/Reports) check
  // `Platform.OS` and render `WebDbUnsupportedNotice` instead of touching
  // `db` at all; `useDbMigrations` short-circuits on web for the same reason.
  // Native (iOS/Android) does not go through this WASM/OPFS path at all, so
  // it keeps the original eager, synchronous initialization unchanged below.
  const unsupported = () => {
    throw new Error(
      'Local SQLite storage is not available on web (see src/db/client.ts). Use iOS, Android, or a development build.'
    );
  };
  sqliteDbImpl = new Proxy({} as SqliteDb, { get: unsupported });
  dbImpl = new Proxy({} as Db, { get: unsupported });
} else {
  // `enableChangeListener` is required for drizzle-orm's `useLiveQuery` to
  // work at all — it relies entirely on expo-sqlite's
  // `addDatabaseChangeListener`, which only fires when the database was
  // opened with this flag (default `false`). Without it, every screen's
  // `useLiveQuery` renders once with the initial data and then never updates
  // again after an insert.
  sqliteDbImpl = openDatabaseSync('savi.db', { enableChangeListener: true });
  // SQLite ignores `FOREIGN KEY` constraints unless `PRAGMA foreign_keys = ON`
  // is issued per connection, so without this the accounts/categories FKs on
  // `transactions` are decorative. WAL mode is the standard recommendation
  // for better read/write concurrency (relevant here since useLiveQuery reads
  // can run while a write is in flight).
  sqliteDbImpl.execSync('PRAGMA foreign_keys = ON;');
  sqliteDbImpl.execSync('PRAGMA journal_mode = WAL;');
  dbImpl = drizzle(sqliteDbImpl);
}

export const sqliteDb = sqliteDbImpl;
export const db = dbImpl;
