import { ConflictException } from '@nestjs/common';
import {
  getUniqueViolationConstraint,
  isUniqueViolation,
} from '../../db/errors/is-unique-violation';
import { TeamTournamentResultErrorCode } from '../errors/team-tournament-result-error-codes';

export function throwMappedError(
  error: unknown,
  context: { tournamentId?: string; placement?: number } = {},
): never {
  if (!isUniqueViolation(error)) {
    throw error;
  }

  const constraint = getUniqueViolationConstraint(error);

  if (constraint === 'team_tournament_result_tournament_placement_unique') {
    throw new ConflictException({
      statusCode: 409,
      code: TeamTournamentResultErrorCode.PlacementAlreadyTaken,
      field: 'placement',
      message: 'This placement is already assigned in the tournament',
      ...(context.tournamentId !== undefined &&
        context.placement !== undefined && {
          details: {
            tournamentId: context.tournamentId,
            placement: context.placement,
          },
        }),
    });
  }

  if (constraint === 'team_tournament_result_team_division_tournament_unique') {
    throw new ConflictException({
      statusCode: 409,
      code: TeamTournamentResultErrorCode.TeamResultAlreadyExists,
      field: 'teamDivisionId',
      message: 'This team already has a result in the tournament',
    });
  }

  throw new ConflictException(
    'A result for this team division and tournament or placement already exists',
  );
}
