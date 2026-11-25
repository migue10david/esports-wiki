import { PartialType } from '@nestjs/mapped-types';
import { CreateTournamentSeriesDto } from './create-tournament-series.dto';

export class UpdateTournamentSeriesDto extends PartialType(
  CreateTournamentSeriesDto,
) {}
