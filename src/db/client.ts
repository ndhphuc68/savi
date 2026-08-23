import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

export const sqliteDb = openDatabaseSync('savi.db');
export const db = drizzle(sqliteDb);
