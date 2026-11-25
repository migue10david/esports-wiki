import { pgTable, uuid, text } from 'drizzle-orm/pg-core';
import { game } from './game.schema';

export const tournamentSeries = pgTable('tournament_series', {
  id: uuid('id').defaultRandom().primaryKey(),
  gameId: uuid('game_id')
    .notNull()
    .references(() => game.id),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
});
