import { ApiProperty } from '@nestjs/swagger';
import {
  PLAYER_HISTORY_STATUSES,
  type PlayerHistoryStatus,
} from '../player-history-status';

export class PlayerHistoryResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  teamDivisionId!: string;

  @ApiProperty({ format: 'uuid' })
  playerId!: string;

  @ApiProperty({ type: String, format: 'date' })
  joinDate!: string;

  @ApiProperty({ type: String, format: 'date', nullable: true })
  leaveDate!: string | null;

  @ApiProperty({ example: true })
  isActive!: boolean;

  @ApiProperty({ enum: PLAYER_HISTORY_STATUSES, example: 'ACTIVE' })
  status!: PlayerHistoryStatus;
}
