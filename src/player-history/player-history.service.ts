import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, count, eq, type SQL } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { DRIZZLE } from '../db/db.provider';
import { playerHistory } from '../db/schema';
import { CreatePlayerHistoryDto } from './dto/create-player-history.dto';
import { PlayerHistoryQueryDto } from './dto/player-history-query.dto';
import { UpdatePlayerHistoryDto } from './dto/update-player-history.dto';

@Injectable()
export class PlayerHistoryService {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: PostgresJsDatabase,
  ) {}

  async create(createPlayerHistoryDto: CreatePlayerHistoryDto) {
    const [createdPlayerHistory] = await this.db
      .insert(playerHistory)
      .values(createPlayerHistoryDto)
      .returning();

    return createdPlayerHistory;
  }

  async findAll(query: PlayerHistoryQueryDto) {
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
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const [foundPlayerHistory] = await this.db
      .select()
      .from(playerHistory)
      .where(eq(playerHistory.id, id));

    if (!foundPlayerHistory) {
      throw new NotFoundException('Player history not found');
    }

    return foundPlayerHistory;
  }

  async update(id: string, updatePlayerHistoryDto: UpdatePlayerHistoryDto) {
    const [updatedPlayerHistory] = await this.db
      .update(playerHistory)
      .set(updatePlayerHistoryDto)
      .where(eq(playerHistory.id, id))
      .returning();

    if (!updatedPlayerHistory) {
      throw new NotFoundException('Player history not found');
    }

    return updatedPlayerHistory;
  }

  async remove(id: string) {
    const [deletedPlayerHistory] = await this.db
      .delete(playerHistory)
      .where(eq(playerHistory.id, id))
      .returning();

    if (!deletedPlayerHistory) {
      throw new NotFoundException('Player history not found');
    }

    return deletedPlayerHistory;
  }
}
