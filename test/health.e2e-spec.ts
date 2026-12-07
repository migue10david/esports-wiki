import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import postgres from 'postgres';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { PG_CLIENT, type PgClient } from './../src/db/db.provider';

describe('Health (e2e)', () => {
  let app: INestApplication<App>;
  let unreachableClient: PgClient;

  beforeAll(async () => {
    // Port 1 refuses connections, so readiness fails fast and deterministically.
    // The client is overridden at the provider level instead of mutating
    // process.env: ConfigModule.forRoot() runs when AppModule is imported, so
    // setting DATABASE_URL later would be ignored.
    unreachableClient = postgres(
      'postgresql://user:password@127.0.0.1:1/esports_wiki',
      { connect_timeout: 1, max: 1 },
    );

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PG_CLIENT)
      .useValue(unreachableClient)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await unreachableClient.end({ timeout: 1 });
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
