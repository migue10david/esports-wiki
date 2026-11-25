import { BadRequestException } from '@nestjs/common';
import { TeamTournamentResultErrorCode } from '../errors/team-tournament-result-error-codes';
import { formatCents, toCents } from './prize-money.helper';

export function validatePrizeAllocation(
  prizePoolValue: string | null,
  prizeWon: number,
  projectedTotal: number,
) {
  const prizePool = prizePoolValue === null ? null : toCents(prizePoolValue);

  if (prizePool === null) {
    if (prizeWon > 0 || projectedTotal > 0) {
      throw new BadRequestException({
        statusCode: 400,
        code: TeamTournamentResultErrorCode.PrizePoolNotConfigured,
        field: 'prizePool',
        message:
          'The tournament prizePool must be configured before assigning prize money',
      });
    }

    return;
  }

  if (prizeWon > prizePool) {
    throw new BadRequestException({
      statusCode: 400,
      code: TeamTournamentResultErrorCode.PrizeWonExceedsPool,
      field: 'prizeWon',
      message: 'prizeWon cannot exceed the tournament prizePool',
      details: {
        prizeWon: formatCents(prizeWon),
        prizePool: formatCents(prizePool),
      },
    });
  }

  if (projectedTotal > prizePool) {
    throw new BadRequestException({
      statusCode: 400,
      code: TeamTournamentResultErrorCode.TotalPrizeExceedsPool,
      field: 'prizeWon',
      message: 'Total prizeWon cannot exceed the tournament prizePool',
      details: {
        totalPrizeWon: formatCents(projectedTotal),
        prizePool: formatCents(prizePool),
        excess: formatCents(projectedTotal - prizePool),
      },
    });
  }
}
