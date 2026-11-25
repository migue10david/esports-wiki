import {
  date,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { game } from './game.schema';
import { tournamentSeries } from './tournament-series.schema';

export const tournament = pgTable('tournament', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  gameId: uuid('game_id')
    .notNull()
    .references(() => game.id),
  seriesId: uuid('series_id').references(() => tournamentSeries.id),
  tier: text('tier'),
  startDate: date('start_date'),
  endDate: date('end_date'),
  prizePool: numeric('prize_pool', { precision: 14, scale: 2 }),
  currency: text('currency'),
  location: text('location'),
  format: text('format'),
  status: text('status'),
  extraData: jsonb('extra_data').$type<Record<string, unknown>>().default({}),
  resultsFinalizedAt: timestamp('results_finalized_at', {
    withTimezone: true,
  }),
});
