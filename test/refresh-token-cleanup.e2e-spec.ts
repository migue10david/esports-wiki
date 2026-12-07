import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { randomUUID } from 'crypto';
import { AppModule } from './../src/app.module';
import { RefreshTokenCleanupService } from './../src/auth/refresh-token-cleanup.service';
import { DRIZZLE } from './../src/db/db.provider';
import { refreshToken, users } from './../src/db/schema';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

describe('Refresh token cleanup (e2e)', () => {
  let app: INestApplication;
  let db: PostgresJsDatabase;
  let cleanup: RefreshTokenCleanupService;
  let userId: string;

  const now = new Date('2026-01-01T00:00:00.000Z');
  const email = `cleanup-e2e-${Date.now()}@example.com`;

  function token(expiresAt: Date, revokedAt: Date | null) {
    return {
      userId,
      tokenHash: randomUUID(),
      familyId: randomUUID(),
      expiresAt,
      revokedAt,
    };
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    db = app.get<PostgresJsDatabase>(DRIZZLE);
    cleanup = app.get(RefreshTokenCleanupService);

    const [user] = await db
      .insert(users)
      .values({ name: 'Cleanup', email, passwordHash: 'hash' })
      .returning({ id: users.id });

    userId = user.id;
  });

  afterAll(async () => {
    await db.delete(users).where(eq(users.email, email));
    await app.close();
  });

  it('deletes expired and long-revoked tokens but keeps active ones', async () => {
    const expired = token(new Date(now.getTime() - HOUR_MS), null);

    const expiredAndRevoked = token(
      new Date(now.getTime() - HOUR_MS),
      new Date(now.getTime() - HOUR_MS),
    );

    const revokedPastGrace = token(
      new Date(now.getTime() + DAY_MS),
      new Date(now.getTime() - 2 * DAY_MS),
    );

    const revokedWithinGrace = token(
      new Date(now.getTime() + DAY_MS),
      new Date(now.getTime() - HOUR_MS),
    );

    const active = token(new Date(now.getTime() + DAY_MS), null);

    const inserted = await db
      .insert(refreshToken)
      .values([
        expired,
        expiredAndRevoked,
        revokedPastGrace,
        revokedWithinGrace,
        active,
      ])
      .returning({ id: refreshToken.id, tokenHash: refreshToken.tokenHash });

    const byHash = new Map(inserted.map((row) => [row.tokenHash, row.id]));

    const result = await cleanup.cleanup(now);

    expect(result).toEqual({ expired: 2, revoked: 1 });

    const remaining = await db
      .select({ id: refreshToken.id })
      .from(refreshToken)
      .where(eq(refreshToken.userId, userId));

    expect(remaining.map((row) => row.id).sort()).toEqual(
      [byHash.get(revokedWithinGrace.tokenHash), byHash.get(active.tokenHash)]
        .map((id) => id as string)
        .sort(),
    );
  });
});
