import { sql } from 'drizzle-orm';
import {
  boolean,
  date,
  pgEnum,
  pgTable,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { player } from './player.schema';
import { teamDivision } from './team-division.schema';
import { PLAYER_HISTORY_STATUSES } from '../../player-history/player-history-status';

export const playerHistoryStatus = pgEnum(
  'player_history_status',
  PLAYER_HISTORY_STATUSES,
);

export const playerHistory = pgTable(
  'player_history',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    teamDivisionId: uuid('team_division_id')
      .notNull()
      .references(() => teamDivision.id),
    playerId: uuid('player_id')
      .notNull()
      .references(() => player.id),
    joinDate: date('join_date').notNull(),
    leaveDate: date('leave_date'),
    status: playerHistoryStatus('status').notNull().default('ACTIVE'),
    isActive: boolean('is_active').notNull().default(true),
  },
  (table) => [
    uniqueIndex('player_history_current_player_status_unique')
      .on(table.playerId, table.status)
      .where(sql`${table.isActive} = true`),
  ],
);
