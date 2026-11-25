import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsOptional, IsUUID, Min } from 'class-validator';

export class CreateTeamTournamentResultDto {
  @IsUUID()
  teamDivisionId!: string;

  @IsUUID()
  tournamentId!: string;

  @Type(() => Number)
  @IsInt({ message: 'placement must be an integer number' })
  @Min(1, { message: 'placement must not be less than 1' })
  placement!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'prizeWon must be a number with at most 2 decimal places' },
  )
  @Min(0, { message: 'prizeWon must not be less than 0' })
  prizeWon?: number | null;
}
