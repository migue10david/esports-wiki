import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PlayerHistoryService } from './player-history.service';

const HISTORY_ID = '00000000-0000-4000-8000-000000000001';
const TEAM_DIVISION_ID = '00000000-0000-4000-8000-000000000002';
const PLAYER_ID = '00000000-0000-4000-8000-000000000003';
const HISTORY_ROW = {
  id: HISTORY_ID,
  teamDivisionId: TEAM_DIVISION_ID,
  playerId: PLAYER_ID,
  joinDate: '2026-01-01',
  leaveDate: null,
  status: 'ACTIVE' as const,
  isActive: true,
  internalColumn: 'not public',
};

describe('PlayerHistoryService', () => {
  let db: Record<string, jest.Mock>;
  let service: PlayerHistoryService;

  beforeEach(() => {
    db = {
      insert: jest.fn(),
      select: jest.fn(),
      update: jest.fn(),
    };
    service = new PlayerHistoryService(db as never);
  });

  it('projects created history to the public response fields', async () => {
    const returning = jest.fn().mockResolvedValue([HISTORY_ROW]);
    db.insert.mockReturnValue({
      values: jest.fn().mockReturnValue({ returning }),
    });

    await expect(
      service.create({
        teamDivisionId: TEAM_DIVISION_ID,
        playerId: PLAYER_ID,
        joinDate: '2026-01-01',
      }),
    ).resolves.toEqual({
      id: HISTORY_ID,
      teamDivisionId: TEAM_DIVISION_ID,
      playerId: PLAYER_ID,
      joinDate: '2026-01-01',
      leaveDate: null,
      isActive: true,
      status: 'ACTIVE',
    });
  });

  it('preserves pagination and filters in the list response', async () => {
    const rowsQuery = {
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      offset: jest.fn().mockResolvedValue([HISTORY_ROW]),
    };
    const countQuery = {
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockResolvedValue([{ count: '1' }]),
    };
    db.select.mockReturnValueOnce(rowsQuery).mockReturnValueOnce(countQuery);

    await expect(
      service.findAll({
        page: 2,
        limit: 10,
        playerId: PLAYER_ID,
        teamDivisionId: TEAM_DIVISION_ID,
        isActive: true,
      }),
    ).resolves.toEqual({
      data: [
        {
          id: HISTORY_ID,
          teamDivisionId: TEAM_DIVISION_ID,
          playerId: PLAYER_ID,
          joinDate: '2026-01-01',
          leaveDate: null,
          isActive: true,
          status: 'ACTIVE',
        },
      ],
      meta: { page: 2, limit: 10, total: 1, totalPages: 1 },
    });
    expect(rowsQuery.limit).toHaveBeenCalledWith(10);
    expect(rowsQuery.offset).toHaveBeenCalledWith(10);
  });

  it('rejects a duplicate current status with a stable conflict code', async () => {
    const duplicateError = Object.assign(new Error('duplicate'), {
      code: '23505',
    });
    db.insert.mockReturnValue({
      values: jest.fn().mockReturnValue({
        returning: jest.fn().mockRejectedValue(duplicateError),
      }),
    });

    await expect(
      service.create({
        teamDivisionId: TEAM_DIVISION_ID,
        playerId: PLAYER_ID,
        joinDate: '2026-01-01',
        status: 'LOAN',
      }),
    ).rejects.toMatchObject({
      response: {
        code: 'PLAYER_HISTORY_CURRENT_STATUS_ALREADY_USED',
      },
    });
  });

  it('rejects an empty update with a stable error code', async () => {
    await expect(service.update(HISTORY_ID, {})).rejects.toMatchObject({
      response: {
        code: 'PLAYER_HISTORY_UPDATE_EMPTY',
        message: 'At least one player history field must be provided',
      },
    });
  });

  it('deactivates history without deleting the row', async () => {
    const returning = jest.fn().mockResolvedValue([
      { ...HISTORY_ROW, isActive: false },
    ]);
    const where = jest.fn().mockReturnValue({ returning });
    const set = jest.fn().mockReturnValue({ where });
    db.update.mockReturnValue({ set });

    await expect(service.remove(HISTORY_ID)).resolves.toMatchObject({
      id: HISTORY_ID,
      isActive: false,
      status: 'ACTIVE',
    });
    expect(db.update).toHaveBeenCalled();
    expect(set).toHaveBeenCalledWith({ isActive: false });
  });

  it('returns a coded not-found error', async () => {
    const where = jest.fn().mockResolvedValue([]);
    db.select.mockReturnValue({
      from: jest.fn().mockReturnValue({ where }),
    });

    await expect(service.findOne(HISTORY_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
