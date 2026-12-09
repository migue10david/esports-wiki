import { ApiProperty } from '@nestjs/swagger';

export class OrganizationResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'team-liquid' })
  slug!: string;

  @ApiProperty({ example: 'Team Liquid' })
  name!: string;

  @ApiProperty({ nullable: true })
  logoUrl!: string | null;

  @ApiProperty({ format: 'uuid', nullable: true })
  regionId!: string | null;

  @ApiProperty({ nullable: true, example: 'Europe' })
  regionName!: string | null;

  @ApiProperty({ type: String, format: 'date', nullable: true })
  foundedDate!: string | null;

  @ApiProperty({ nullable: true })
  website!: string | null;

  @ApiProperty({ nullable: true })
  twitter!: string | null;

  @ApiProperty({ example: true })
  isActive!: boolean;

  @ApiProperty({ type: Object, nullable: true })
  extraData!: Record<string, unknown> | null;
}
