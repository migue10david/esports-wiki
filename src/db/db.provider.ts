import { ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

export const PG_CLIENT = Symbol('PG_CLIENT');
export const DRIZZLE = Symbol('DRIZZLE');

export type PgClient = ReturnType<typeof postgres>;

export const pgClientProvider = {
  provide: PG_CLIENT,
  inject: [ConfigService],
  useFactory: (config: ConfigService): PgClient =>
    postgres(config.getOrThrow<string>('DATABASE_URL')),
};

export const drizzleProvider = {
  provide: DRIZZLE,
  inject: [PG_CLIENT],
  useFactory: (client: PgClient) => drizzle(client),
};
