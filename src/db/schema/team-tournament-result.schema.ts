import { integer, numeric, pgTable, unique, uuid } from 'drizzle-orm/pg-core';
import { teamDivision } from './team-division.schema';
import { tournament } from './tournament.schema';

export const teamTournamentResult = pgTable(
  'team_tournament_result',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    teamDivisionId: uuid('team_division_id')
      .notNull()
      .references(() => teamDivision.id),
    tournamentId: uuid('tournament_id')
      .notNull()
      .references(() => tournament.id),
    placement: integer('placement').notNull(),
    prizeWon: numeric('prize_won', { precision: 14, scale: 2 }),
  },
  (table) => ({
    teamTournamentResultUnique: unique(
      'team_tournament_result_team_division_tournament_unique',
    ).on(table.teamDivisionId, table.tournamentId),
    tournamentPlacementUnique: unique(
      'team_tournament_result_tournament_placement_unique',
    ).on(table.tournamentId, table.placement),
  }),
);
