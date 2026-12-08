import { ApiProperty } from '@nestjs/swagger';

export class RegionResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Europe' })
  name!: string;

  @ApiProperty({ example: 'EU' })
  code!: string;
}
