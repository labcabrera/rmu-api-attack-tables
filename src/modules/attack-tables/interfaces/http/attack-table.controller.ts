import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { readInt } from '../../../shared/domain/services/table-params.js';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import type { AuthenticatedUser } from '../../../shared/interfaces/http/authenticated-request.js';
import { CurrentUser } from '../../../shared/interfaces/http/current-user.decorator.js';
import { GetAttackTableModifiersQuery } from '../../application/cqrs/queries/get-attack-table-modifiers.query.js';
import { GetAttackTableQuery } from '../../application/cqrs/queries/get-attack-table.query.js';
import { ListAttackTablesQuery } from '../../application/cqrs/queries/list-attack-tables.query.js';
import { LookupAttackTableQuery } from '../../application/cqrs/queries/lookup-attack-table.query.js';
import { ARMOR_TYPES, type AttackResult, type AttackTable, MAX_ATTACK_ROLL } from '../../domain/entities/attack-table.js';
import type { AttackTableModifiers } from '../../domain/entities/attack-table-modifiers.js';
import { AttackLookupDto, AttackTableDto, AttackTableModifiersDto } from './dto/attack-table.dto.js';

const TABLE_ID_PARAM = {
  name: 'tableId',
  description: 'Identifier of the attack table, one of those the list returns: lowercase letters, digits and `-`',
  example: 'broadsword',
};

@UseGuards(JwtAuthGuard)
@Controller('v1/attack-tables')
@ApiTags('Attack tables')
export class AttackTableController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get('')
  @ApiOperation({
    operationId: 'listAttackTables',
    summary: 'List the attack tables',
    description: 'Returns the identifiers of the attack tables the API serves, sorted. Every table is the one of Medium attacks.',
  })
  @ApiOkResponse({
    schema: {
      type: 'array',
      description: 'Identifiers of the attack tables, sorted.',
      items: { type: 'string', examples: ['broadsword'] },
    },
    description: 'The identifiers of the attack tables',
  })
  @ApiErrors()
  list(): Promise<string[]> {
    return this.queryBus.execute<ListAttackTablesQuery, string[]>(new ListAttackTablesQuery());
  }

  @Get(':tableId')
  @ApiOperation({
    operationId: 'getAttackTable',
    summary: 'Get a whole attack table',
    description:
      'Returns every row of the table, from the highest band of rolls down, with its result against each of the ten armor types. ' +
      'It needs Core Law access: the `rmu-core-law` group, or `rmu-admin`.',
  })
  @ApiParam(TABLE_ID_PARAM)
  @ApiOkResponse({ type: AttackTableDto, description: 'The attack table with all its rows' })
  @ApiErrors({ 400: 'Invalid table identifier', 403: 'The user has no Core Law access', 404: 'Attack table not found' })
  async getTable(@Param('tableId') tableId: string, @CurrentUser() user: AuthenticatedUser): Promise<AttackTableDto> {
    const table = await this.queryBus.execute<GetAttackTableQuery, AttackTable>(new GetAttackTableQuery(tableId, user.roles));
    return AttackTableDto.fromEntity(table);
  }

  @Get(':tableId/modifiers')
  @ApiOperation({
    operationId: 'getAttackTableModifiers',
    summary: 'Get the disarm and subdual modifiers of an attack table',
    description:
      'Returns the modifiers to the attack roll when the weapon of the table is used to disarm or to subdue. ' +
      'A maneuver that does not apply to the table is null.',
  })
  @ApiParam(TABLE_ID_PARAM)
  @ApiOkResponse({ type: AttackTableModifiersDto, description: 'The disarm and subdual modifiers of the attack table' })
  @ApiErrors({ 400: 'Invalid table identifier', 404: 'Attack table not found' })
  async getModifiers(@Param('tableId') tableId: string): Promise<AttackTableModifiersDto> {
    const modifiers = await this.queryBus.execute<GetAttackTableModifiersQuery, AttackTableModifiers>(
      new GetAttackTableModifiersQuery(tableId),
    );
    return AttackTableModifiersDto.fromEntity(modifiers);
  }

  @Get(':tableId/:armorType/:roll')
  @ApiOperation({
    operationId: 'lookupAttackTable',
    summary: 'Get the result of an attack roll',
    description:
      'Returns the hits and the critical of a roll against an armor type, for a Medium attack: the caller applies the size of the attack. ' +
      'A roll above the highest band of the table reads its top row.',
  })
  @ApiParam(TABLE_ID_PARAM)
  @ApiParam({ name: 'armorType', description: 'Armor type of the target, from 1 to 10', example: '5' })
  @ApiParam({ name: 'roll', description: 'Attack roll with its modifiers, an integer from 1 to 175', example: '100' })
  @ApiOkResponse({ type: AttackLookupDto, description: 'The result of the roll against the armor type' })
  @ApiErrors({
    400: 'Invalid table identifier, armor type or roll',
    404: 'Attack table not found, or the roll is below the lowest band of the table',
  })
  async lookup(
    @Param('tableId') tableId: string,
    @Param('armorType') armorType: string,
    @Param('roll') roll: string,
  ): Promise<AttackLookupDto> {
    const query = new LookupAttackTableQuery(
      tableId,
      readInt(armorType, 'armor type', 1, ARMOR_TYPES),
      readInt(roll, 'roll', 1, MAX_ATTACK_ROLL),
    );
    const result = await this.queryBus.execute<LookupAttackTableQuery, AttackResult>(query);
    return AttackLookupDto.fromEntity(result);
  }
}
