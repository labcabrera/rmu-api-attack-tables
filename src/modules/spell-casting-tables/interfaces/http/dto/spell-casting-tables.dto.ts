import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import {
  REALMS,
  SPELL_TYPES,
  type SpellFailureRow,
  type SpellFailureTable,
  type SpellType,
} from '../../../domain/entities/spell-casting-tables.js';

const BY_COLUMN = 'the modifier of each column, or null where the table gives none';

/** The spell casting modifiers, as the file has them: the properties below are the ones the callers read. */
@ApiSchema({
  description:
    'Modifiers of the spell casting roll, by the circumstances of the casting. Most are read by column: the realm of the caster, ' +
    'or the pair of realms of a hybrid caster.',
})
export class SpellcastingModifiersDto {
  @ApiProperty({ type: [String], description: 'Columns of the table: the realms and the pairs of realms', example: ['essence'] })
  columns: string[];

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: `Modifiers for casting without being noticed, by spell type (elemental, force, informational, utility): ${BY_COLUMN}`,
  })
  subtlety: Record<string, unknown>;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: `Modifiers by the hands the caster has free (none, one, two): ${BY_COLUMN}`,
  })
  hands: Record<string, unknown>;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: `Modifiers by the voice the caster uses (none, whisper, normal, shout): ${BY_COLUMN}`,
  })
  voice: Record<string, unknown>;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: `Modifiers by the helmet the caster wears (light, medium, heavy): ${BY_COLUMN}`,
  })
  helmet: Record<string, unknown>;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description:
      'Modifiers by the armor the caster wears (leather, metal): for each column a number, null, or `perEncumbrancePercent`, ' +
      'a modifier per point of encumbrance percentage of the armor',
  })
  armor: Record<string, unknown>;

  @ApiProperty({ type: Number, description: 'Modifier per action point saved by casting faster', example: 0 })
  fastCastingPerAp: number;

  @ApiProperty({ type: Number, description: 'Modifier per level of the spell above the level of the caster', example: 0 })
  overcastingPerLevel: number;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: 'Bonus for preparing the spell: `perRound`, for each round of preparation, up to `max`',
  })
  preparation: Record<string, unknown>;
}

@ApiSchema({ description: 'What a failed casting does, for one spell type.' })
export class SpellFailureResultDto {
  @ApiProperty({ type: String, description: 'Text of the result', example: 'Text of the result, as the table has it.' })
  text: string;

  @ApiProperty({
    type: String,
    description: 'Power points the failed spell takes, as the table suggests: none, one, half-down, half-up, normal, double, triple or all',
    example: 'normal',
  })
  pp: string;
}

@ApiSchema({ description: 'The results of a row of a spell failure table, by spell type.' })
export class SpellFailureResultsDto implements Partial<Record<SpellType, SpellFailureResultDto>> {
  @ApiPropertyOptional({ type: SpellFailureResultDto, description: 'Result for an elemental spell' })
  elemental?: SpellFailureResultDto;

  @ApiPropertyOptional({ type: SpellFailureResultDto, description: 'Result for a force spell' })
  force?: SpellFailureResultDto;

  @ApiPropertyOptional({ type: SpellFailureResultDto, description: 'Result for an informational spell' })
  informational?: SpellFailureResultDto;

  @ApiPropertyOptional({ type: SpellFailureResultDto, description: 'Result for a utility spell' })
  utility?: SpellFailureResultDto;
}

@ApiSchema({ description: 'A row of a spell failure table: a band of rolls with its result for each spell type.' })
export class SpellFailureRowDto {
  @ApiProperty({ type: Number, description: 'Lowest roll of the band, included', example: 11 })
  rollMin: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Highest roll of the band, included; null when the band has no upper end',
    example: 30,
  })
  rollMax: number | null;

  @ApiProperty({ type: SpellFailureResultsDto, description: 'Result of the band for each spell type' })
  results: SpellFailureRow['results'];
}

@ApiSchema({ description: 'The whole spell failure table of a realm.' })
export class SpellFailureTableDto {
  @ApiProperty({ type: String, enum: REALMS, description: 'Realm of magic of the table', example: 'essence' })
  realm: string;

  @ApiProperty({ type: [SpellFailureRowDto], description: 'Rows of the table, as the table orders them' })
  rows: SpellFailureRowDto[];

  static fromEntity(table: SpellFailureTable): SpellFailureTableDto {
    return Object.assign(new SpellFailureTableDto(), table);
  }
}

/** The result of a failure roll: the band it fell in and the result of the spell type, as the file has it. */
@ApiSchema({ description: 'The result of a spell failure roll for a spell type, with the band of rolls it fell in.' })
export class SpellFailureLookupDto extends SpellFailureResultDto {
  @ApiProperty({ type: String, enum: REALMS, description: 'Realm of magic of the table read', example: 'essence' })
  realm: string;

  @ApiProperty({ type: String, enum: SPELL_TYPES, description: 'Spell type the result is for', example: 'force' })
  type: string;

  @ApiProperty({ type: Number, description: 'The roll, as it was sent', example: 42 })
  roll: number;

  @ApiProperty({ type: Number, description: 'Lowest roll of the band the roll fell in, included', example: 41 })
  rollMin: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Highest roll of that band, included; null when the band has no upper end',
    example: 60,
  })
  rollMax: number | null;
}
