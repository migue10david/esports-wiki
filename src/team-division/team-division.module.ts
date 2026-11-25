import { Module } from '@nestjs/common';
import { TeamDivisionController } from './team-division.controller';
import { TeamDivisionService } from './team-division.service';

@Module({
  controllers: [TeamDivisionController],
  providers: [TeamDivisionService],
})
export class TeamDivisionModule {}
