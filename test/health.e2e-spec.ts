import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('Health (e2e)', () => {
  let app: INestApplication<App>;
  const originalDatabaseUrl = process.env.DATABASE_URL;

  beforeAll(async () => {
    // Port 1 refuses connections, so readiness fails fast and deterministically.
    process.env.DATABASE_URL =
      'postgresql://user:password@127.0.0.1:1/esports_wiki';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    process.env.DATABASE_URL = originalDatabaseUrl;
  });

  it('/health/live (GET) reports ok without touching the database', async () => {
    const response = await request(app.getHttpServer())
      .get('/health/live')
      .expect(200);

    const body = response.body as { status?: string };

    expect(body.status).toBe('ok');
  });

  it('/health/ready (GET) reports down when the database is unreachable', async () => {
    const response = await request(app.getHttpServer())
      .get('/health/ready')
      .expect(503);

    const body = response.body as {
      statusCode?: number;
      code?: string;
      details?: { database?: { status?: string; message?: string } };
    };

    expect(body.statusCode).toBe(503);
    expect(body.code).toBe('SERVICE_UNAVAILABLE');
    expect(body.details?.database).toEqual({
      status: 'down',
      message: 'database is not reachable',
    });
  });
});
