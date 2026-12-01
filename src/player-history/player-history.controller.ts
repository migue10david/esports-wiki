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
import { CreatePlayerHistoryDto } from './dto/create-player-history.dto';
import { PlayerHistoryQueryDto } from './dto/player-history-query.dto';
import { UpdatePlayerHistoryDto } from './dto/update-player-history.dto';
import { PlayerHistoryService } from './player-history.service';

@ApiTags('player-history')
@Controller('player-history')
export class PlayerHistoryController {
  constructor(private readonly playerHistoryService: PlayerHistoryService) {}

  @Post()
  create(@Body() createPlayerHistoryDto: CreatePlayerHistoryDto) {
    return this.playerHistoryService.create(createPlayerHistoryDto);
  }

  @Get()
  findAll(@Query() query: PlayerHistoryQueryDto) {
    return this.playerHistoryService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.playerHistoryService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePlayerHistoryDto: UpdatePlayerHistoryDto,
  ) {
    return this.playerHistoryService.update(id, updatePlayerHistoryDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.playerHistoryService.remove(id);
  }
}
