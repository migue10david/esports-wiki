import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, desc, count, eq, type SQL } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { DRIZZLE } from '../db/db.provider';
import { playerHistory } from '../db/schema';
import { CreatePlayerHistoryDto } from './dto/create-player-history.dto';
import { PlayerHistoryQueryDto } from './dto/player-history-query.dto';
import { UpdatePlayerHistoryDto } from './dto/update-player-history.dto';
import { PlayerHistoryResponseDto } from './dto/player-history-response.dto';
import { PLAYER_HISTORY_ERROR_CODES } from './player-history-error-codes';
import { isUniqueViolation } from '../db/errors/is-unique-violation';

@Injectable()
export class PlayerHistoryService {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: PostgresJsDatabase,
  ) {}

  async create(
    createPlayerHistoryDto: CreatePlayerHistoryDto,
  ): Promise<PlayerHistoryResponseDto> {
    try {
      const [createdPlayerHistory] = await this.db
        .insert(playerHistory)
        .values(createPlayerHistoryDto)
        .returning();

      return this.toResponse(createdPlayerHistory);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw this.currentStatusConflict();
      }
      throw error;
    }
  }

  async findAll(query: PlayerHistoryQueryDto): Promise<{
    data: PlayerHistoryResponseDto[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { page, limit, teamDivisionId, playerId, isActive } = query;
    const conditions: SQL[] = [];

    if (teamDivisionId) {
      conditions.push(eq(playerHistory.teamDivisionId, teamDivisionId));
    }

    if (playerId) {
      conditions.push(eq(playerHistory.playerId, playerId));
    }

    if (isActive !== undefined) {
      conditions.push(eq(playerHistory.isActive, isActive));
    }

    const where = conditions.length ? and(...conditions) : undefined;
    const offset = (page - 1) * limit;
    const [data, totalResult] = await Promise.all([
      this.db
        .select()
        .from(playerHistory)
        .where(where)
        .orderBy(desc(playerHistory.joinDate), desc(playerHistory.id))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: count(playerHistory.id) })
        .from(playerHistory)
        .where(where),
    ]);

    const total = Number(totalResult[0]?.count ?? 0);

    return {
      data: data.map((row) => this.toResponse(row)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string): Promise<PlayerHistoryResponseDto> {
    const [foundPlayerHistory] = await this.db
      .select()
      .from(playerHistory)
      .where(eq(playerHistory.id, id));

    if (!foundPlayerHistory) {
      throw new NotFoundException({
        code: PLAYER_HISTORY_ERROR_CODES.NOT_FOUND,
        message: 'Player history not found',
      });
    }

    return this.toResponse(foundPlayerHistory);
  }

  async update(
    id: string,
    updatePlayerHistoryDto: UpdatePlayerHistoryDto,
  ): Promise<PlayerHistoryResponseDto> {
    if (Object.keys(updatePlayerHistoryDto).length === 0) {
      throw new BadRequestException({
        code: PLAYER_HISTORY_ERROR_CODES.EMPTY_UPDATE,
        message: 'At least one player history field must be provided',
      });
    }

    try {
      const [updatedPlayerHistory] = await this.db
        .update(playerHistory)
        .set(updatePlayerHistoryDto)
        .where(eq(playerHistory.id, id))
        .returning();

      if (!updatedPlayerHistory) {
        throw new NotFoundException({
          code: PLAYER_HISTORY_ERROR_CODES.NOT_FOUND,
          message: 'Player history not found',
        });
      }

      return this.toResponse(updatedPlayerHistory);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw this.currentStatusConflict();
      }
      throw error;
    }
  }

  async remove(id: string): Promise<PlayerHistoryResponseDto> {
    const [deactivatedPlayerHistory] = await this.db
      .update(playerHistory)
      .set({ isActive: false })
      .where(eq(playerHistory.id, id))
      .returning();

    if (!deactivatedPlayerHistory) {
      throw new NotFoundException({
        code: PLAYER_HISTORY_ERROR_CODES.NOT_FOUND,
        message: 'Player history not found',
      });
    }

    return this.toResponse(deactivatedPlayerHistory);
  }

  private toResponse(
    row: typeof playerHistory.$inferSelect,
  ): PlayerHistoryResponseDto {
    return {
      id: row.id,
      teamDivisionId: row.teamDivisionId,
      playerId: row.playerId,
      joinDate: row.joinDate,
      leaveDate: row.leaveDate,
      isActive: row.isActive,
      status: row.status,
    };
  }

  private currentStatusConflict(): ConflictException {
    return new ConflictException({
      code: PLAYER_HISTORY_ERROR_CODES.CURRENT_STATUS_ALREADY_USED,
      message: 'The player already has a current history with this status',
    });
  }
}
