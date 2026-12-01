import { ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as postgres from 'postgres';

export const DRIZZLE = Symbol('DRIZZLE');

export const drizzleProvider = {
  provide: DRIZZLE,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => {
    const databaseUrl = config.getOrThrow<string>('DATABASE_URL');
    const client = postgres(databaseUrl);

    return drizzle(client);
  },
};
