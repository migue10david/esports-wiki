import { Module } from '@nestjs/common';
import { AuthModule } from 'src/auth/auth.module';
import { TeamDivisionController } from './team-division.controller';
import { TeamDivisionService } from './team-division.service';

@Module({
  imports: [AuthModule],
  controllers: [TeamDivisionController],
  providers: [TeamDivisionService],
})
export class TeamDivisionModule {}
