import { IsBoolean, IsDateString, IsOptional, IsUUID } from 'class-validator';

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
}
