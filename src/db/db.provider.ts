import postgres = require('postgres');
import { drizzle } from 'drizzle-orm/postgres-js';

export const DRIZZLE = Symbol('DRIZZLE');

export const drizzleProvider = {
  provide: DRIZZLE,
  useFactory: () => {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      throw new Error('DATABASE_URL is not configured');
    }

    const client = postgres(databaseUrl);
    return drizzle(client);
  },
};
