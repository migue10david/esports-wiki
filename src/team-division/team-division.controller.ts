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
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateTeamDivisionDto } from './dto/create-team-division.dto';
import { TeamDivisionQueryDto } from './dto/team-division-query.dto';
import { UpdateTeamDivisionDto } from './dto/update-team-division.dto';
import { TeamDivisionService } from './team-division.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('team-division')
@Controller('team-division')
export class TeamDivisionController {
  constructor(private readonly teamDivisionService: TeamDivisionService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  create(@Body() createTeamDivisionDto: CreateTeamDivisionDto) {
    return this.teamDivisionService.create(createTeamDivisionDto);
  }

  @Get()
  findAll(@Query() query: TeamDivisionQueryDto) {
    return this.teamDivisionService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.teamDivisionService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateTeamDivisionDto: UpdateTeamDivisionDto,
  ) {
    return this.teamDivisionService.update(id, updateTeamDivisionDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.teamDivisionService.remove(id);
  }
}
