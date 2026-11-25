import { boolean, date, pgTable, uuid } from 'drizzle-orm/pg-core';
import { player } from './player.schema';
import { teamDivision } from './team-division.schema';

export const playerHistory = pgTable('player_history', {
  id: uuid('id').defaultRandom().primaryKey(),
  teamDivisionId: uuid('team_division_id')
    .notNull()
    .references(() => teamDivision.id),
  playerId: uuid('player_id')
    .notNull()
    .references(() => player.id),
  joinDate: date('join_date').notNull(),
  leaveDate: date('leave_date'),
  isActive: boolean('is_active').notNull().default(true),
});
