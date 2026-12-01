import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { toBoolean } from '../../common/dto/transforms';

export class PlayerHistoryQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID()
  teamDivisionId?: string;

  @IsOptional()
  @IsUUID()
  playerId?: string;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  isActive?: boolean;
}
