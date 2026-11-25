import { PartialType } from '@nestjs/mapped-types';
import { CreateTeamTournamentResultDto } from './create-team-tournament-result.dto';

export class UpdateTeamTournamentResultDto extends PartialType(
  CreateTeamTournamentResultDto,
) {}
