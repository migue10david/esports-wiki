import { MODULE_METADATA } from '@nestjs/common/constants';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AuthModule } from '../auth/auth.module';
import { ACCESS_TOKEN_COOKIE } from '../auth/auth.constants';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PlayerHistoryModule } from './player-history.module';
import { PlayerHistoryService } from './player-history.service';
import { PlayerHistoryController } from './player-history.controller';

const HISTORY_ID = '00000000-0000-4000-8000-000000000001';
const HISTORY = {
  id: HISTORY_ID,
  teamDivisionId: '00000000-0000-4000-8000-000000000002',
  playerId: '00000000-0000-4000-8000-000000000003',
  joinDate: '2026-01-01',
  leaveDate: null,
  status: 'ACTIVE',
  isActive: true,
};
const INACTIVE_HISTORY = { ...HISTORY, isActive: false };
const PAGE = { page: 1, limit: 20, total: 0, totalPages: 0 };
const playerHistoryService = {
  create: jest.fn().mockResolvedValue(HISTORY),
  findAll: jest.fn().mockResolvedValue({ data: [], meta: PAGE }),
  findOne: jest.fn().mockResolvedValue(HISTORY),
  update: jest.fn().mockResolvedValue(HISTORY),
  remove: jest.fn().mockResolvedValue(INACTIVE_HISTORY),
};

describe('PlayerHistoryController access policy', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => jest.clearAllMocks());

  it('keeps reads public and wraps single responses', async () => {
    await request(app.getHttpServer())
      .get('/player-history')
      .expect(200)
      .expect({ data: [], meta: PAGE });
    await request(app.getHttpServer())
      .get(`/player-history/${HISTORY_ID}`)
      .expect(200)
      .expect({ data: HISTORY });
  });

  it.each([
    ['create', () => request(app.getHttpServer()).post('/player-history').send(HISTORY)],
    [
      'update',
      () =>
        request(app.getHttpServer())
          .patch(`/player-history/${HISTORY_ID}`)
          .send({ leaveDate: '2026-02-01' }),
    ],
    ['delete', () => request(app.getHttpServer()).delete(`/player-history/${HISTORY_ID}`)],
  ])('requires authentication to %s history', async (_operation, send) => {
    await send().expect(401);
  });

  it.each([
    ['USER', 'create', () => request(app.getHttpServer()).post('/player-history').send(HISTORY)],
    [
      'USER',
      'update',
      () =>
        request(app.getHttpServer())
          .patch(`/player-history/${HISTORY_ID}`)
          .send({ leaveDate: '2026-02-01' }),
    ],
    [
      'EDITOR',
      'delete',
      () => request(app.getHttpServer()).delete(`/player-history/${HISTORY_ID}`),
    ],
  ])('denies %s permission to %s history', async (role, _operation, send) => {
    await send().set('Cookie', authCookie(role)).expect(403);
  });

  it('allows editors to create and update history', async () => {
    await request(app.getHttpServer())
      .post('/player-history')
      .set('Cookie', authCookie('EDITOR'))
      .send(HISTORY)
      .expect(201)
      .expect({ data: HISTORY });
    await request(app.getHttpServer())
      .patch(`/player-history/${HISTORY_ID}`)
      .set('Cookie', authCookie('EDITOR'))
      .send({ leaveDate: '2026-02-01' })
      .expect(200)
      .expect({ data: HISTORY });
  });

  it('allows administrators to deactivate history', async () => {
    await request(app.getHttpServer())
      .delete(`/player-history/${HISTORY_ID}`)
      .set('Cookie', authCookie('ADMIN'))
      .expect(200)
      .expect({ data: INACTIVE_HISTORY });
  });
});

it('imports AuthModule so PlayerHistory guards can resolve dependencies', () => {
  const imports = Reflect.getMetadata(
    MODULE_METADATA.IMPORTS,
    PlayerHistoryModule,
  ) as unknown[] | undefined;
  expect(imports).toContain(AuthModule);
});

async function createTestApp() {
  const moduleRef = await Test.createTestingModule({
    controllers: [PlayerHistoryController],
    providers: [
      { provide: PlayerHistoryService, useValue: playerHistoryService },
      JwtAuthGuard,
      RolesGuard,
      {
        provide: JwtService,
        useValue: {
          verify: (token: string) => {
            const role = token.replace('token-', '');
            if (!['USER', 'EDITOR', 'ADMIN'].includes(role)) {
              throw new Error('Invalid test token');
            }
            return { sub: 'user-id', role };
          },
        },
      },
      {
        provide: ConfigService,
        useValue: { getOrThrow: () => 'test-secret' },
      },
    ],
  }).compile();
  const app = moduleRef.createNestApplication();
  app.use(cookieParser());
  await app.init();
  return app;
}

function authCookie(role: string): string {
  return `${ACCESS_TOKEN_COOKIE}=token-${role}`;
}
