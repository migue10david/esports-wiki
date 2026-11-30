import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DbModule } from './db/db.module';
import { GameModule } from './game/game.module';
import { RegionModule } from './region/region.module';
import { OrganizationModule } from './organization/organization.module';
import { PlayerModule } from './player/player.module';
import { PlayerHistoryModule } from './player-history/player-history.module';
import { TeamDivisionModule } from './team-division/team-division.module';
import { TournamentSeriesModule } from './tournament-series/tournament-series.module';
import { TournamentModule } from './tournament/tournament.module';
import { TeamTournamentResultModule } from './team-tournament-result/team-tournament-result.module';
import { AllExceptionsFilter } from './common/filters/all-exception.filter';
import { APP_FILTER } from '@nestjs/core';

@Module({
  imports: [
    DbModule,
    GameModule,
    RegionModule,
    OrganizationModule,
    PlayerModule,
    PlayerHistoryModule,
    TeamDivisionModule,
    TournamentSeriesModule,
    TournamentModule,
    TeamTournamentResultModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
