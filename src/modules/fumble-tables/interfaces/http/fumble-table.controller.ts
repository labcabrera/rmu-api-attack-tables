import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { readInt } from '../../../shared/domain/services/table-params.js';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import type { AuthenticatedUser } from '../../../shared/interfaces/http/authenticated-request.js';
import { CurrentUser } from '../../../shared/interfaces/http/current-user.decorator.js';
import { GetFumbleTableQuery } from '../../application/cqrs/queries/get-fumble-table.query.js';
import { ListFumbleTablesQuery } from '../../application/cqrs/queries/list-fumble-tables.query.js';
import { LookupFumbleTableQuery } from '../../application/cqrs/queries/lookup-fumble-table.query.js';
import type { FumbleEntry, FumbleTable } from '../../domain/entities/fumble-table.js';
import { FumbleEntryDto, FumbleTableDto, toFumbleEntryDto } from './dto/fumble-table.dto.js';

const TABLE_ID_PARAM = {
  name: 'tableId',
  description: 'Identifier of the fumble table, one of those the list returns: lowercase letters, digits and `-`',
  example: 'melee-one-hand',
};

@UseGuards(JwtAuthGuard)
@Controller('v1/fumble-tables')
@ApiTags('Fumble tables')
export class FumbleTableController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get('')
  @ApiOperation({
    operationId: 'listFumbleTables',
    summary: 'List the fumble tables',
    description: 'Returns the identifiers of the fumble tables the API serves, sorted. There is one per kind of attack.',
  })
  @ApiOkResponse({
    schema: {
      type: 'array',
      description: 'Identifiers of the fumble tables, sorted.',
      items: { type: 'string', examples: ['melee-one-hand'] },
    },
    description: 'The identifiers of the fumble tables',
  })
  @ApiErrors()
  list(): Promise<string[]> {
    return this.queryBus.execute<ListFumbleTablesQuery, string[]>(new ListFumbleTablesQuery());
  }

  @Get(':tableId')
  @ApiOperation({
    operationId: 'getFumbleTable',
    summary: 'Get a whole fumble table',
    description: 'Returns every row of the table. It needs Core Law access: the `rmu-core-law` group, or `rmu-admin`.',
  })
  @ApiParam(TABLE_ID_PARAM)
  @ApiOkResponse({ type: FumbleTableDto, description: 'The fumble table with all its rows' })
  @ApiErrors({ 400: 'Invalid table identifier', 403: 'The user has no Core Law access', 404: 'Fumble table not found' })
  async getTable(@Param('tableId') tableId: string, @CurrentUser() user: AuthenticatedUser): Promise<FumbleTableDto> {
    const table = await this.queryBus.execute<GetFumbleTableQuery, FumbleTable>(new GetFumbleTableQuery(tableId, user.roles));
    return FumbleTableDto.fromEntity(table);
  }

  @Get(':tableId/:roll')
  @ApiOperation({
    operationId: 'lookupFumbleTable',
    summary: 'Get the result of a fumble roll',
    description: 'Returns the row of the table the roll falls in, with its text and its effects.',
  })
  @ApiParam(TABLE_ID_PARAM)
  @ApiParam({ name: 'roll', description: 'Fumble roll, an integer from 1 to 100', example: '45' })
  @ApiOkResponse({ type: FumbleEntryDto, description: 'The row of the fumble table for the roll' })
  @ApiErrors({ 400: 'Invalid table identifier or roll', 404: 'Fumble table not found' })
  async lookup(@Param('tableId') tableId: string, @Param('roll') roll: string): Promise<FumbleEntryDto> {
    const query = new LookupFumbleTableQuery(tableId, readInt(roll, 'roll', 1, 100));
    const entry = await this.queryBus.execute<LookupFumbleTableQuery, FumbleEntry>(query);
    return toFumbleEntryDto(entry);
  }
}
