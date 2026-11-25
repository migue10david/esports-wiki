import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
} from 'class-validator';

export class CreateTeamDivisionDto {
  @IsUUID()
  organizationId!: string;

  @IsUUID()
  gameId!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  slug!: string;

  @IsOptional()
  @IsUrl()
  logoUrl?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsDateString()
  disbandedAt?: string;

  @IsOptional()
  @IsString()
  manager?: string;

  @IsOptional()
  @IsObject()
  extraData?: Record<string, unknown>;
}
