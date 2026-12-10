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
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { CreatePlayerHistoryDto } from './dto/create-player-history.dto';
import { PlayerHistoryQueryDto } from './dto/player-history-query.dto';
import { UpdatePlayerHistoryDto } from './dto/update-player-history.dto';
import { PlayerHistoryResponseDto } from './dto/player-history-response.dto';
import { PlayerHistoryService } from './player-history.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import type { ApiResponse, PaginatedResponse } from '../common/http/api-response';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  ApiStandardErrors,
} from '../common/http/api-response.swagger';

@ApiTags('player-history')
@Controller('player-history')
export class PlayerHistoryController {
  constructor(private readonly playerHistoryService: PlayerHistoryService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  @ApiDataResponse(PlayerHistoryResponseDto, 201)
  @ApiStandardErrors({
    400: 'Validation failed',
    401: 'Authentication is required',
    403: 'Administrator or editor role is required',
    409: 'The player already has a current history with this status',
  })
  async create(
    @Body() createPlayerHistoryDto: CreatePlayerHistoryDto,
  ): Promise<ApiResponse<PlayerHistoryResponseDto>> {
    return { data: await this.playerHistoryService.create(createPlayerHistoryDto) };
  }

  @Get()
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'teamDivisionId', required: false, type: String, format: 'uuid' })
  @ApiQuery({ name: 'playerId', required: false, type: String, format: 'uuid' })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiPaginatedResponse(PlayerHistoryResponseDto)
  @ApiStandardErrors({ 400: 'Validation failed' })
  findAll(
    @Query() query: PlayerHistoryQueryDto,
  ): Promise<PaginatedResponse<PlayerHistoryResponseDto>> {
    return this.playerHistoryService.findAll(query);
  }

  @Get(':id')
  @ApiDataResponse(PlayerHistoryResponseDto)
  @ApiStandardErrors({
    400: 'The player history id must be a UUID',
    404: 'Player history not found',
    409: 'The player already has a current history with this status',
  })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiResponse<PlayerHistoryResponseDto>> {
    return { data: await this.playerHistoryService.findOne(id) };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  @Patch(':id')
  @ApiDataResponse(PlayerHistoryResponseDto)
  @ApiStandardErrors({
    400: 'Validation failed or no player history fields were provided',
    401: 'Authentication is required',
    403: 'Administrator or editor role is required',
    404: 'Player history not found',
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePlayerHistoryDto: UpdatePlayerHistoryDto,
  ): Promise<ApiResponse<PlayerHistoryResponseDto>> {
    return { data: await this.playerHistoryService.update(id, updatePlayerHistoryDto) };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Delete(':id')
  @ApiDataResponse(PlayerHistoryResponseDto)
  @ApiStandardErrors({
    400: 'The player history id must be a UUID',
    401: 'Authentication is required',
    403: 'Administrator role is required',
    404: 'Player history not found',
  })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiResponse<PlayerHistoryResponseDto>> {
    return { data: await this.playerHistoryService.remove(id) };
  }
}
