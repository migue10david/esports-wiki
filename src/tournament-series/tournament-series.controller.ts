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
import { CreateTournamentSeriesDto } from './dto/create-tournament-series.dto';
import { TournamentSeriesQueryDto } from './dto/tournament-series-query.dto';
import { UpdateTournamentSeriesDto } from './dto/update-tournament-series.dto';
import { TournamentSeriesService } from './tournament-series.service';

@ApiTags('tournament-series')
@Controller('tournament-series')
export class TournamentSeriesController {
  constructor(
    private readonly tournamentSeriesService: TournamentSeriesService,
  ) {}

  @Post()
  create(@Body() createTournamentSeriesDto: CreateTournamentSeriesDto) {
    return this.tournamentSeriesService.create(createTournamentSeriesDto);
  }

  @Get()
  findAll(@Query() query: TournamentSeriesQueryDto) {
    return this.tournamentSeriesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.tournamentSeriesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateTournamentSeriesDto: UpdateTournamentSeriesDto,
  ) {
    return this.tournamentSeriesService.update(id, updateTournamentSeriesDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.tournamentSeriesService.remove(id);
  }
}
