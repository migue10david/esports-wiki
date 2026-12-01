import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { setupSwagger } from './../src/swagger';

describe('API docs (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // Mirrors main.ts so the documented paths are the URLs the server serves.
    app.setGlobalPrefix('/api', { exclude: ['health/live', 'health/ready'] });
    setupSwagger(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/docs-json (GET) publishes the OpenAPI document', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);

    const document = response.body as {
      openapi?: string;
      info?: { title?: string };
      paths?: Record<string, { get?: { tags?: string[] } }>;
    };

    expect(document.openapi).toMatch(/^3\./);
    expect(document.info?.title).toBe('Esports Wiki API');
    expect(Object.keys(document.paths ?? {})).toEqual(
      expect.arrayContaining(['/api/game', '/health/live', '/health/ready']),
    );
    expect(document.paths?.['/api/game']?.get?.tags).toEqual(['game']);
  });

  it('/docs (GET) serves the Swagger UI', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs')
      .expect(200);

    expect(response.headers['content-type']).toContain('text/html');
  });
});
