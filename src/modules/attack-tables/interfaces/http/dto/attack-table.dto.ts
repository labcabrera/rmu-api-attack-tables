import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import type { AttackTableModifiers } from '../../../domain/entities/attack-table-modifiers.js';
import type { AttackResult, AttackTable, AttackTableRow } from '../../../domain/entities/attack-table.js';

/** The result of an attack roll, as rmu-api-tactical reads it. */
@ApiSchema({ description: 'The result of an attack roll against an armor type: the hits and, when there is one, the critical.' })
export class AttackLookupDto {
  @ApiProperty({
    type: String,
    description: 'Cell of the table as written: the hits, followed by the severity and the type of the critical when there is one',
    example: '12AK',
  })
  text: string;

  @ApiProperty({ type: Number, description: 'Hits the attack deals, for a Medium attack', example: 12 })
  damage: number;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Type of the critical, as the letter the critical tables are listed by; null when the result has no critical',
    example: 'K',
  })
  criticalType: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Severity of the critical, a letter from A up; null when the result has no critical',
    example: 'A',
  })
  criticalSeverity: string | null;

  static fromEntity(result: AttackResult): AttackLookupDto {
    const { text, damage, criticalType, criticalSeverity } = result;
    return Object.assign(new AttackLookupDto(), { text, damage, criticalType, criticalSeverity });
  }
}

@ApiSchema({ description: 'A cell of an attack table: the result of a roll band against one armor type.' })
export class AttackResultDto extends AttackLookupDto {
  @ApiProperty({ type: Number, description: 'Armor type of the column, from 1 to 10', example: 5 })
  armorType: number;
}

@ApiSchema({ description: 'A row of an attack table: a band of rolls with its result against each armor type.' })
export class AttackTableRowDto {
  @ApiProperty({ type: Number, description: 'Lowest roll of the band, included', example: 100 })
  rollMin: number;

  @ApiProperty({ type: Number, description: 'Highest roll of the band, included', example: 102 })
  rollMax: number;

  @ApiProperty({ type: [AttackResultDto], description: 'One result per armor type, from armor type 1 to 10' })
  results: AttackResultDto[];
}

@ApiSchema({ description: 'A whole attack table, for Medium attacks.' })
export class AttackTableDto {
  @ApiProperty({ type: String, description: 'Identifier of the table', example: 'broadsword' })
  id: string;

  @ApiProperty({ type: [AttackTableRowDto], description: 'Rows of the table, from the highest band of rolls down' })
  rows: AttackTableRowDto[];

  static fromEntity(table: AttackTable): AttackTableDto {
    return Object.assign(new AttackTableDto(), {
      id: table.id,
      rows: table.rows.map((row: AttackTableRow) => ({ ...row, results: row.results.map(result => ({ ...result })) })),
    });
  }
}

@ApiSchema({ description: 'Modifier to the attack roll of a special maneuver made with the weapon of an attack table.' })
export class SpecialManeuverModifierDto {
  @ApiProperty({
    type: Number,
    description: 'Modifier in melee, or of the only use of a weapon that is only ranged',
    example: -50,
  })
  melee: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Modifier when the weapon is thrown; null when it has no second use',
    example: -100,
  })
  ranged: number | null;
}

/** Disarm and subdual modifiers of an attack table (workspace spec 079, A7; Tables 9-7a and 9-7e). */
@ApiSchema({ description: 'Modifiers of an attack table for the disarm and subdual maneuvers.' })
export class AttackTableModifiersDto {
  @ApiProperty({ type: String, description: 'Identifier of the attack table', example: 'dagger' })
  id: string;

  @ApiProperty({
    type: SpecialManeuverModifierDto,
    nullable: true,
    description: 'Modifier of a disarm attempt; null when the maneuver does not apply to the table',
  })
  disarm: SpecialManeuverModifierDto | null;

  @ApiProperty({
    type: SpecialManeuverModifierDto,
    nullable: true,
    description: 'Modifier of an attack to subdue; null when the maneuver does not apply to the table',
  })
  subdual: SpecialManeuverModifierDto | null;

  static fromEntity(modifiers: AttackTableModifiers): AttackTableModifiersDto {
    return Object.assign(new AttackTableModifiersDto(), {
      id: modifiers.id,
      disarm: modifiers.disarm ? { ...modifiers.disarm } : null,
      subdual: modifiers.subdual ? { ...modifiers.subdual } : null,
    });
  }
}
