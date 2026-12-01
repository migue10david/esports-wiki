import {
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
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { OrganizationQueryDto } from './dto/organization-query.dto';

@Injectable()
export class OrganizationService {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: PostgresJsDatabase,
  ) {}

  async create(createOrganizationDto: CreateOrganizationDto) {
    try {
      const [createdOrganization] = await this.db
        .insert(organization)
        .values(createOrganizationDto)
        .returning();

      return createdOrganization;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'An organization with this slug already exists',
        );
      }

      throw error;
    }
  }

  async findAll(query: OrganizationQueryDto) {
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
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const [foundOrganization] = await this.db
      .select()
      .from(organization)
      .where(eq(organization.id, id));

    if (!foundOrganization) {
      throw new NotFoundException('Organization not found');
    }

    return foundOrganization;
  }

  async update(id: string, updateOrganizationDto: UpdateOrganizationDto) {
    try {
      const [updatedOrganization] = await this.db
        .update(organization)
        .set(updateOrganizationDto)
        .where(eq(organization.id, id))
        .returning();

      if (!updatedOrganization) {
        throw new NotFoundException('Organization not found');
      }

      return updatedOrganization;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'An organization with this slug already exists',
        );
      }

      throw error;
    }
  }

  async remove(id: string) {
    const [deletedOrganization] = await this.db
      .delete(organization)
      .where(eq(organization.id, id))
      .returning();

    if (!deletedOrganization) {
      throw new NotFoundException('Organization not found');
    }

    return deletedOrganization;
  }
}
