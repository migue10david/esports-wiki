import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { eq } from 'drizzle-orm';
import { CreateRegionDto } from './dto/create-region.dto';
import { UpdateRegionDto } from './dto/update-region.dto';
import { DRIZZLE } from '../db/db.provider';
import { isUniqueViolation } from '../db/errors/is-unique-violation';
import { region } from '../db/schema';

@Injectable()
export class RegionService {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: PostgresJsDatabase,
  ) {}

  async create(createRegionDto: CreateRegionDto) {
    try {
      const [createdRegion] = await this.db
        .insert(region)
        .values(createRegionDto)
        .returning();

      return createdRegion;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'A region with this name or code already exists',
        );
      }

      throw error;
    }
  }

  async findAll() {
    return this.db.select().from(region);
  }

  async findOne(id: string) {
    const [foundRegion] = await this.db
      .select()
      .from(region)
      .where(eq(region.id, id));

    if (!foundRegion) {
      throw new NotFoundException('Region not found');
    }

    return foundRegion;
  }

  async findByCode(code: string) {
    const [foundRegion] = await this.db
      .select()
      .from(region)
      .where(eq(region.code, code));

    if (!foundRegion) {
      throw new NotFoundException('Region not found');
    }

    return foundRegion;
  }

  async update(id: string, updateRegionDto: UpdateRegionDto) {
    try {
      const [updatedRegion] = await this.db
        .update(region)
        .set(updateRegionDto)
        .where(eq(region.id, id))
        .returning();

      if (!updatedRegion) {
        throw new NotFoundException('Region not found');
      }

      return updatedRegion;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'A region with this name or code already exists',
        );
      }

      throw error;
    }
  }

  async remove(id: string) {
    const [deletedRegion] = await this.db
      .delete(region)
      .where(eq(region.id, id))
      .returning();

    if (!deletedRegion) {
      throw new NotFoundException('Region not found');
    }

    return deletedRegion;
  }
}
