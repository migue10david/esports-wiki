import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsOptional,
  IsUUID,
} from 'class-validator';
import {
  PLAYER_HISTORY_STATUSES,
  type PlayerHistoryStatus,
} from '../player-history-status';

export class CreatePlayerHistoryDto {
  @IsUUID()
  teamDivisionId!: string;

  @IsUUID()
  playerId!: string;

  @IsDateString()
  joinDate!: string;

  @IsOptional()
  @IsDateString()
  leaveDate?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsEnum(PLAYER_HISTORY_STATUSES)
  status?: PlayerHistoryStatus;
}
