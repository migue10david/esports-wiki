import { Module } from '@nestjs/common';
import { PlayerHistoryController } from './player-history.controller';
import { PlayerHistoryService } from './player-history.service';

@Module({
  controllers: [PlayerHistoryController],
  providers: [PlayerHistoryService],
})
export class PlayerHistoryModule {}
