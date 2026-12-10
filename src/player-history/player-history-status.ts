export const PLAYER_HISTORY_STATUSES = [
  'ACTIVE',
  'LOAN',
  'INACTIVE',
] as const;

export type PlayerHistoryStatus = (typeof PLAYER_HISTORY_STATUSES)[number];
