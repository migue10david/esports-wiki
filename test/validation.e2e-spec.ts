import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('Request validation (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects unknown fields with the unified error envelope', async () => {
    const response = await request(app.getHttpServer())
      .post('/game')
      .send({ slug: 'lol', name: 'League of Legends', notARealField: true })
      .expect(400);

    const body = response.body as {
      statusCode?: number;
      code?: string;
      message?: string;
      errors?: string[];
    };

    expect(body).toMatchObject({
      statusCode: 400,
      code: 'BAD_REQUEST',
      message: 'Validation failed',
    });
    expect(body.errors).toEqual(
      expect.arrayContaining([expect.stringContaining('notARealField')]),
    );
  });
});
