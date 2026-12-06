import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOkResponse, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { readBoolean, readInt } from '../../../shared/domain/services/table-params.js';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import type { AuthenticatedUser } from '../../../shared/interfaces/http/authenticated-request.js';
import { CurrentUser } from '../../../shared/interfaces/http/current-user.decorator.js';
import { GetCriticalLocationsQuery } from '../../application/cqrs/queries/get-critical-locations.query.js';
import { GetCriticalTableQuery } from '../../application/cqrs/queries/get-critical-table.query.js';
import { ListCriticalTypesQuery } from '../../application/cqrs/queries/list-critical-types.query.js';
import { LookupCriticalTableQuery } from '../../application/cqrs/queries/lookup-critical-table.query.js';
import type { CriticalEntry, CriticalTable } from '../../domain/entities/critical-table.js';
import type { CriticalLocationRange } from '../../domain/services/critical-locations.js';
import {
  CriticalEntryDto,
  CriticalLocationRangeDto,
  CriticalTableDto,
  toCriticalEntryDto,
  toCriticalLocationRangeDto,
} from './dto/critical-table.dto.js';

const TYPE_PARAM = {
  name: 'type',
  description: 'Critical type, one of those the list returns: the letter the attack tables name it by, or a name',
  example: 'P',
};

@UseGuards(JwtAuthGuard)
@Controller('v1/critical-tables')
@ApiTags('Critical tables')
export class CriticalTableController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get('')
  @ApiOperation({
    operationId: 'listCriticalTypes',
    summary: 'List the critical types',
    description: 'Returns the critical types the API has a table for, sorted.',
  })
  @ApiOkResponse({
    schema: { type: 'array', description: 'Critical types, sorted.', items: { type: 'string', examples: ['P'] } },
    description: 'The critical types',
  })
  @ApiErrors()
  list(): Promise<string[]> {
    return this.queryBus.execute<ListCriticalTypesQuery, string[]>(new ListCriticalTypesQuery());
  }

  // Before ':type', which would take 'locations' as a type.
  @Get('locations')
  @ApiOperation({
    operationId: 'getCriticalLocations',
    summary: 'Get the body location of each critical roll',
    description:
      'Returns the bands of rolls of the critical tables with the body location each one hits. ' +
      'Every critical table shares them, so the location of a roll is known before its critical type.',
  })
  @ApiOkResponse({ type: [CriticalLocationRangeDto], description: 'The bands of rolls with their body location' })
  @ApiErrors({ 404: 'The API has no critical table' })
  async locations(): Promise<CriticalLocationRangeDto[]> {
    const ranges = await this.queryBus.execute<GetCriticalLocationsQuery, CriticalLocationRange[]>(new GetCriticalLocationsQuery());
    return ranges.map(toCriticalLocationRangeDto);
  }

  @Get(':type')
  @ApiOperation({
    operationId: 'getCriticalTable',
    summary: 'Get every severity of a critical type',
    description:
      'Returns the rows of the severities A to E of the type. It needs Core Law access: the `rmu-core-law` group, or `rmu-admin`.',
  })
  @ApiParam(TYPE_PARAM)
  @ApiOkResponse({ type: CriticalTableDto, description: 'The rows of every severity of the critical type' })
  @ApiErrors({ 400: 'Invalid critical type', 403: 'The user has no Core Law access', 404: 'Critical type not found' })
  async getTable(@Param('type') type: string, @CurrentUser() user: AuthenticatedUser): Promise<CriticalTableDto> {
    const table = await this.queryBus.execute<GetCriticalTableQuery, CriticalTable>(new GetCriticalTableQuery(type, user.roles));
    return CriticalTableDto.fromEntity(table);
  }

  @Get(':type/:severity/:roll')
  @ApiOperation({
    operationId: 'lookupCriticalTable',
    summary: 'Get the result of a critical roll',
    description:
      'Returns the row of the roll in the table of the type and severity. With a location, it is the first row of that location ' +
      'at or below the roll, and a row with `rollMin` 0 and no effects when there is none. ' +
      'Severity Z, one step below A, is read from the A table: the row below the one the roll falls in.',
  })
  @ApiParam(TYPE_PARAM)
  @ApiParam({ name: 'severity', description: 'Severity of the critical: a letter from A to E, or Z', example: 'C' })
  @ApiParam({ name: 'roll', description: 'Critical roll, an integer from 1 to 100', example: '70' })
  @ApiQuery({
    name: 'location',
    required: false,
    type: String,
    description: 'Body location to read the result for: head, chest, abdomen, arm or leg',
    example: 'leg',
  })
  @ApiQuery({
    name: 'natural',
    required: false,
    type: Boolean,
    description: 'Whether the roll is the unmodified one, in which case a 66 keeps the row of 66 even with a location. False when missing',
  })
  @ApiOkResponse({ type: CriticalEntryDto, description: 'The row of the critical table for the roll' })
  @ApiErrors({ 400: 'Invalid critical type, severity, roll or natural', 404: 'Critical table not found' })
  async lookup(
    @Param('type') type: string,
    @Param('severity') severity: string,
    @Param('roll') roll: string,
    @Query('location') location?: string,
    @Query('natural') natural?: string,
  ): Promise<CriticalEntryDto> {
    const query = new LookupCriticalTableQuery(
      type,
      severity,
      readInt(roll, 'roll', 1, 100),
      location || undefined,
      readBoolean(natural, 'natural'),
    );
    const entry = await this.queryBus.execute<LookupCriticalTableQuery, CriticalEntry>(query);
    return toCriticalEntryDto(entry);
  }
}
