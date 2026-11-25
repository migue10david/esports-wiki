import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, count, eq, sql, type SQL } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { DRIZZLE } from '../db/db.provider';
import { teamTournamentResult, tournament } from '../db/schema';
import { CreateTeamTournamentResultDto } from './dto/create-team-tournament-result.dto';
import { teamTournamentResultFilterMap, TeamTournamentResultQueryDto } from './dto/team-tournament-result-query.dto';
import { UpdateTeamTournamentResultDto } from './dto/update-team-tournament-result.dto';
import { TeamTournamentResultErrorCode } from './errors/team-tournament-result-error-codes';
import { validatePrizeAllocation } from './helpers/prize-allocation.helper';
import { formatCents, toCents } from './helpers/prize-money.helper';
import { throwMappedError } from './helpers/team-tournament-result-error.helper';
import { buildWhere } from 'src/common/dto/filters-helper.dto';

@Injectable()
export class TeamTournamentResultService {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: PostgresJsDatabase,
  ) { }

  async create(createDto: CreateTeamTournamentResultDto) {
    try {
      return await this.db.transaction(async (tx) => {
        const lockedTournament = await this.lockTournament(
          tx,
          createDto.tournamentId,
        );
        this.assertEditable(lockedTournament);

        const prizeWon = toCents(createDto.prizeWon);
        const currentTotal = await this.getPrizeTotal(
          tx,
          createDto.tournamentId,
        );

        validatePrizeAllocation(
          lockedTournament.prizePool,
          prizeWon,
          currentTotal + prizeWon,
        );

        const [createdResult] = await tx
          .insert(teamTournamentResult)
          .values(this.toDatabaseValues(createDto))
          .returning();

        return createdResult;
      });
    } catch (error) {
      throwMappedError(error, {
        tournamentId: createDto.tournamentId,
        placement: createDto.placement,
      });
    }
  }

  async findAll(query: TeamTournamentResultQueryDto) {
    const { page, limit, teamDivisionId, tournamentId, placement } = query;
    // const conditions: SQL[] = [];

    // if (teamDivisionId) {
    //   conditions.push(eq(teamTournamentResult.teamDivisionId, teamDivisionId));
    // }

    // if (tournamentId) {
    //   conditions.push(eq(teamTournamentResult.tournamentId, tournamentId));
    // }

    // if (placement !== undefined) {
    //   conditions.push(eq(teamTournamentResult.placement, placement));
    // }

    // const where = conditions.length ? and(...conditions) : undefined;

    const where = buildWhere(teamTournamentResultFilterMap, {
      teamDivisionId,
      tournamentId,
      placement,
    });

    const offset = (page - 1) * limit;
    const [data, totalResult] = await Promise.all([
      this.db
        .select()
        .from(teamTournamentResult)
        .where(where)
        .orderBy(
          asc(teamTournamentResult.placement),
          asc(teamTournamentResult.id),
        )
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: count(teamTournamentResult.id) })
        .from(teamTournamentResult)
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
    const [foundResult] = await this.db
      .select()
      .from(teamTournamentResult)
      .where(eq(teamTournamentResult.id, id));

    if (!foundResult) {
      throw new NotFoundException('Team tournament result not found');
    }

    return foundResult;
  }

  async update(id: string, updateDto: UpdateTeamTournamentResultDto) {
    try {
      return await this.db.transaction(async (tx) => {
        const [currentResult] = await tx
          .select()
          .from(teamTournamentResult)
          .where(eq(teamTournamentResult.id, id));

        if (!currentResult) {
          throw new NotFoundException('Team tournament result not found');
        }

        await tx.execute(
          sql`select id from team_tournament_result where id = ${id} for update`,
        );

        const targetTournamentId =
          updateDto.tournamentId ?? currentResult.tournamentId;
        const tournamentIds = [
          ...new Set([currentResult.tournamentId, targetTournamentId]),
        ].sort();
        const lockedTournaments = new Map<
          string,
          typeof tournament.$inferSelect
        >();

        for (const tournamentId of tournamentIds) {
          const lockedTournament = await this.lockTournament(tx, tournamentId);
          this.assertEditable(lockedTournament);
          lockedTournaments.set(tournamentId, lockedTournament);
        }

        const currentPrize = toCents(currentResult.prizeWon);
        const nextPrize =
          updateDto.prizeWon !== undefined
            ? toCents(updateDto.prizeWon)
            : currentPrize;
        const targetTournament = lockedTournaments.get(targetTournamentId)!;
        const targetCurrentTotal = await this.getPrizeTotal(
          tx,
          targetTournamentId,
        );
        const projectedTotal =
          targetTournamentId === currentResult.tournamentId
            ? targetCurrentTotal - currentPrize + nextPrize
            : targetCurrentTotal + nextPrize;

        validatePrizeAllocation(
          targetTournament.prizePool,
          nextPrize,
          projectedTotal,
        );

        const [updatedResult] = await tx
          .update(teamTournamentResult)
          .set(this.toDatabaseValues(updateDto))
          .where(eq(teamTournamentResult.id, id))
          .returning();

        if (!updatedResult) {
          throw new NotFoundException('Team tournament result not found');
        }

        return updatedResult;
      });
    } catch (error) {
      throwMappedError(error, {
        tournamentId: updateDto.tournamentId,
        placement: updateDto.placement,
      });
    }
  }

  async remove(id: string) {
    try {
      return await this.db.transaction(async (tx) => {
        const [currentResult] = await tx
          .select()
          .from(teamTournamentResult)
          .where(eq(teamTournamentResult.id, id));

        if (!currentResult) {
          throw new NotFoundException('Team tournament result not found');
        }

        await tx.execute(
          sql`select id from team_tournament_result where id = ${id} for update`,
        );
        const lockedTournament = await this.lockTournament(
          tx,
          currentResult.tournamentId,
        );
        this.assertEditable(lockedTournament);

        const [deletedResult] = await tx
          .delete(teamTournamentResult)
          .where(eq(teamTournamentResult.id, id))
          .returning();

        if (!deletedResult) {
          throw new NotFoundException('Team tournament result not found');
        }

        return deletedResult;
      });
    } catch (error) {
      throwMappedError(error);
    }
  }

  async finalize(tournamentId: string) {
    return this.db.transaction(async (tx) => {
      const lockedTournament = await this.lockTournament(tx, tournamentId);

      if (lockedTournament.resultsFinalizedAt) {
        throw new ConflictException({
          statusCode: 409,
          code: TeamTournamentResultErrorCode.TournamentResultsFinalized,
          field: 'tournamentId',
          message: 'Tournament results are finalized and cannot be modified',
        });
      }

      if (lockedTournament.prizePool === null) {
        throw new BadRequestException({
          statusCode: 400,
          code: TeamTournamentResultErrorCode.PrizePoolNotConfigured,
          field: 'prizePool',
          message:
            'The tournament prizePool must be configured before finalizing results',
        });
      }

      const totalPrizeWon = await this.getPrizeTotal(tx, tournamentId);
      const prizePool = toCents(lockedTournament.prizePool);

      if (totalPrizeWon !== prizePool) {
        throw new BadRequestException({
          statusCode: 400,
          code: TeamTournamentResultErrorCode.PrizePoolNotFullyAllocated,
          field: 'prizeWon',
          message:
            'The accumulated prizeWon must equal the tournament prizePool',
          details: {
            prizePool: formatCents(prizePool),
            totalPrizeWon: formatCents(totalPrizeWon),
            remaining: formatCents(prizePool - totalPrizeWon),
          },
        });
      }

      const [updatedTournament] = await tx
        .update(tournament)
        .set({ resultsFinalizedAt: new Date() })
        .where(eq(tournament.id, tournamentId))
        .returning();

      return updatedTournament;
    });
  }

  private async lockTournament(tx: any, tournamentId: string) {
    await tx.execute(
      sql`select id from tournament where id = ${tournamentId} for update`,
    );
    const [lockedTournament] = await tx
      .select()
      .from(tournament)
      .where(eq(tournament.id, tournamentId));

    if (!lockedTournament) {
      throw new NotFoundException('Tournament not found');
    }

    return lockedTournament;
  }

  private async getPrizeTotal(tx: any, tournamentId: string) {
    const [result] = await tx
      .select({
        total: sql<string>`coalesce(sum(${teamTournamentResult.prizeWon}), 0)`,
      })
      .from(teamTournamentResult)
      .where(eq(teamTournamentResult.tournamentId, tournamentId));

    return toCents(result?.total);
  }

  private assertEditable(tournamentRow: typeof tournament.$inferSelect) {
    if (tournamentRow.resultsFinalizedAt) {
      throw new ConflictException({
        statusCode: 409,
        code: TeamTournamentResultErrorCode.TournamentResultsFinalized,
        field: 'tournamentId',
        message: 'Tournament results are finalized and cannot be modified',
      });
    }
  }

  private toDatabaseValues(
    dto: CreateTeamTournamentResultDto,
  ): typeof teamTournamentResult.$inferInsert;
  private toDatabaseValues(
    dto: UpdateTeamTournamentResultDto,
  ): Partial<typeof teamTournamentResult.$inferInsert>;
  private toDatabaseValues(
    dto: CreateTeamTournamentResultDto | UpdateTeamTournamentResultDto,
  ): Partial<typeof teamTournamentResult.$inferInsert> {
    const { prizeWon, ...values } = dto;

    return {
      ...values,
      ...(prizeWon !== undefined && {
        prizeWon: prizeWon === null ? null : prizeWon.toFixed(2),
      }),
    };
  }
}
