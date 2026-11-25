export const TeamTournamentResultErrorCode = {
  PlacementAlreadyTaken: 'PLACEMENT_ALREADY_TAKEN',
  TeamResultAlreadyExists: 'TEAM_RESULT_ALREADY_EXISTS',
  PrizeWonExceedsPool: 'PRIZE_WON_EXCEEDS_POOL',
  TotalPrizeExceedsPool: 'TOTAL_PRIZE_EXCEEDS_POOL',
  PrizePoolNotConfigured: 'PRIZE_POOL_NOT_CONFIGURED',
  PrizePoolNotFullyAllocated: 'PRIZE_POOL_NOT_FULLY_ALLOCATED',
  TournamentResultsFinalized: 'TOURNAMENT_RESULTS_FINALIZED',
} as const;
