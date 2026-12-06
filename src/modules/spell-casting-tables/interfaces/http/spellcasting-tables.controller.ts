import { Controller, Get, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard.js';
import { ApiErrors } from '../../../shared/interfaces/http/api-errors.decorator.js';
import { GetSpellcastingModifiersQuery } from '../../application/cqrs/queries/get-spellcasting-modifiers.query.js';
import type { SpellcastingModifiers } from '../../domain/entities/spell-casting-tables.js';
import { SpellcastingModifiersDto } from './dto/spell-casting-tables.dto.js';

@UseGuards(JwtAuthGuard)
@Controller('v1/spellcasting-tables')
@ApiTags('Spell casting tables')
export class SpellcastingTablesController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get('modifiers')
  @ApiOperation({
    operationId: 'getSpellcastingModifiers',
    summary: 'Get the spell casting modifiers',
    description:
      'Returns the whole table of modifiers of the spell casting roll. It answers 404 when the tables folder of the service has no such table.',
  })
  @ApiOkResponse({ type: SpellcastingModifiersDto, description: 'The modifiers of the spell casting roll' })
  @ApiErrors({ 404: 'The service has no spell casting modifiers table' })
  getModifiers(): Promise<SpellcastingModifiers> {
    return this.queryBus.execute<GetSpellcastingModifiersQuery, SpellcastingModifiers>(new GetSpellcastingModifiersQuery());
  }
}
