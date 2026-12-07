import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { DRIZZLE } from './../src/db/db.provider';
import { users } from './../src/db/schema';

const EMAIL = `auth-e2e-${Date.now()}@example.com`;
const PASSWORD = 'super-secret-password';

interface SetCookieHeaders {
  headers: Record<string, string | string[] | undefined>;
}

function getCookie(response: SetCookieHeaders, name: string): string {
  const header = response.headers['set-cookie'];
  const cookies = Array.isArray(header) ? header : header ? [header] : [];
  const match = cookies.find((cookie) => cookie.startsWith(`${name}=`));

  if (!match) {
    throw new Error(`Missing ${name} cookie`);
  }

  return match.split(';')[0].split('=').slice(1).join('=');
}

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let db: PostgresJsDatabase;
  let agent: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    db = app.get<PostgresJsDatabase>(DRIZZLE);
    agent = request.agent(app.getHttpServer());
  });

  afterAll(async () => {
    await db.delete(users).where(eq(users.email, EMAIL));
    await app.close();
  });

  it('registers a user and sets httpOnly cookies', async () => {
    const response = await agent
      .post('/auth/register')
      .send({ email: EMAIL, password: PASSWORD, name: 'E2E User' })
      .expect(201);

    const body = response.body as {
      message?: string;
      accessToken?: string;
      refreshToken?: string;
      password?: string;
      passwordHash?: string;
      password_hash?: string;
    };

    expect(body.message).toBe('Registered successfully');
    expect(typeof body.accessToken).toBe('string');
    expect(typeof body.refreshToken).toBe('string');
    expect(body.password).toBeUndefined();
    expect(body.passwordHash).toBeUndefined();
    expect(body.password_hash).toBeUndefined();

    const cookies = response.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((cookie) => cookie.startsWith('access_token='))).toBe(
      true,
    );
    expect(cookies.some((cookie) => cookie.startsWith('refresh_token='))).toBe(
      true,
    );
    expect(cookies.every((cookie) => /HttpOnly/i.test(cookie))).toBe(true);
  });

  it('rejects a duplicate email regardless of case', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: EMAIL.toUpperCase(), password: PASSWORD, name: 'Dup' })
      .expect(409);
  });

  it('rejects a wrong password with a generic message', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: EMAIL, password: 'wrong-password' })
      .expect(401);

    expect((response.body as { message?: string }).message).toBe(
      'Invalid credentials',
    );
  });

  it('rejects an unknown email with the same generic message', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'nobody@example.com', password: PASSWORD })
      .expect(401);

    expect((response.body as { message?: string }).message).toBe(
      'Invalid credentials',
    );
  });

  it('rejects /auth/me without a cookie', async () => {
    await request(app.getHttpServer()).get('/auth/me').expect(401);
  });

  it('returns the token payload from /auth/me when authenticated', async () => {
    const response = await agent.get('/auth/me').expect(200);
    const body = response.body as { sub?: string; email?: string };

    expect(body.email).toBe(EMAIL);
    expect(typeof body.sub).toBe('string');
  });

  it('rotates refresh tokens and detects reuse of the old one', async () => {
    const server = app.getHttpServer();

    const loginResponse = await request(server)
      .post('/auth/login')
      .send({ email: EMAIL, password: PASSWORD })
      .expect(200);

    const loginBody = loginResponse.body as {
      accessToken?: string;
      refreshToken?: string;
    };

    expect(typeof loginBody.accessToken).toBe('string');
    expect(typeof loginBody.refreshToken).toBe('string');

    const firstRefresh = getCookie(loginResponse, 'refresh_token');

    const refreshResponse = await request(server)
      .post('/auth/refresh')
      .set('Cookie', `refresh_token=${firstRefresh}`)
      .expect(200);

    const refreshBody = refreshResponse.body as {
      accessToken?: string;
      refreshToken?: string;
    };

    expect(typeof refreshBody.accessToken).toBe('string');
    expect(typeof refreshBody.refreshToken).toBe('string');

    const secondRefresh = getCookie(refreshResponse, 'refresh_token');

    expect(secondRefresh).not.toBe(firstRefresh);

    await request(server)
      .post('/auth/refresh')
      .set('Cookie', `refresh_token=${firstRefresh}`)
      .expect(401);

    // Reuse revoked the whole family, including the newest token.
    await request(server)
      .post('/auth/refresh')
      .set('Cookie', `refresh_token=${secondRefresh}`)
      .expect(401);
  });

  it('logs out, clears the cookies and revokes the session', async () => {
    const logoutResponse = await agent.post('/auth/logout').expect(200);

    expect((logoutResponse.body as { message?: string }).message).toBe(
      'Logged out successfully',
    );

    await agent.get('/auth/me').expect(401);
  });
});
