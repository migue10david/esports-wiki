import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { and, isNotNull, lt } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { DRIZZLE } from '../db/db.provider';
import { refreshToken } from '../db/schema';

export interface CleanupResult {
  expired: number;
  revoked: number;
}

@Injectable()
export class RefreshTokenCleanupService {
  private readonly logger = new Logger(RefreshTokenCleanupService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: PostgresJsDatabase,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Removes tokens that can no longer be used:
   * - every expired row (its JWT already fails verification);
   * - revoked rows older than the grace window, even if not expired yet.
   *
   * The grace window keeps reuse detection working for recent rotations: a
   * replayed revoked token still triggers a family revocation until the grace
   * expires.
   */
  async cleanup(now: Date = new Date()): Promise<CleanupResult> {
    const expired = await this.db
      .delete(refreshToken)
      .where(lt(refreshToken.expiresAt, now))
      .returning({ id: refreshToken.id });

    const revokedCutoff = new Date(now.getTime() - this.revokedGraceMs);
    const revoked = await this.db
      .delete(refreshToken)
      .where(
        and(
          isNotNull(refreshToken.revokedAt),
          lt(refreshToken.revokedAt, revokedCutoff),
        ),
      )
      .returning({ id: refreshToken.id });

    return { expired: expired.length, revoked: revoked.length };
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async runScheduledCleanup(): Promise<void> {
    const result = await this.cleanup();

    this.logger.log(
      `Refresh token cleanup: removed ${result.expired} expired and ${result.revoked} revoked tokens`,
    );
  }

  private get revokedGraceMs(): number {
    const hours = this.configService.getOrThrow<number>(
      'REFRESH_TOKEN_REVOKED_GRACE_HOURS',
    );

    return hours * 60 * 60 * 1000;
  }
}
