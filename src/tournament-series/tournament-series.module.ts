import { Module } from '@nestjs/common';
import { TournamentSeriesService } from './tournament-series.service';
import { TournamentSeriesController } from './tournament-series.controller';

@Module({
  controllers: [TournamentSeriesController],
  providers: [TournamentSeriesService],
})
export class TournamentSeriesModule {}
