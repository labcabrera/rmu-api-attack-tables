import { ApiProperty, ApiPropertyOptional, ApiSchema, getSchemaPath } from '@nestjs/swagger';
import type { CriticalEntry, CriticalSeverity, CriticalTable } from '../../../domain/entities/critical-table.js';
import type { CriticalLocationRange } from '../../../domain/services/critical-locations.js';

/** A row of a critical table, as the file has it. */
@ApiSchema({ description: 'A row of a critical table: a band of rolls with the wound it describes and its effects.' })
export class CriticalEntryDto {
  @ApiProperty({
    type: Number,
    description: 'Lowest roll of the band, included; 0 in the answer of a lookup that matched no row',
    example: 67,
  })
  rollMin: number;

  @ApiProperty({ type: Number, description: 'Highest roll of the band, included', example: 75 })
  rollMax: number;

  @ApiProperty({ type: Number, description: 'Hits the critical adds to those of the attack', example: 5 })
  dmg: number;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Body location the row hits: head, chest, abdomen, arm or leg; null when it names none',
    example: 'leg',
  })
  location: string | null;

  @ApiProperty({ type: String, description: 'Text of the result', example: 'Text of the result, as the table has it.' })
  message: string;

  @ApiPropertyOptional({
    type: 'array',
    items: { type: 'object', additionalProperties: true },
    description:
      'Effects on the target. Each one names its `status` (such as stunned, bleeding or penalty) and carries the fields ' +
      'of that status, such as `value`, `rounds` or `delay`',
    example: [{ status: 'bleeding', value: 2 }],
  })
  effects?: Record<string, unknown>[];

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: true,
    nullable: true,
    description:
      'Kind of injury the wound leaves, when the row classifies it: `type`, and optionally `secondary` (other kinds) ' +
      'and `flags` (lasting consequences)',
    example: { type: 'bone', secondary: ['muscle-tendon'], flags: ['permanent-risk'] },
  })
  injury?: Record<string, unknown> | null;
}

@ApiSchema({ description: 'Every severity of a critical type.' })
export class CriticalTableDto {
  @ApiProperty({ type: String, description: 'Critical type: the letter the attack tables name it by, or a name', example: 'P' })
  type: string;

  // An open map and not one property per severity: the keys are the letters A to E, in capitals as the tables have them.
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'array', items: { $ref: getSchemaPath(CriticalEntryDto) } },
    description: 'Rows of each severity, by its letter (A to E). A severity the type has no table for is left out',
  })
  severities: Partial<Record<CriticalSeverity, CriticalEntryDto[]>>;

  static fromEntity(table: CriticalTable): CriticalTableDto {
    return Object.assign(new CriticalTableDto(), table);
  }
}

export const toCriticalEntryDto = (entry: CriticalEntry): CriticalEntryDto => Object.assign(new CriticalEntryDto(), entry);

/** A band of critical rolls and the location it hits. */
@ApiSchema({ description: 'A band of critical rolls and the body location it hits.' })
export class CriticalLocationRangeDto {
  @ApiProperty({ type: Number, description: 'Lowest roll of the band, included', example: 81 })
  from: number;

  @ApiProperty({ type: Number, description: 'Highest roll of the band, included', example: 85 })
  to: number;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Body location the band hits: head, chest, abdomen, arm or leg; null when it names none',
    example: 'head',
  })
  location: string | null;
}

export const toCriticalLocationRangeDto = (range: CriticalLocationRange): CriticalLocationRangeDto =>
  Object.assign(new CriticalLocationRangeDto(), range);
