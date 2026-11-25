import { PartialType } from '@nestjs/mapped-types';
import { CreateTeamDivisionDto } from './create-team-division.dto';

export class UpdateTeamDivisionDto extends PartialType(CreateTeamDivisionDto) {}
