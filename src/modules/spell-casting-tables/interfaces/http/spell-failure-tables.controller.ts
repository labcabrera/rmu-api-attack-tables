import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { readInt } from '../../../shared/domain/services/table-params.js';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import type { AuthenticatedUser } from '../../../shared/interfaces/http/authenticated-request.js';
import { CurrentUser } from '../../../shared/interfaces/http/current-user.decorator.js';
import { GetSpellFailureTableQuery } from '../../application/cqrs/queries/get-spell-failure-table.query.js';
import { LookupSpellFailureQuery } from '../../application/cqrs/queries/lookup-spell-failure.query.js';
import { REALMS, SPELL_TYPES, type SpellFailureLookup, type SpellFailureTable } from '../../domain/entities/spell-casting-tables.js';
import { SpellFailureLookupDto, SpellFailureTableDto } from './dto/spell-casting-tables.dto.js';

const REALM_PARAM = { name: 'realm', enum: REALMS, description: 'Realm of magic of the table', example: 'essence' };

@UseGuards(JwtAuthGuard)
@Controller('v1/spell-failure-tables')
@ApiTags('Spell casting tables')
export class SpellFailureTablesController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get('')
  @ApiOperation({
    operationId: 'listSpellFailureRealms',
    summary: 'List the realms with a spell failure table',
    description: 'Returns the realms of magic a spell failure table can be asked for.',
  })
  @ApiOkResponse({
    schema: { type: 'array', description: 'Realms of magic.', items: { type: 'string', enum: [...REALMS] } },
    description: 'The realms of magic',
  })
  @ApiErrors()
  listRealms(): string[] {
    return [...REALMS];
  }

  @Get(':realm')
  @ApiOperation({
    operationId: 'getSpellFailureTable',
    summary: 'Get the whole spell failure table of a realm',
    description:
      'Returns every row of the table. It needs Core Law access: the `rmu-core-law` group, or `rmu-admin`. ' +
      'It answers 404 when the tables folder of the service has no table for the realm.',
  })
  @ApiParam(REALM_PARAM)
  @ApiOkResponse({ type: SpellFailureTableDto, description: 'The spell failure table of the realm with all its rows' })
  @ApiErrors({ 400: 'Invalid realm', 403: 'The user has no Core Law access', 404: 'The service has no spell failure table for the realm' })
  async getTable(@Param('realm') realm: string, @CurrentUser() user: AuthenticatedUser): Promise<SpellFailureTableDto> {
    const table = await this.queryBus.execute<GetSpellFailureTableQuery, SpellFailureTable>(
      new GetSpellFailureTableQuery(realm, user.roles),
    );
    return SpellFailureTableDto.fromEntity(table);
  }

  @Get(':realm/:type/:roll')
  @ApiOperation({
    operationId: 'lookupSpellFailure',
    summary: 'Get the result of a spell failure roll',
    description:
      'Returns what a failed casting does for a spell type, and the power points it suggests taking. ' +
      'The roll is the open-ended roll with its modifiers: one below 1 reads the first row.',
  })
  @ApiParam(REALM_PARAM)
  @ApiParam({ name: 'type', enum: SPELL_TYPES, description: 'Type of the spell that failed', example: 'force' })
  @ApiParam({ name: 'roll', description: 'Spell failure roll with its modifiers: any integer, negative ones included', example: '42' })
  @ApiOkResponse({ type: SpellFailureLookupDto, description: 'The result of the roll for the spell type, with the band it fell in' })
  @ApiErrors({ 400: 'Invalid realm, spell type or roll', 404: 'The service has no spell failure table for the realm' })
  lookup(@Param('realm') realm: string, @Param('type') type: string, @Param('roll') roll: string): Promise<SpellFailureLookup> {
    const query = new LookupSpellFailureQuery(realm, type, readInt(roll, 'roll'));
    return this.queryBus.execute<LookupSpellFailureQuery, SpellFailureLookup>(query);
  }
}
