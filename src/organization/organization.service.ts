import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, count, eq, ilike, or, type SQL } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { DRIZZLE } from '../db/db.provider';
import { isUniqueViolation } from '../db/errors/is-unique-violation';
import { organization, region } from '../db/schema';
import type { PaginatedResponse } from '../common/http/api-response';
import type { OrganizationResponseDto } from './dto/organization-response.dto';
import { ORGANIZATION_ERROR_CODES } from './organization-error-codes';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { OrganizationQueryDto } from './dto/organization-query.dto';

@Injectable()
export class OrganizationService {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: PostgresJsDatabase,
  ) {}

  async create(
    createOrganizationDto: CreateOrganizationDto,
  ): Promise<OrganizationResponseDto> {
    try {
      const [createdOrganization] = await this.db
        .insert(organization)
        .values(createOrganizationDto)
        .returning();

      return this.toResponse(createdOrganization, null);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException({
          code: ORGANIZATION_ERROR_CODES.ALREADY_EXISTS,
          message: 'An organization with this slug already exists',
        });
      }

      throw error;
    }
  }

  async findAll(
    query: OrganizationQueryDto,
  ): Promise<PaginatedResponse<OrganizationResponseDto>> {
    const { page, limit, search, regionId, isActive } = query;
    const conditions: SQL[] = [];

    if (search) {
      const searchCondition = or(
        ilike(organization.name, `%${search}%`),
        ilike(organization.slug, `%${search}%`),
      );

      if (searchCondition) {
        conditions.push(searchCondition);
      }
    }

    if (regionId) {
      conditions.push(eq(organization.regionId, regionId));
    }

    if (isActive !== undefined) {
      conditions.push(eq(organization.isActive, isActive));
    }

    const where = conditions.length ? and(...conditions) : undefined;
    const offset = (page - 1) * limit;
    const [data, totalResult] = await Promise.all([
      this.db
        .select({
          organization,
          regionName: region.name,
        })
        .from(organization)
        .leftJoin(region, eq(organization.regionId, region.id))
        .where(where)
        .orderBy(asc(organization.name), asc(organization.id))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: count(organization.id) })
        .from(organization)
        .where(where),
    ]);

    const total = Number(totalResult[0]?.count ?? 0);

    return {
      data: data.map(({ organization: item, regionName }) =>
        this.toResponse(item, regionName),
      ),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string): Promise<OrganizationResponseDto> {
    const [foundOrganization] = await this.db
      .select()
      .from(organization)
      .leftJoin(region, eq(organization.regionId, region.id))
      .where(eq(organization.id, id));

    if (!foundOrganization) {
      throw new NotFoundException({
        code: ORGANIZATION_ERROR_CODES.NOT_FOUND,
        message: 'Organization not found',
      });
    }

    return this.toResponse(
      foundOrganization.organization,
      foundOrganization.region?.name ?? null,
    );
  }

  async update(
    id: string,
    updateOrganizationDto: UpdateOrganizationDto,
  ): Promise<OrganizationResponseDto> {
    if (Object.keys(updateOrganizationDto).length === 0) {
      throw new BadRequestException({
        code: ORGANIZATION_ERROR_CODES.EMPTY_UPDATE,
        message: 'At least one organization field must be provided',
      });
    }

    try {
      const [updatedOrganization] = await this.db
        .update(organization)
        .set(updateOrganizationDto)
        .where(eq(organization.id, id))
        .returning();

      if (!updatedOrganization) {
        throw new NotFoundException({
          code: ORGANIZATION_ERROR_CODES.NOT_FOUND,
          message: 'Organization not found',
        });
      }

      return this.toResponse(updatedOrganization, null);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException({
          code: ORGANIZATION_ERROR_CODES.ALREADY_EXISTS,
          message: 'An organization with this slug already exists',
        });
      }

      throw error;
    }
  }

  async remove(id: string): Promise<OrganizationResponseDto> {
    const [deactivatedOrganization] = await this.db
      .update(organization)
      .set({ isActive: false })
      .where(eq(organization.id, id))
      .returning();

    if (!deactivatedOrganization) {
      throw new NotFoundException({
        code: ORGANIZATION_ERROR_CODES.NOT_FOUND,
        message: 'Organization not found',
      });
    }

    return this.toResponse(deactivatedOrganization, null);
  }

  private toResponse(
    row: typeof organization.$inferSelect,
    regionName: string | null,
  ): OrganizationResponseDto {
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      logoUrl: row.logoUrl,
      regionId: row.regionId,
      regionName,
      foundedDate: row.foundedDate,
      website: row.website,
      twitter: row.twitter,
      isActive: row.isActive,
      extraData: row.extraData,
    };
  }
}
