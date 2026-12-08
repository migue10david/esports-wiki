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
import { ApiQuery } from '@nestjs/swagger';
import { RegionService } from './region.service';
import { CreateRegionDto } from './dto/create-region.dto';
import { UpdateRegionDto } from './dto/update-region.dto';
import { RegionQueryDto } from './dto/region-query.dto';
import { RegionResponseDto } from './dto/region-response.dto';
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

@ApiTags('region')
@Controller('region')
export class RegionController {
  constructor(private readonly regionService: RegionService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  @Post()
  @ApiDataResponse(RegionResponseDto, 201)
  @ApiStandardErrors({
    400: 'Validation failed',
    401: 'Authentication is required',
    403: 'Administrator role is required',
    409: 'A region with this name or code already exists',
  })
  async create(
    @Body() createRegionDto: CreateRegionDto,
  ): Promise<ApiResponse<RegionResponseDto>> {
    return { data: await this.regionService.create(createRegionDto) };
  }

  @Get()
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiPaginatedResponse(RegionResponseDto)
  @ApiStandardErrors({ 400: 'Validation failed' })
  findAll(
    @Query() query: RegionQueryDto,
  ): Promise<PaginatedResponse<RegionResponseDto>> {
    return this.regionService.findAll(query);
  }

  @Get(':id')
  @ApiDataResponse(RegionResponseDto)
  @ApiStandardErrors({
    400: 'The region id must be a UUID',
    404: 'Region not found',
  })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiResponse<RegionResponseDto>> {
    return { data: await this.regionService.findOne(id) };
  }

  @Get('code/:code')
  @ApiDataResponse(RegionResponseDto)
  @ApiStandardErrors({ 404: 'Region not found' })
  async findByCode(
    @Param('code') code: string,
  ): Promise<ApiResponse<RegionResponseDto>> {
    return { data: await this.regionService.findByCode(code) };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  @Patch(':id')
  @ApiDataResponse(RegionResponseDto)
  @ApiStandardErrors({
    400: 'Validation failed',
    401: 'Authentication is required',
    403: 'Administrator role is required',
    404: 'Region not found',
    409: 'A region with this name or code already exists',
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateRegionDto: UpdateRegionDto,
  ): Promise<ApiResponse<RegionResponseDto>> {
    return { data: await this.regionService.update(id, updateRegionDto) };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Delete(':id')
  @ApiDataResponse(RegionResponseDto)
  @ApiStandardErrors({
    400: 'The region id must be a UUID',
    401: 'Authentication is required',
    403: 'Administrator role is required',
    404: 'Region not found',
  })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiResponse<RegionResponseDto>> {
    return { data: await this.regionService.remove(id) };
  }
}
