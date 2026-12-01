import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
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
