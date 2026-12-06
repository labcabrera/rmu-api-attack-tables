import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import type { FumbleEntry, FumbleTable } from '../../../domain/entities/fumble-table.js';

/** A row of a fumble table, as the file has it. */
@ApiSchema({ description: 'A row of a fumble table: a band of rolls with what happens and its effects.' })
export class FumbleEntryDto {
  @ApiProperty({ type: Number, description: 'Lowest roll of the band, included', example: 41 })
  rollMin: number;

  @ApiProperty({ type: Number, description: 'Highest roll of the band, included', example: 50 })
  rollMax: number;

  @ApiProperty({ type: String, description: 'Text of the result', example: 'Text of the result, as the table has it.' })
  text: string;

  @ApiPropertyOptional({
    type: 'array',
    items: { type: 'object', additionalProperties: true },
    description:
      'Effects on who fumbled. Each one names its `status` (such as stunned, prone or penalty) and carries the fields ' +
      'of that status, such as `value` or `rounds`',
    example: [{ status: 'stunned', rounds: 1 }],
  })
  effects?: Record<string, unknown>[];
}

@ApiSchema({ description: 'A whole fumble table.' })
export class FumbleTableDto {
  @ApiProperty({ type: String, description: 'Identifier of the table', example: 'melee-one-hand' })
  id: string;

  @ApiProperty({ type: [FumbleEntryDto], description: 'Rows of the table, which cover the rolls from 1 to 100' })
  entries: FumbleEntryDto[];

  static fromEntity(table: FumbleTable): FumbleTableDto {
    return Object.assign(new FumbleTableDto(), table);
  }
}

export const toFumbleEntryDto = (entry: FumbleEntry): FumbleEntryDto => Object.assign(new FumbleEntryDto(), entry);
