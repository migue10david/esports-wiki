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
import { teamDivision } from '../db/schema';
import { CreateTeamDivisionDto } from './dto/create-team-division.dto';
import { UpdateTeamDivisionDto } from './dto/update-team-division.dto';
import { TeamDivisionQueryDto } from './dto/team-division-query.dto';

@Injectable()
export class TeamDivisionService {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: PostgresJsDatabase,
  ) {}

  async create(createTeamDivisionDto: CreateTeamDivisionDto) {
    try {
      const { disbandedAt, ...teamDivisionData } = createTeamDivisionDto;
      const [createdTeamDivision] = await this.db
        .insert(teamDivision)
        .values({
          ...teamDivisionData,
          ...(disbandedAt !== undefined && {
            disbandedAt: new Date(disbandedAt),
          }),
        })
        .returning();

      return createdTeamDivision;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'A team division with this slug already exists',
        );
      }

      throw error;
    }
  }

  async findAll(query: TeamDivisionQueryDto) {
    const { page, limit, search, organizationId, gameId, isActive } = query;
    const conditions: SQL[] = [];

    if (search) {
      const searchCondition = or(
        ilike(teamDivision.name, `%${search}%`),
        ilike(teamDivision.slug, `%${search}%`),
      );

      if (searchCondition) {
        conditions.push(searchCondition);
      }
    }

    if (organizationId) {
      conditions.push(eq(teamDivision.organizationId, organizationId));
    }

    if (gameId) {
      conditions.push(eq(teamDivision.gameId, gameId));
    }

    if (isActive !== undefined) {
      conditions.push(eq(teamDivision.isActive, isActive));
    }

    const where = conditions.length ? and(...conditions) : undefined;
    const offset = (page - 1) * limit;
    const [data, totalResult] = await Promise.all([
      this.db
        .select()
        .from(teamDivision)
        .where(where)
        .orderBy(asc(teamDivision.name), asc(teamDivision.id))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: count(teamDivision.id) })
        .from(teamDivision)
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
    const [foundTeamDivision] = await this.db
      .select()
      .from(teamDivision)
      .where(eq(teamDivision.id, id));

    if (!foundTeamDivision) {
      throw new NotFoundException('Team division not found');
    }

    return foundTeamDivision;
  }

  async update(id: string, updateTeamDivisionDto: UpdateTeamDivisionDto) {
    try {
      const { disbandedAt, ...teamDivisionData } = updateTeamDivisionDto;
      const [updatedTeamDivision] = await this.db
        .update(teamDivision)
        .set({
          ...teamDivisionData,
          ...(disbandedAt !== undefined && {
            disbandedAt: new Date(disbandedAt),
          }),
        })
        .where(eq(teamDivision.id, id))
        .returning();

      if (!updatedTeamDivision) {
        throw new NotFoundException('Team division not found');
      }

      return updatedTeamDivision;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'A team division with this slug already exists',
        );
      }

      throw error;
    }
  }

  async remove(id: string) {
    const [deactivatedTeamDivision] = await this.db
      .update(teamDivision)
      .set({ isActive: false })
      .where(eq(teamDivision.id, id))
      .returning();

    if (!deactivatedTeamDivision) {
      throw new NotFoundException('Team division not found');
    }

    return deactivatedTeamDivision;
  }
}
