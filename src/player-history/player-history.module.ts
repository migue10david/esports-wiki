import { Module } from '@nestjs/common';
import { AuthModule } from 'src/auth/auth.module';
import { PlayerHistoryController } from './player-history.controller';
import { PlayerHistoryService } from './player-history.service';

@Module({
  imports: [AuthModule],
  controllers: [PlayerHistoryController],
  providers: [PlayerHistoryService],
})
export class PlayerHistoryModule {}
