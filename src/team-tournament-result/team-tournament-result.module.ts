import { Module } from '@nestjs/common';
import { TeamTournamentResultController } from './team-tournament-result.controller';
import { TeamTournamentResultService } from './team-tournament-result.service';

@Module({
  controllers: [TeamTournamentResultController],
  providers: [TeamTournamentResultService],
})
export class TeamTournamentResultModule {}
