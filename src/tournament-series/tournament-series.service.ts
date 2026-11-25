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
import { tournamentSeries } from '../db/schema';
import { CreateTournamentSeriesDto } from './dto/create-tournament-series.dto';
import { TournamentSeriesQueryDto } from './dto/tournament-series-query.dto';
import { UpdateTournamentSeriesDto } from './dto/update-tournament-series.dto';

@Injectable()
export class TournamentSeriesService {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: PostgresJsDatabase,
  ) {}

  async create(createTournamentSeriesDto: CreateTournamentSeriesDto) {
    try {
      const [createdTournamentSeries] = await this.db
        .insert(tournamentSeries)
        .values(createTournamentSeriesDto)
        .returning();

      return createdTournamentSeries;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'A tournament series with this slug already exists',
        );
      }

      throw error;
    }
  }

  async findAll(query: TournamentSeriesQueryDto) {
    const { page, limit, search, gameId } = query;
    const conditions: SQL[] = [];

    if (search) {
      const searchCondition = or(
        ilike(tournamentSeries.name, `%${search}%`),
        ilike(tournamentSeries.slug, `%${search}%`),
      );

      if (searchCondition) {
        conditions.push(searchCondition);
      }
    }

    if (gameId) {
      conditions.push(eq(tournamentSeries.gameId, gameId));
    }

    const where = conditions.length ? and(...conditions) : undefined;
    const offset = (page - 1) * limit;
    const [data, totalResult] = await Promise.all([
      this.db
        .select()
        .from(tournamentSeries)
        .where(where)
        .orderBy(asc(tournamentSeries.name), asc(tournamentSeries.id))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: count(tournamentSeries.id) })
        .from(tournamentSeries)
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
    const [foundTournamentSeries] = await this.db
      .select()
      .from(tournamentSeries)
      .where(eq(tournamentSeries.id, id));

    if (!foundTournamentSeries) {
      throw new NotFoundException('Tournament series not found');
    }

    return foundTournamentSeries;
  }

  async update(
    id: string,
    updateTournamentSeriesDto: UpdateTournamentSeriesDto,
  ) {
    try {
      const [updatedTournamentSeries] = await this.db
        .update(tournamentSeries)
        .set(updateTournamentSeriesDto)
        .where(eq(tournamentSeries.id, id))
        .returning();

      if (!updatedTournamentSeries) {
        throw new NotFoundException('Tournament series not found');
      }

      return updatedTournamentSeries;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'A tournament series with this slug already exists',
        );
      }

      throw error;
    }
  }

  async remove(id: string) {
    const [deletedTournamentSeries] = await this.db
      .delete(tournamentSeries)
      .where(eq(tournamentSeries.id, id))
      .returning();

    if (!deletedTournamentSeries) {
      throw new NotFoundException('Tournament series not found');
    }

    return deletedTournamentSeries;
  }
}
