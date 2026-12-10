import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PlayerService } from './player.service';

const PLAYER_ID = '00000000-0000-4000-8000-000000000001';
const GAME_ID = '00000000-0000-4000-8000-000000000002';
const REGION_ID = '00000000-0000-4000-8000-000000000003';
const PLAYER_ROW = {
  id: PLAYER_ID,
  slug: 'sample-player',
  nickname: 'Sample',
  realName: null,
  gameId: GAME_ID,
  regionId: REGION_ID,
  birthday: null,
  isActive: true,
  role: 'MID',
  extraData: { source: 'test' },
  internalColumn: 'must not escape the response',
};
const PLAYER_RESPONSE = {
  id: PLAYER_ID,
  slug: 'sample-player',
  nickname: 'Sample',
  realName: null,
  gameId: GAME_ID,
  gameName: null,
  regionId: REGION_ID,
  regionName: null,
  birthday: null,
  isActive: true,
  role: 'MID',
  extraData: { source: 'test' },
};
const PLAYER_LIST_RESPONSE = {
  ...PLAYER_RESPONSE,
  gameName: 'Dota 2',
  regionName: 'Europe',
};
const PLAYER_QUERY_ROW = {
  player: PLAYER_ROW,
  gameName: 'Dota 2',
  regionName: 'Europe',
};

describe('PlayerService', () => {
  let db: Record<string, jest.Mock>;
  let service: PlayerService;

  beforeEach(() => {
    db = {
      insert: jest.fn(),
      select: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    service = new PlayerService(db as never);
  });

  it('projects create results to the public Player response fields', async () => {
    const returning = jest.fn().mockResolvedValue([PLAYER_ROW]);
    const values = jest.fn().mockReturnValue({ returning });
    db.insert.mockReturnValue({ values });

    await expect(
      service.create({
        slug: PLAYER_ROW.slug,
        nickname: PLAYER_ROW.nickname,
        gameId: GAME_ID,
      }),
    ).resolves.toEqual(PLAYER_RESPONSE);
  });

  it('returns the stable duplicate-slug error code', async () => {
    const databaseError = Object.assign(new Error('duplicate'), {
      code: '23505',
    });
    const returning = jest.fn().mockRejectedValue(databaseError);
    db.insert.mockReturnValue({
      values: jest.fn().mockReturnValue({ returning }),
    });

    try {
      await service.create({
        slug: PLAYER_ROW.slug,
        nickname: PLAYER_ROW.nickname,
        gameId: GAME_ID,
      });
      throw new Error('Expected a duplicate-slug conflict');
    } catch (error) {
      expect(error).toBeInstanceOf(ConflictException);
      expect((error as ConflictException).getResponse()).toMatchObject({
        code: 'PLAYER_ALREADY_EXISTS',
        message: 'A player with this slug already exists',
      });
    }
  });

  it('returns mapped list rows and preserves filter and pagination behavior', async () => {
    const rowsQuery = {
      from: jest.fn().mockReturnThis(),
      innerJoin: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      offset: jest.fn().mockResolvedValue([PLAYER_ROW]),
    };
    const countQuery = {
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockResolvedValue([{ count: '1' }]),
    };
    db.select.mockReturnValueOnce(rowsQuery).mockReturnValueOnce(countQuery);
    rowsQuery.offset.mockResolvedValue([PLAYER_QUERY_ROW]);

    await expect(
      service.findAll({
        page: 2,
        limit: 5,
        search: 'Sample',
        gameId: GAME_ID,
        regionId: REGION_ID,
        role: 'MID',
        isActive: false,
      }),
    ).resolves.toEqual({
      data: [PLAYER_LIST_RESPONSE],
      meta: { page: 2, limit: 5, total: 1, totalPages: 1 },
    });

    expect(rowsQuery.where).toHaveBeenCalledWith(
      countQuery.where.mock.calls[0][0],
    );
    expect(rowsQuery.limit).toHaveBeenCalledWith(5);
    expect(rowsQuery.offset).toHaveBeenCalledWith(5);
  });

  it('returns the stable not-found code for a missing player', async () => {
    const playerQuery = {
      from: jest.fn().mockReturnThis(),
      innerJoin: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockResolvedValue([]),
    };
    db.select.mockReturnValue(playerQuery);

    try {
      await service.findOne(PLAYER_ID);
      throw new Error('Expected a missing-player error');
    } catch (error) {
      expect(error).toBeInstanceOf(NotFoundException);
      expect((error as NotFoundException).getResponse()).toMatchObject({
        code: 'PLAYER_NOT_FOUND',
        message: 'Player not found',
      });
    }
  });

  it('includes related game and region names in a single-player response', async () => {
    const playerQuery = {
      from: jest.fn().mockReturnThis(),
      innerJoin: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockResolvedValue([PLAYER_QUERY_ROW]),
    };
    db.select.mockReturnValue(playerQuery);

    await expect(service.findOne(PLAYER_ID)).resolves.toEqual(
      PLAYER_LIST_RESPONSE,
    );
  });

  it('rejects empty updates before issuing a database query', async () => {
    try {
      await service.update(PLAYER_ID, {});
      throw new Error('Expected an empty-update error');
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        code: 'PLAYER_UPDATE_EMPTY',
        message: 'At least one player field must be provided',
      });
    }

    expect(db.update).not.toHaveBeenCalled();
  });

  it('returns a stable not-found code when update matches no player', async () => {
    db.update.mockReturnValue({
      set: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnValue({
          returning: jest.fn().mockResolvedValue([]),
        }),
      }),
    });

    try {
      await service.update(PLAYER_ID, { nickname: 'Updated' });
      throw new Error('Expected a missing-player error');
    } catch (error) {
      expect(error).toBeInstanceOf(NotFoundException);
      expect((error as NotFoundException).getResponse()).toMatchObject({
        code: 'PLAYER_NOT_FOUND',
        message: 'Player not found',
      });
    }
  });

  it('deactivates a player without deleting the player or its history', async () => {
    const inactivePlayer = { ...PLAYER_ROW, isActive: false };
    const returning = jest.fn().mockResolvedValue([inactivePlayer]);
    const where = jest.fn().mockReturnValue({ returning });
    const set = jest.fn().mockReturnValue({ where });
    db.update.mockReturnValue({ set });

    await expect(service.remove(PLAYER_ID)).resolves.toEqual({
      ...PLAYER_RESPONSE,
      isActive: false,
    });

    expect(db.update).toHaveBeenCalled();
    expect(set).toHaveBeenCalledWith({ isActive: false });
    expect(where).toHaveBeenCalled();
    expect(db.delete).not.toHaveBeenCalled();
  });

  it('returns the stable not-found code when deactivation matches no player', async () => {
    const returning = jest.fn().mockResolvedValue([]);
    const where = jest.fn().mockReturnValue({ returning });
    const set = jest.fn().mockReturnValue({ where });
    db.update.mockReturnValue({ set });

    try {
      await service.remove(PLAYER_ID);
      throw new Error('Expected a missing-player error');
    } catch (error) {
      expect(error).toBeInstanceOf(NotFoundException);
      expect((error as NotFoundException).getResponse()).toMatchObject({
        code: 'PLAYER_NOT_FOUND',
        message: 'Player not found',
      });
    }
    expect(db.delete).not.toHaveBeenCalled();
  });
});
