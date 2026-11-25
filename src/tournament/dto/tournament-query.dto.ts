import { IsOptional, IsString, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { tournament } from 'src/db/schema';
import { eq, ilike, or } from 'drizzle-orm';
import { FilterBuilder } from 'src/common/dto/filters-helper.dto';

export class TournamentQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsUUID()
  gameId?: string;

  @IsOptional()
  @IsUUID()
  seriesId?: string;

  @IsOptional()
  @IsString()
  tier?: string;

  @IsOptional()
  @IsString()
  status?: string;
}

export const tournamentFilterMap = {
  search: (value: unknown) => {
    const term = String(value).trim();

    if (!term) return undefined;

    const pattern = `%${term}%`;

    return or(ilike(tournament.name, pattern), ilike(tournament.slug, pattern));
  },
  gameId: (value: unknown) => eq(tournament.gameId, String(value)),
  seriesId: (value: unknown) => eq(tournament.seriesId, String(value)),
  tier: (value: unknown) => eq(tournament.tier, String(value)),
  status: (value: unknown) => eq(tournament.status, String(value)),
} satisfies Record<
  Exclude<keyof TournamentQueryDto, 'page' | 'limit'>,
  FilterBuilder
>;
