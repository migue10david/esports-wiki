import { date, pgTable, text, uuid } from 'drizzle-orm/pg-core';

export const game = pgTable('game', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  logoUrl: text('logo_url'),
  releaseDate: date('release_date'),
});
