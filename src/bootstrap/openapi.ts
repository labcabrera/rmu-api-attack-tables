import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import type { Request, Response } from 'express';

/** What the API is for and how it behaves, as the first thing a reader of the contract sees (Markdown). */
const DESCRIPTION = `
The Attack Tables API serves the tables combat and spell casting are resolved with in RMU Engine: attack, critical,
fumble and spell casting tables, read by roll or whole. RMU Engine is an online assistant for the Rolemaster Unified
role-playing game: a fan project, not affiliated with Iron Crown Enterprises.

## What it offers

- **Attack tables**: the result of an attack roll against an armor type (hits and, when there is one, the critical),
  the whole table, and its modifiers for the disarm and subdual maneuvers. Only the tables of Medium attacks are
  served: the caller applies the size of the attack.
- **Critical tables**: the result of a critical roll of a type and severity, optionally on a body location, every
  severity of a type, and the body location each roll hits.
- **Fumble tables**: the result of a fumble roll, and the whole table.
- **Spell casting tables**: the modifiers of a spell casting roll, and the spell failure tables of each realm, by roll
  or whole.

The API is read-only. The tables are files it reads, with no database behind it.

## Access

Every operation needs an access token of the RMU realm of Keycloak. Lists, lookups by roll and modifiers are open to
any signed-in user. A whole table is rulebook content: it needs the \`rmu-core-law\` group, or \`rmu-admin\`, and answers
403 otherwise.

## Conventions

- **Identifiers**: a table id is its name in lowercase letters, digits and \`-\` (\`broadsword\`). The lists give the
  ids the API serves.
- **Rolls**: a roll is an integer in the path. Each operation says the range it accepts and what it does beyond the
  bands of the table.
- **Errors**: \`{ statusCode, error, code, message, timestamp, path }\`. \`code\` is stable and meant for clients:
  \`invalid-table-id\`, \`invalid-armor-type\`, \`invalid-roll\`, \`invalid-severity\`, \`invalid-natural\`,
  \`invalid-realm\`, \`invalid-spell-type\`, \`unauthorized\`, \`forbidden\`, \`not-found\`, \`too-many-requests\`.
- **Request limit**: requests are limited per client address, and answer 429 with \`Retry-After\` beyond the limit.
`.trim();

/** The tags of the operations, each with the resource it groups. */
const TAGS: Record<string, string> = {
  'Attack tables': 'Attack tables of Medium attacks: results by roll and armor type, whole tables and maneuver modifiers.',
  'Critical tables': 'Critical tables by type and severity: results by roll, whole tables and the location of each roll.',
  'Fumble tables': 'Fumble tables: results by roll and whole tables.',
  'Spell casting tables': 'Modifiers of the spell casting roll, and spell failure tables by realm.',
};

/** Identifier of the contract: the name of its file under docs/apis/provided. */
export const OPENAPI_ID = 'rmu-api-attack-tables-v1';

/**
 * The OpenAPI document of the API, from its controllers and DTOs. The Swagger UI serves it and `pnpm openapi:export`
 * writes it to docs/apis/provided, so both come from here. It takes the Keycloak address as an argument because the
 * export reads the modules without starting them, and has no ConfigService.
 */
export function buildOpenApiDocument(app: INestApplication, iam: { uri: string; realm: string }): OpenAPIObject {
  const oidcUri = `${iam.uri}/realms/${iam.realm}/protocol/openid-connect`;
  const openApiConfig = new DocumentBuilder()
    .setTitle('RMU Attack Tables API')
    .setDescription(DESCRIPTION)
    .setOpenAPIVersion('3.1.0')
    // Version of the contract, not of the service: it changes when the published contract does.
    .setVersion('1.0.0')
    .setLicense('GPL-3.0', 'https://www.gnu.org/licenses/gpl-3.0.html')
    .addExtension('x-api-id', OPENAPI_ID, 'info')
    .addExtension('x-audience', 'internal', 'info')
    .addExtension('x-owner-team', 'rmu-engine', 'info')
    .addExtension('x-lifecycle', 'beta', 'info')
    .setExternalDoc('Project documentation', 'https://github.com/labcabrera/rmu-api-attack-tables/tree/master/docs')
    .addOAuth2(
      {
        type: 'oauth2',
        flows: {
          authorizationCode: {
            authorizationUrl: `${oidcUri}/auth`,
            tokenUrl: `${oidcUri}/token`,
            scopes: {
              read: 'Read',
              write: 'Write',
            },
          },
        },
      },
      'oauth2',
    )
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      'access-token',
    )
    .build();
  // Every tag the controllers use, with what its resource is.
  openApiConfig.tags = Object.entries(TAGS).map(([name, description]) => ({ name, description }));
  // The tags are the ones each operation declares, not the name of its controller.
  const document = SwaggerModule.createDocument(app, openApiConfig, { autoTagControllers: false });
  // DocumentBuilder.setContact() always writes an email: the contact has none.
  document.info.contact = { name: 'RMU Engine (Luis Cabrera)', url: 'https://github.com/labcabrera/rmu-api-attack-tables/issues' };
  // Every operation needs a token. The health check, which is public, is not part of the contract.
  for (const methods of Object.values(document.paths)) {
    for (const operation of Object.values(methods as Record<string, unknown>)) {
      if (operation && typeof operation === 'object' && 'responses' in operation) {
        (operation as { security?: Record<string, string[]>[] }).security = [{ oauth2: [], 'access-token': [] }];
      }
    }
  }
  moveParameterExamples(document);
  return document;
}

/**
 * The examples of a query DTO belong to the schema of its parameter, as a list (OpenAPI 3.1, where `example` is
 * deprecated in a schema). @nestjs/swagger writes that list on the parameter itself, where only a map is valid, and
 * the `example` of @ApiQuery inside the schema.
 */
function moveParameterExamples(document: OpenAPIObject) {
  type Parameter = { examples?: unknown; schema?: { example?: unknown; examples?: unknown[] } };
  for (const methods of Object.values(document.paths)) {
    for (const operation of Object.values(methods as Record<string, { parameters?: Parameter[] }>)) {
      for (const parameter of operation?.parameters ?? []) {
        if (!parameter.schema) continue;
        if (Array.isArray(parameter.examples)) {
          parameter.schema.examples = parameter.examples;
          delete parameter.examples;
        }
        if (parameter.schema.example !== undefined) {
          parameter.schema.examples = [parameter.schema.example];
          delete parameter.schema.example;
        }
      }
    }
  }
}

export function configureOpenApi(app: INestApplication) {
  const config = app.get(ConfigService);
  const document = buildOpenApiDocument(app, {
    uri: config.get<string>('RMU_IAM_URI')!,
    realm: config.get<string>('RMU_IAM_REALM')!,
  });
  SwaggerModule.setup('api-docs', app, document, {
    swaggerOptions: {
      urls: [
        {
          url: '/api-spec',
          name: 'OpenAPI Specification',
        },
      ],
    },
  });
  app.use('/api-spec', (_req: Request, res: Response) => {
    res.json(document);
  });
}
