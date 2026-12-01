import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateTeamTournamentResultDto } from './dto/create-team-tournament-result.dto';
import { TeamTournamentResultQueryDto } from './dto/team-tournament-result-query.dto';
import { UpdateTeamTournamentResultDto } from './dto/update-team-tournament-result.dto';
import { TeamTournamentResultService } from './team-tournament-result.service';

@ApiTags('team-tournament-result')
@Controller('team-tournament-result')
export class TeamTournamentResultController {
  constructor(
    private readonly teamTournamentResultService: TeamTournamentResultService,
  ) {}

  @Post('tournament/:tournamentId/finalize')
  finalize(@Param('tournamentId', ParseUUIDPipe) tournamentId: string) {
    return this.teamTournamentResultService.finalize(tournamentId);
  }

  @Post()
  create(@Body() createDto: CreateTeamTournamentResultDto) {
    return this.teamTournamentResultService.create(createDto);
  }

  @Get()
  findAll(@Query() query: TeamTournamentResultQueryDto) {
    return this.teamTournamentResultService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.teamTournamentResultService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDto: UpdateTeamTournamentResultDto,
  ) {
    return this.teamTournamentResultService.update(id, updateDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.teamTournamentResultService.remove(id);
  }
}
