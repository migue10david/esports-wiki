import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { DRIZZLE } from '../db/db.provider';
import { users } from '../db/schema';

export type UserRow = typeof users.$inferSelect;

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
}

@Injectable()
export class UsersService {
  constructor(@Inject(DRIZZLE) private readonly db: PostgresJsDatabase) {}

  /**
   * Internal lookup. Returns the full row (including `passwordHash`) because
   * the auth service needs it to verify credentials. Never expose its result
   * directly from a controller.
   */
  async findById(id: string): Promise<UserRow | null> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return user ?? null;
  }

  async findByEmail(email: string): Promise<UserRow | null> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, normalizeEmail(email)))
      .limit(1);

    return user ?? null;
  }

  async create(input: CreateUserInput): Promise<UserRow> {
    const [user] = await this.db
      .insert(users)
      .values({
        name: input.name,
        email: normalizeEmail(input.email),
        passwordHash: input.passwordHash,
      })
      .returning();

    return user;
  }
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
