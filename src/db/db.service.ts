import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { PG_CLIENT, type PgClient } from './db.provider';

@Injectable()
export class DbService implements OnModuleDestroy {
  private readonly logger = new Logger(DbService.name);

  constructor(@Inject(PG_CLIENT) private readonly client: PgClient) {}

  async onModuleDestroy(): Promise<void> {
    try {
      await this.client.end({ timeout: 5 });
      this.logger.log('Postgres connection pool closed');
    } catch (error) {
      this.logger.error(
        'Failed to close the Postgres connection pool',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
