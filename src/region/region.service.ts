import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { asc, count, eq, ilike, or } from 'drizzle-orm';
import { CreateRegionDto } from './dto/create-region.dto';
import { UpdateRegionDto } from './dto/update-region.dto';
import { RegionQueryDto } from './dto/region-query.dto';
import { DRIZZLE } from '../db/db.provider';
import { isUniqueViolation } from '../db/errors/is-unique-violation';
import { region } from '../db/schema';
import type { PaginatedResponse } from '../common/http/api-response';
import type { RegionResponseDto } from './dto/region-response.dto';
import { REGION_ERROR_CODES } from './region-error-codes';

@Injectable()
export class RegionService {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: PostgresJsDatabase,
  ) {}

  async create(createRegionDto: CreateRegionDto): Promise<RegionResponseDto> {
    try {
      const [createdRegion] = await this.db
        .insert(region)
        .values(createRegionDto)
        .returning();

      return this.toResponse(createdRegion);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException({
          code: REGION_ERROR_CODES.ALREADY_EXISTS,
          message: 'A region with this name or code already exists',
        });
      }

      throw error;
    }
  }

  async findAll(
    query: RegionQueryDto,
  ): Promise<PaginatedResponse<RegionResponseDto>> {
    const { page, limit, search } = query;
    const offset = (page - 1) * limit;
    const term = search?.trim();
    const where = term
      ? or(ilike(region.name, `%${term}%`), ilike(region.code, `%${term}%`))
      : undefined;

    const [data, totalResult] = await Promise.all([
      this.db
        .select()
        .from(region)
        .where(where)
        .orderBy(asc(region.name), asc(region.id))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: count(region.id) })
        .from(region)
        .where(where),
    ]);

    const total = Number(totalResult[0]?.count ?? 0);

    return {
      data: data.map((item) => this.toResponse(item)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string): Promise<RegionResponseDto> {
    const [foundRegion] = await this.db
      .select()
      .from(region)
      .where(eq(region.id, id));

    if (!foundRegion) {
      throw new NotFoundException({
        code: REGION_ERROR_CODES.NOT_FOUND,
        message: 'Region not found',
      });
    }

    return this.toResponse(foundRegion);
  }

  async findByCode(code: string): Promise<RegionResponseDto> {
    const normalizedCode = code.trim().toUpperCase();
    const [foundRegion] = await this.db
      .select()
      .from(region)
      .where(eq(region.code, normalizedCode));

    if (!foundRegion) {
      throw new NotFoundException({
        code: REGION_ERROR_CODES.NOT_FOUND,
        message: 'Region not found',
      });
    }

    return this.toResponse(foundRegion);
  }

  async update(
    id: string,
    updateRegionDto: UpdateRegionDto,
  ): Promise<RegionResponseDto> {
    if (Object.keys(updateRegionDto).length === 0) {
      throw new BadRequestException({
        code: REGION_ERROR_CODES.EMPTY_UPDATE,
        message: 'At least one region field must be provided',
      });
    }

    try {
      const [updatedRegion] = await this.db
        .update(region)
        .set(updateRegionDto)
        .where(eq(region.id, id))
        .returning();

      if (!updatedRegion) {
        throw new NotFoundException({
          code: REGION_ERROR_CODES.NOT_FOUND,
          message: 'Region not found',
        });
      }

      return this.toResponse(updatedRegion);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException({
          code: REGION_ERROR_CODES.ALREADY_EXISTS,
          message: 'A region with this name or code already exists',
        });
      }

      throw error;
    }
  }

  async remove(id: string): Promise<RegionResponseDto> {
    const [deletedRegion] = await this.db
      .delete(region)
      .where(eq(region.id, id))
      .returning();

    if (!deletedRegion) {
      throw new NotFoundException({
        code: REGION_ERROR_CODES.NOT_FOUND,
        message: 'Region not found',
      });
    }

    return this.toResponse(deletedRegion);
  }

  private toResponse(item: typeof region.$inferSelect): RegionResponseDto {
    return {
      id: item.id,
      name: item.name,
      code: item.code,
    };
  }
}
