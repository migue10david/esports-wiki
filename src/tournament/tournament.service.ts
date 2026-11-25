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
import { tournament } from '../db/schema';
import { CreateTournamentDto } from './dto/create-tournament.dto';
import { tournamentFilterMap, TournamentQueryDto } from './dto/tournament-query.dto';
import { UpdateTournamentDto } from './dto/update-tournament.dto';
import { buildWhere } from 'src/common/dto/filters-helper.dto';

@Injectable()
export class TournamentService {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: PostgresJsDatabase,
  ) {}

  async create(createTournamentDto: CreateTournamentDto) {
    try {
      const [createdTournament] = await this.db
        .insert(tournament)
        .values(this.toDatabaseValues(createTournamentDto))
        .returning();

      return createdTournament;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'A tournament with this slug already exists',
        );
      }

      throw error;
    }
  }

  async findAll(query: TournamentQueryDto) {
    const { page, limit, search, gameId, seriesId, tier, status } = query;
    // const conditions: SQL[] = [];

    // if (search) {
    //   const searchCondition = or(
    //     ilike(tournament.name, `%${search}%`),
    //     ilike(tournament.slug, `%${search}%`),
    //   );

    //   if (searchCondition) {
    //     conditions.push(searchCondition);
    //   }
    // }

    // if (gameId) conditions.push(eq(tournament.gameId, gameId));
    // if (seriesId) conditions.push(eq(tournament.seriesId, seriesId));
    // if (tier) conditions.push(eq(tournament.tier, tier));
    // if (status) conditions.push(eq(tournament.status, status));

    // const where = conditions.length ? and(...conditions) : undefined;
    const where = buildWhere(tournamentFilterMap, { search, gameId, seriesId, tier, status });
    const offset = (page - 1) * limit;
    const [data, totalResult] = await Promise.all([
      this.db
        .select()
        .from(tournament)
        .where(where)
        .orderBy(asc(tournament.name), asc(tournament.id))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: count(tournament.id) })
        .from(tournament)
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
    const [foundTournament] = await this.db
      .select()
      .from(tournament)
      .where(eq(tournament.id, id));

    if (!foundTournament) {
      throw new NotFoundException('Tournament not found');
    }

    return foundTournament;
  }

  async update(id: string, updateTournamentDto: UpdateTournamentDto) {
    try {
      const [updatedTournament] = await this.db
        .update(tournament)
        .set(this.toDatabaseValues(updateTournamentDto))
        .where(eq(tournament.id, id))
        .returning();

      if (!updatedTournament) {
        throw new NotFoundException('Tournament not found');
      }

      return updatedTournament;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'A tournament with this slug already exists',
        );
      }

      throw error;
    }
  }

  async remove(id: string) {
    const [deletedTournament] = await this.db
      .delete(tournament)
      .where(eq(tournament.id, id))
      .returning();

    if (!deletedTournament) {
      throw new NotFoundException('Tournament not found');
    }

    return deletedTournament;
  }

  private toDatabaseValues(
    dto: CreateTournamentDto,
  ): typeof tournament.$inferInsert;
  private toDatabaseValues(
    dto: UpdateTournamentDto,
  ): Partial<typeof tournament.$inferInsert>;
  private toDatabaseValues(
    dto: CreateTournamentDto | UpdateTournamentDto,
  ): Partial<typeof tournament.$inferInsert> {
    const { prizePool, ...values } = dto;

    return {
      ...values,
      ...(prizePool !== undefined && { prizePool: prizePool.toFixed(2) }),
    };
  }
}
