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
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { OrganizationQueryDto } from './dto/organization-query.dto';
import { OrganizationResponseDto } from './dto/organization-response.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { OrganizationService } from './organization.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import type {
  ApiResponse,
  PaginatedResponse,
} from '../common/http/api-response';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  ApiStandardErrors,
} from '../common/http/api-response.swagger';

@ApiTags('organization')
@Controller('organization')
export class OrganizationController {
  constructor(private readonly organizationService: OrganizationService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  @Post()
  @ApiDataResponse(OrganizationResponseDto, 201)
  @ApiStandardErrors({
    400: 'Validation failed',
    401: 'Authentication is required',
    403: 'Administrator or editor role is required',
    409: 'An organization with this slug already exists',
  })
  async create(
    @Body() createOrganizationDto: CreateOrganizationDto,
  ): Promise<ApiResponse<OrganizationResponseDto>> {
    return {
      data: await this.organizationService.create(createOrganizationDto),
    };
  }

  @Get()
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'regionId', required: false, type: String, format: 'uuid' })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiPaginatedResponse(OrganizationResponseDto)
  @ApiStandardErrors({ 400: 'Validation failed' })
  findAll(
    @Query() query: OrganizationQueryDto,
  ): Promise<PaginatedResponse<OrganizationResponseDto>> {
    return this.organizationService.findAll(query);
  }

  @Get(':id')
  @ApiDataResponse(OrganizationResponseDto)
  @ApiStandardErrors({
    400: 'The organization id must be a UUID',
    404: 'Organization not found',
  })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiResponse<OrganizationResponseDto>> {
    return { data: await this.organizationService.findOne(id) };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  @Patch(':id')
  @ApiDataResponse(OrganizationResponseDto)
  @ApiStandardErrors({
    400: 'Validation failed or no organization fields were provided',
    401: 'Authentication is required',
    403: 'Administrator or editor role is required',
    404: 'Organization not found',
    409: 'An organization with this slug already exists',
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateOrganizationDto: UpdateOrganizationDto,
  ): Promise<ApiResponse<OrganizationResponseDto>> {
    return {
      data: await this.organizationService.update(id, updateOrganizationDto),
    };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Delete(':id')
  @ApiDataResponse(OrganizationResponseDto)
  @ApiStandardErrors({
    400: 'The organization id must be a UUID',
    401: 'Authentication is required',
    403: 'Administrator role is required',
    404: 'Organization not found',
  })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiResponse<OrganizationResponseDto>> {
    return { data: await this.organizationService.remove(id) };
  }
}
