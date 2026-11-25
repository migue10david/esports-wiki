import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateTournamentSeriesDto {
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsUUID()
  gameId!: string;
}
