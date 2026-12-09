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
import { CreatePlayerDto } from './dto/create-player.dto';
import { PlayerQueryDto } from './dto/player-query.dto';
import { PlayerResponseDto } from './dto/player-response.dto';
import { UpdatePlayerDto } from './dto/update-player.dto';
import { PlayerService } from './player.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import type {
  ApiResponse,
  PaginatedResponse,
} from '../common/http/api-response';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  ApiStandardErrors,
} from '../common/http/api-response.swagger';

@ApiTags('player')
@Controller('player')
export class PlayerController {
  constructor(private readonly playerService: PlayerService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  @Post()
  @ApiDataResponse(PlayerResponseDto, 201)
  @ApiStandardErrors({
    400: 'Validation failed',
    401: 'Authentication is required',
    403: 'Administrator or editor role is required',
    409: 'A player with this slug already exists',
  })
  async create(
    @Body() createPlayerDto: CreatePlayerDto,
  ): Promise<ApiResponse<PlayerResponseDto>> {
    return { data: await this.playerService.create(createPlayerDto) };
  }

  @Get()
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'gameId', required: false, type: String, format: 'uuid' })
  @ApiQuery({ name: 'regionId', required: false, type: String, format: 'uuid' })
  @ApiQuery({ name: 'role', required: false, type: String })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiPaginatedResponse(PlayerResponseDto)
  @ApiStandardErrors({ 400: 'Validation failed' })
  findAll(
    @Query() query: PlayerQueryDto,
  ): Promise<PaginatedResponse<PlayerResponseDto>> {
    return this.playerService.findAll(query);
  }

  @Get(':id')
  @ApiDataResponse(PlayerResponseDto)
  @ApiStandardErrors({
    400: 'The player id must be a UUID',
    404: 'Player not found',
  })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiResponse<PlayerResponseDto>> {
    return { data: await this.playerService.findOne(id) };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  @Patch(':id')
  @ApiDataResponse(PlayerResponseDto)
  @ApiStandardErrors({
    400: 'Validation failed or no player fields were provided',
    401: 'Authentication is required',
    403: 'Administrator or editor role is required',
    404: 'Player not found',
    409: 'A player with this slug already exists',
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePlayerDto: UpdatePlayerDto,
  ): Promise<ApiResponse<PlayerResponseDto>> {
    return { data: await this.playerService.update(id, updatePlayerDto) };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Delete(':id')
  @ApiDataResponse(PlayerResponseDto)
  @ApiStandardErrors({
    400: 'The player id must be a UUID',
    401: 'Authentication is required',
    403: 'Administrator role is required',
    404: 'Player not found',
  })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiResponse<PlayerResponseDto>> {
    return { data: await this.playerService.remove(id) };
  }
}
