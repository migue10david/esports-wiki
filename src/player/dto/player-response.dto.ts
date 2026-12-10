import { ApiProperty } from '@nestjs/swagger';

export class PlayerResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'sample-player' })
  slug!: string;

  @ApiProperty({ example: 'Sample' })
  nickname!: string;

  @ApiProperty({ nullable: true, example: 'Sample Player' })
  realName!: string | null;

  @ApiProperty({ format: 'uuid' })
  gameId!: string;

  @ApiProperty({ example: 'Dota 2', nullable: true })
  gameName!: string | null;

  @ApiProperty({ example: 'Europe', nullable: true })
  regionName!: string | null;

  @ApiProperty({ format: 'uuid', nullable: true })
  regionId!: string | null;

  @ApiProperty({ type: String, format: 'date', nullable: true })
  birthday!: string | null;

  @ApiProperty({ example: true })
  isActive!: boolean;

  @ApiProperty({ nullable: true, example: 'MID' })
  role!: string | null;

  @ApiProperty({ type: Object, nullable: true, example: { source: 'import' } })
  extraData!: Record<string, unknown> | null;
}
