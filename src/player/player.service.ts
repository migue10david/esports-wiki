import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, count, eq, ilike, or, type SQL } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { DRIZZLE } from '../db/db.provider';
import { isUniqueViolation } from '../db/errors/is-unique-violation';
import { player } from '../db/schema';
import { CreatePlayerDto } from './dto/create-player.dto';
import { PlayerQueryDto } from './dto/player-query.dto';
import { UpdatePlayerDto } from './dto/update-player.dto';

@Injectable()
export class PlayerService {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: PostgresJsDatabase,
  ) {}

  async create(createPlayerDto: CreatePlayerDto) {
    try {
      const [createdPlayer] = await this.db
        .insert(player)
        .values(createPlayerDto)
        .returning();

      return createdPlayer;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('A player with this slug already exists');
      }

      throw error;
    }
  }

  async findAll(query: PlayerQueryDto) {
    const { page, limit, search, gameId, regionId, role, isActive } = query;
    const conditions: SQL[] = [];

    if (search) {
      const searchCondition = or(
        ilike(player.slug, `%${search}%`),
        ilike(player.nickname, `%${search}%`),
        ilike(player.realName, `%${search}%`),
      );

      if (searchCondition) {
        conditions.push(searchCondition);
      }
    }

    if (gameId) {
      conditions.push(eq(player.gameId, gameId));
    }

    if (regionId) {
      conditions.push(eq(player.regionId, regionId));
    }

    if (role) {
      conditions.push(eq(player.role, role));
    }

    if (isActive !== undefined) {
      conditions.push(eq(player.isActive, isActive));
    }

    const where = conditions.length ? and(...conditions) : undefined;
    const offset = (page - 1) * limit;
    const [data, totalResult] = await Promise.all([
      this.db
        .select()
        .from(player)
        .where(where)
        .orderBy(asc(player.nickname), asc(player.id))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: count(player.id) })
        .from(player)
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
    const [foundPlayer] = await this.db
      .select()
      .from(player)
      .where(eq(player.id, id));

    if (!foundPlayer) {
      throw new NotFoundException('Player not found');
    }

    return foundPlayer;
  }

  async update(id: string, updatePlayerDto: UpdatePlayerDto) {
    try {
      const [updatedPlayer] = await this.db
        .update(player)
        .set(updatePlayerDto)
        .where(eq(player.id, id))
        .returning();

      if (!updatedPlayer) {
        throw new NotFoundException('Player not found');
      }

      return updatedPlayer;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('A player with this slug already exists');
      }

      throw error;
    }
  }

  async remove(id: string) {
    const [deletedPlayer] = await this.db
      .delete(player)
      .where(eq(player.id, id))
      .returning();

    if (!deletedPlayer) {
      throw new NotFoundException('Player not found');
    }

    return deletedPlayer;
  }
}
