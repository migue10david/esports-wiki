import {
  boolean,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { game } from './game.schema';
import { organization } from './organization.schema';

export const teamDivision = pgTable('team_division', {
  id: uuid('id').defaultRandom().primaryKey(),
  organizationId: uuid('organization_id')
    .notNull()
    .references(() => organization.id),
  gameId: uuid('game_id')
    .notNull()
    .references(() => game.id),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  logoUrl: text('logo_url'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  disbandedAt: timestamp('disbanded_at', { withTimezone: true }),
  manager: text('manager'),
  extraData: jsonb('extra_data').$type<Record<string, unknown>>().default({}),
});
