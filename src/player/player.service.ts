import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, count, eq, ilike, or, type SQL } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { DRIZZLE } from '../db/db.provider';
import { isUniqueViolation } from '../db/errors/is-unique-violation';
import { game, player, region } from '../db/schema';
import type { PaginatedResponse } from '../common/http/api-response';
import { PLAYER_ERROR_CODES } from './player-error-codes';
import { CreatePlayerDto } from './dto/create-player.dto';
import { PlayerQueryDto } from './dto/player-query.dto';
import type { PlayerResponseDto } from './dto/player-response.dto';
import { UpdatePlayerDto } from './dto/update-player.dto';

@Injectable()
export class PlayerService {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: PostgresJsDatabase,
  ) {}

  async create(createPlayerDto: CreatePlayerDto): Promise<PlayerResponseDto> {
    try {
      const [createdPlayer] = await this.db
        .insert(player)
        .values(createPlayerDto)
        .returning();

      return this.toResponse(createdPlayer);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException({
          code: PLAYER_ERROR_CODES.ALREADY_EXISTS,
          message: 'A player with this slug already exists',
        });
      }

      throw error;
    }
  }

  async findAll(
    query: PlayerQueryDto,
  ): Promise<PaginatedResponse<PlayerResponseDto>> {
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
        .select({
          player,
          gameName: game.name,
          regionName: region.name,
        })
        .from(player)
        .innerJoin(game, eq(player.gameId, game.id))
        .leftJoin(region, eq(player.regionId, region.id))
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
      data: data.map(({ player: item, regionName, gameName }) =>
        this.toResponse(item, gameName, regionName),
      ),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string): Promise<PlayerResponseDto> {
    const [foundPlayer] = await this.db
      .select({
        player,
        gameName: game.name,
        regionName: region.name,
      })
      .from(player)
      .innerJoin(game, eq(player.gameId, game.id))
      .leftJoin(region, eq(player.regionId, region.id))
      .where(eq(player.id, id));

    if (!foundPlayer) {
      throw new NotFoundException({
        code: PLAYER_ERROR_CODES.NOT_FOUND,
        message: 'Player not found',
      });
    }

    return this.toResponse(
      foundPlayer.player,
      foundPlayer.gameName,
      foundPlayer.regionName,
    );
  }

  async update(
    id: string,
    updatePlayerDto: UpdatePlayerDto,
  ): Promise<PlayerResponseDto> {
    if (Object.keys(updatePlayerDto).length === 0) {
      throw new BadRequestException({
        code: PLAYER_ERROR_CODES.EMPTY_UPDATE,
        message: 'At least one player field must be provided',
      });
    }

    try {
      const [updatedPlayer] = await this.db
        .update(player)
        .set(updatePlayerDto)
        .where(eq(player.id, id))
        .returning();

      if (!updatedPlayer) {
        throw new NotFoundException({
          code: PLAYER_ERROR_CODES.NOT_FOUND,
          message: 'Player not found',
        });
      }

      return this.toResponse(updatedPlayer);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException({
          code: PLAYER_ERROR_CODES.ALREADY_EXISTS,
          message: 'A player with this slug already exists',
        });
      }

      throw error;
    }
  }

  async remove(id: string): Promise<PlayerResponseDto> {
    const [deactivatedPlayer] = await this.db
      .update(player)
      .set({ isActive: false })
      .where(eq(player.id, id))
      .returning();

    if (!deactivatedPlayer) {
      throw new NotFoundException({
        code: PLAYER_ERROR_CODES.NOT_FOUND,
        message: 'Player not found',
      });
    }

    return this.toResponse(deactivatedPlayer);
  }

  private toResponse(
    row: typeof player.$inferSelect,
    gameName: string | null = null,
    regionName: string | null = null,
  ): PlayerResponseDto {
    return {
      id: row.id,
      slug: row.slug,
      nickname: row.nickname,
      realName: row.realName,
      gameId: row.gameId,
      gameName,
      regionName,
      regionId: row.regionId,
      birthday: row.birthday,
      isActive: row.isActive,
      role: row.role,
      extraData: row.extraData,
    };
  }
}
