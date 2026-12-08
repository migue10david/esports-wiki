import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { DRIZZLE } from './../src/db/db.provider';
import { region, users } from './../src/db/schema';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type { UserRole } from './../src/auth/roles';

const ADMIN_EMAIL = `region-admin-${Date.now()}@example.com`;
const USER_EMAIL = `region-user-${Date.now()}@example.com`;
const EDITOR_EMAIL = `region-editor-${Date.now()}@example.com`;
const PASSWORD = 'super-secret-password';
const REGION_CODE = `R${Date.now()}`;
const EDITOR_REGION_CODE = `E${Date.now()}`;

type RegionResponse = {
  data: {
    id: string;
    name: string;
    code: string;
  };
};

type RegionListResponse = {
  data: RegionResponse['data'][];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

type ErrorResponse = {
  code: string;
};

describe('Region API (e2e)', () => {
  let app: INestApplication<App>;
  let db: PostgresJsDatabase;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    db = app.get<PostgresJsDatabase>(DRIZZLE);
  });

  afterAll(async () => {
    await db.delete(region).where(eq(region.code, REGION_CODE));
    await db.delete(region).where(eq(region.code, EDITOR_REGION_CODE));
    await db.delete(users).where(eq(users.email, ADMIN_EMAIL));
    await db.delete(users).where(eq(users.email, USER_EMAIL));
    await db.delete(users).where(eq(users.email, EDITOR_EMAIL));
    await app.close();
  });

  it('returns standardized collection and item responses', async () => {
    const admin = request.agent(app.getHttpServer());
    await registerAndPromote(admin, ADMIN_EMAIL, db);

    const createResponse = await admin
      .post('/region')
      .send({ name: 'Test Region', code: REGION_CODE })
      .expect(201);
    const createBody = createResponse.body as RegionResponse;

    expect(createBody.data.name).toBe('Test Region');
    expect(createBody.data.code).toBe(REGION_CODE);
    expectRegionShape(createBody.data);

    const duplicateResponse = await admin
      .post('/region')
      .send({ name: 'Test Region', code: REGION_CODE })
      .expect(409);

    expect((duplicateResponse.body as ErrorResponse).code).toBe(
      'REGION_ALREADY_EXISTS',
    );

    const listResponse = await request(app.getHttpServer())
      .get('/region?page=1&limit=20')
      .expect(200);
    const listBody = listResponse.body as RegionListResponse;

    expect(listBody.data.some(({ code }) => code === REGION_CODE)).toBe(true);
    expect(listBody.meta.page).toBe(1);
    expect(listBody.meta.limit).toBe(20);
    expect(typeof listBody.meta.total).toBe('number');
    expect(typeof listBody.meta.totalPages).toBe('number');
    listBody.data.forEach(expectRegionShape);

    await request(app.getHttpServer())
      .get(`/region/${createBody.data.id}`)
      .expect(200)
      .expect(({ body }) => {
        const typedBody = body as RegionResponse;
        expect(typedBody.data.code).toBe(REGION_CODE);
        expectRegionShape(typedBody.data);
      });

    await request(app.getHttpServer())
      .get(`/region/code/%20${REGION_CODE.toLowerCase()}%20`)
      .expect(200)
      .expect(({ body }) => {
        const typedBody = body as RegionResponse;
        expect(typedBody.data.code).toBe(REGION_CODE);
      });

    const emptyUpdateResponse = await admin
      .patch(`/region/${createBody.data.id}`)
      .send({})
      .expect(400);

    expect((emptyUpdateResponse.body as ErrorResponse).code).toBe(
      'REGION_UPDATE_EMPTY',
    );

    await admin
      .patch(`/region/${createBody.data.id}`)
      .send({ name: 'Updated Test Region' })
      .expect(200)
      .expect(({ body }) => {
        const typedBody = body as RegionResponse;
        expect(typedBody.data.name).toBe('Updated Test Region');
        expectRegionShape(typedBody.data);
      });

    await admin
      .delete(`/region/${createBody.data.id}`)
      .expect(200)
      .expect(({ body }) => {
        const typedBody = body as RegionResponse;
        expect(typedBody.data.code).toBe(REGION_CODE);
        expectRegionShape(typedBody.data);
      });

    const deletedResponse = await request(app.getHttpServer())
      .get(`/region/${createBody.data.id}`)
      .expect(404);

    expect((deletedResponse.body as ErrorResponse).code).toBe(
      'REGION_NOT_FOUND',
    );
  });

  it('rejects non-admin users from region creation', async () => {
    const user = request.agent(app.getHttpServer());
    await user
      .post('/auth/register')
      .send({
        email: USER_EMAIL,
        password: PASSWORD,
        name: 'Region User',
      })
      .expect(201);

    await user
      .post('/region')
      .send({ name: 'Unauthorized Region', code: `U${Date.now()}` })
      .expect(403);

    await user
      .patch(`/region/${randomUUID()}`)
      .send({ name: 'Nope' })
      .expect(403);
    await user.delete(`/region/${randomUUID()}`).expect(403);
  });

  it('rejects invalid pagination parameters', async () => {
    await request(app.getHttpServer()).get('/region?page=0').expect(400);
    await request(app.getHttpServer()).get('/region?limit=101').expect(400);
    await request(app.getHttpServer())
      .get('/region?page=not-a-number')
      .expect(400);
  });

  it('allows editors to create and update but not delete regions', async () => {
    const editor = request.agent(app.getHttpServer());
    await registerAndPromote(editor, EDITOR_EMAIL, db, 'EDITOR');

    const createResponse = await editor
      .post('/region')
      .send({ name: 'Editor Region', code: EDITOR_REGION_CODE })
      .expect(201);
    const createBody = createResponse.body as RegionResponse;

    await editor
      .patch(`/region/${createBody.data.id}`)
      .send({ name: 'Updated Editor Region' })
      .expect(200);

    await editor.delete(`/region/${createBody.data.id}`).expect(403);
  });
});

async function registerAndPromote(
  agent: ReturnType<typeof request.agent>,
  email: string,
  db: PostgresJsDatabase,
  role: UserRole = 'ADMIN',
): Promise<void> {
  await agent
    .post('/auth/register')
    .send({ email, password: PASSWORD, name: 'Region Admin' })
    .expect(201);

  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email));

  await db.update(users).set({ role }).where(eq(users.id, user.id));

  await agent
    .post('/auth/login')
    .send({ email, password: PASSWORD })
    .expect(200);
}

function expectRegionShape(value: RegionResponse['data']): void {
  expect(Object.keys(value).sort()).toEqual(['code', 'id', 'name']);
}
