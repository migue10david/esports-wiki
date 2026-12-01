import { Inject, Injectable, Logger } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import { PG_CLIENT, type PgClient } from '../db/db.provider';

@Injectable()
export class DrizzleHealthIndicator {
  private readonly logger = new Logger(DrizzleHealthIndicator.name);

  constructor(
    @Inject(PG_CLIENT) private readonly client: PgClient,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  async isHealthy(key = 'database') {
    const indicator = this.healthIndicatorService.check(key);

    try {
      await this.client`select 1`;

      return indicator.up();
    } catch (error) {
      // The driver message can carry host, user and database names, so it is
      // logged but never returned to the client.
      this.logger.error(
        'Database health check failed',
        error instanceof Error ? error.stack : String(error),
      );

      return indicator.down({ message: 'database is not reachable' });
    }
  }
}
