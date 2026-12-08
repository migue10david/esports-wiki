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
      paths?: Record<
        string,
        {
          get?: { tags?: string[]; responses?: Record<string, unknown> };
          post?: { responses?: Record<string, unknown> };
        }
      >;
    };

    expect(document.openapi).toMatch(/^3\./);
    expect(document.info?.title).toBe('Esports Wiki API');
    expect(Object.keys(document.paths ?? {})).toEqual(
      expect.arrayContaining(['/api/game', '/health/live', '/health/ready']),
    );
    expect(document.paths?.['/api/game']?.get?.tags).toEqual(['game']);

    const regionPath = document.paths?.['/api/region'];
    expect(regionPath?.get?.responses?.['200']).toBeDefined();
    expect(regionPath?.get?.responses?.['400']).toBeDefined();
    expect(regionPath?.post?.responses?.['201']).toBeDefined();
    expect(regionPath?.post?.responses?.['401']).toBeDefined();
    expect(regionPath?.post?.responses?.['403']).toBeDefined();
    expect(regionPath?.post?.responses?.['409']).toBeDefined();
  });

  it('/docs (GET) serves the Swagger UI', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs')
      .expect(200);

    expect(response.headers['content-type']).toContain('text/html');
  });
});
