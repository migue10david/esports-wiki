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
import { PlayerModule } from './player.module';
import { PlayerService } from './player.service';
import { PlayerController } from './player.controller';

const PLAYER_ID = '00000000-0000-4000-8000-000000000001';
const PLAYER = {
  id: PLAYER_ID,
  slug: 'sample-player',
  nickname: 'Sample',
};
const INACTIVE_PLAYER = { ...PLAYER, isActive: false };
const PAGE = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0,
};
const playerService = {
  create: jest.fn().mockResolvedValue(PLAYER),
  findAll: jest.fn().mockResolvedValue({ data: [], meta: PAGE }),
  findOne: jest.fn().mockResolvedValue(PLAYER),
  update: jest.fn().mockResolvedValue(PLAYER),
  remove: jest.fn().mockResolvedValue(INACTIVE_PLAYER),
};

describe('PlayerController access policy', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('keeps player reads public', async () => {
    await request(app.getHttpServer())
      .get('/player')
      .expect(200)
      .expect({ data: [], meta: PAGE });
  });

  it('wraps single-player read responses in the standard data envelope', async () => {
    await request(app.getHttpServer())
      .get(`/player/${PLAYER_ID}`)
      .expect(200)
      .expect({ data: PLAYER });
  });

  it.each([
    ['create', () => request(app.getHttpServer()).post('/player').send(PLAYER)],
    [
      'update',
      () =>
        request(app.getHttpServer())
          .patch(`/player/${PLAYER_ID}`)
          .send({ nickname: 'Updated' }),
    ],
    [
      'delete',
      () => request(app.getHttpServer()).delete(`/player/${PLAYER_ID}`),
    ],
  ])('requires authentication to %s a player', async (_operation, send) => {
    await send().expect(401);
  });

  it.each([
    [
      'USER',
      'create',
      () => request(app.getHttpServer()).post('/player').send(PLAYER),
    ],
    [
      'USER',
      'update',
      () =>
        request(app.getHttpServer())
          .patch(`/player/${PLAYER_ID}`)
          .send({ nickname: 'Updated' }),
    ],
    [
      'EDITOR',
      'delete',
      () => request(app.getHttpServer()).delete(`/player/${PLAYER_ID}`),
    ],
  ])('denies %s permission to %s players', async (role, _operation, send) => {
    await send().set('Cookie', authCookie(role)).expect(403);
  });

  it('allows editors to create and update players', async () => {
    await request(app.getHttpServer())
      .post('/player')
      .set('Cookie', authCookie('EDITOR'))
      .send(PLAYER)
      .expect(201)
      .expect({ data: PLAYER });
    await request(app.getHttpServer())
      .patch(`/player/${PLAYER_ID}`)
      .set('Cookie', authCookie('EDITOR'))
      .send({ nickname: 'Updated' })
      .expect(200)
      .expect({ data: PLAYER });
  });

  it('allows administrators to delete players', async () => {
    await request(app.getHttpServer())
      .delete(`/player/${PLAYER_ID}`)
      .set('Cookie', authCookie('ADMIN'))
      .expect(200)
      .expect({ data: INACTIVE_PLAYER });
  });
});

it('imports AuthModule so Player mutation guards can resolve dependencies', () => {
  const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, PlayerModule) as
    unknown[] | undefined;

  expect(imports).toContain(AuthModule);
});

async function createTestApp() {
  const moduleRef = await Test.createTestingModule({
    controllers: [PlayerController],
    providers: [
      { provide: PlayerService, useValue: playerService },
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
            return { sub: PLAYER_ID, email: 'test@example.com', role };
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
