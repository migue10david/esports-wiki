import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateGameDto } from './dto/create-game.dto';
import { UpdateGameDto } from './dto/update-game.dto';
import { DRIZZLE } from '../db/db.provider';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { game } from '../db/schema';
import { eq } from 'drizzle-orm';
import { isUniqueViolation } from '../db/errors/is-unique-violation';

@Injectable()
export class GameService {
  constructor(@Inject(DRIZZLE) private readonly db: PostgresJsDatabase) {}

  async create(createGameDto: CreateGameDto) {
    try {
      const [createdGame] = await this.db
        .insert(game)
        .values(createGameDto)
        .returning();
      return createdGame;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('A game with this slug already exists');
      }

      throw error;
    }
  }

  async findAll() {
    return await this.db.select().from(game);
  }

  async findOne(id: string) {
    const [foundGame] = await this.db
      .select()
      .from(game)
      .where(eq(game.id, id));

    if (!foundGame) {
      throw new NotFoundException('Game not found');
    }

    return foundGame;
  }

  async update(id: string, updateGameDto: UpdateGameDto) {
    try {
      const [updatedGame] = await this.db
        .update(game)
        .set(updateGameDto)
        .where(eq(game.id, id))
        .returning();

      if (!updatedGame) {
        throw new NotFoundException('Game not found');
      }

      return updatedGame;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('A game with this slug already exists');
      }

      throw error;
    }
  }

  async remove(id: string) {
    const [deletedGame] = await this.db
      .delete(game)
      .where(eq(game.id, id))
      .returning();

    if (!deletedGame) {
      throw new NotFoundException('Game not found');
    }

    return deletedGame;
  }
}
