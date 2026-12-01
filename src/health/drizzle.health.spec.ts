import { HealthIndicatorService } from '@nestjs/terminus';
import type { PgClient } from '../db/db.provider';
import { DrizzleHealthIndicator } from './drizzle.health';

describe('DrizzleHealthIndicator', () => {
  const healthIndicatorService = new HealthIndicatorService();

  function indicatorWith(client: PgClient): DrizzleHealthIndicator {
    return new DrizzleHealthIndicator(client, healthIndicatorService);
  }

  it('reports up when the query succeeds', async () => {
    const client = jest
      .fn()
      .mockResolvedValue([{ ok: 1 }]) as unknown as PgClient;

    const result = await indicatorWith(client).isHealthy();

    expect(result).toEqual({ database: { status: 'up' } });
  });

  it('reports down and hides the driver message when the query fails', async () => {
    const client = jest
      .fn()
      .mockRejectedValue(
        new Error('password authentication failed for user "secret"'),
      ) as unknown as PgClient;

    const result = await indicatorWith(client).isHealthy();

    expect(result).toEqual({
      database: { status: 'down', message: 'database is not reachable' },
    });
    expect(JSON.stringify(result)).not.toContain('secret');
  });
});
