import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Min } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { FilterBuilder } from 'src/common/dto/filters-helper.dto';
import { teamTournamentResult } from 'src/db/schema';
import { eq } from 'drizzle-orm';

export class TeamTournamentResultQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID()
  teamDivisionId?: string;

  @IsOptional()
  @IsUUID()
  tournamentId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  placement?: number;
}

export const teamTournamentResultFilterMap = {
  teamDivisionId: (value: unknown) =>
    eq(teamTournamentResult.teamDivisionId, String(value)),
  tournamentId: (value: unknown) =>
    eq(teamTournamentResult.tournamentId, String(value)),
  placement: (value: unknown) =>
    eq(teamTournamentResult.placement, Number(value)),
} satisfies Record<
  Exclude<keyof TeamTournamentResultQueryDto, 'page' | 'limit'>,
  FilterBuilder
>;
