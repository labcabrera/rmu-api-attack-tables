# Architecture

This document describes how rmu-api-attack-tables is built: its architectural style, components, technology and dependencies. It is intended for developers and architects working on or reviewing the service.

## Overview

rmu-api-attack-tables serves the tables combat and spell casting are resolved with in RMU Engine. It answers the result of a roll (an attack against an armor type, a critical of a type and severity, a fumble, a spell failure) and returns whole tables for the screens that show them. It is read-only: the tables are files, read when first asked for and kept in memory. Only the attack tables of Medium attacks are served, and the caller applies the size of the attack.

## Architectural style

The service follows hexagonal architecture with CQRS, on the template of rmu-api-core. Each kind of table is a module under `src/modules/<feature>/` with four layers:

- `domain`: the tables as entities, and the lookups as pure functions.
- `application`: queries and their handlers under `cqrs/`, one per file, and the repository port the handlers depend on under `ports/`.
- `infrastructure`: the adapter of the port, which reads the table files.
- `interfaces`: the REST controller with its DTOs under `http/`.

Dependencies point inwards. Ports are interfaces with a `Symbol` token exported next to them, and each module binds the token to its adapter. There are no commands: nothing is written.

`src/modules/shared/` holds what every module uses: the JWT strategy and guard, the Core Law access check, the validation of path parameters, the errors and their HTTP filter, the request limit, the health and info endpoints, and `TablePaths`, which finds the table files.

## Context

![C4 context](../diagrams/c4-context.svg)

Source: [c4-context.puml](../diagrams/c4-context.puml). Players and game masters use the RMU Engine frontends, which call this API through the gateway to list the tables and to show them. rmu-api-tactical looks up the rolls of a combat and the spell casting tables. The service validates tokens issued by Keycloak and reads its tables from the file system.

## Components

![C4 components](../diagrams/c4-component.svg)

Source: [c4-component.puml](../diagrams/c4-component.puml).

| Component | Responsibility |
| --- | --- |
| REST controllers | Expose the operations of the [OpenAPI contract](../apis/provided/rmu-api-attack-tables-v1.yaml), read the path and query parameters and map results to response DTOs. |
| Authentication | Validates access tokens and gives the handlers the groups of the caller. |
| Query handlers | Run the use cases of each module, and check Core Law access before returning a whole table. |
| Domain model | The tables and their lookups: the row of a roll, the critical of a location, the modifiers of an attack table. |
| File repositories | Read the tables of one kind through `TablePaths`. |
| `TablePaths` | Finds each table file in the configured folder or in the bundled one, parses it once and keeps it in memory. |

The modules are `attack-tables`, `critical-tables`, `fumble-tables` and `spell-casting-tables`.

## Tables

The tables are files, one folder per kind:

| Kind | File | Format |
| --- | --- | --- |
| Attack | `attack/<table>.csv` | A `roll` column with the band of rolls and the columns `at1` to `at10`, one per armor type. |
| Critical | `critical/<type>-<severity>.json` | The rows of one severity (A to E) of a critical type. |
| Fumble | `fumble/<table>.json` | The rows of the table. |
| Spell casting modifiers | `spellcasting/modifiers.json` | The whole table. |
| Spell failure | `spell-failure/<realm>.json` | The rows of the realm, with a result per spell type. |

The image bundles the `tables/` folder of the repository, with the attack, critical and fumble tables. For the spell casting tables it only has empty templates, which are not served: those operations answer 404 unless `RMU_ATTACK_TABLES_DIR` points to a folder that has them.

`RMU_ATTACK_TABLES_DIR` names another folder with the same layout, or with the folders named `attack-tables`, `critical-tables`, `fumble-tables`, `spellcasting-tables` and `spell-failure-tables`. Each file is looked for there first and in the bundled folder after, so a partial folder only replaces the tables it contains. The lists are the union of both folders. The service logs the folder in use at start-up.

A table is read and parsed the first time it is asked for, and kept in memory for the life of the process: a changed file needs a restart. The identifiers of the tables are their file names, limited to lowercase letters, digits and `-`, so a request never reaches a file outside the tables folders.

The disarm and subdual modifiers of the attack tables are not files: they are numbers kept in the code (`attack-tables/domain/services/attack-table-modifiers.ts`).

## Technology stack

| Technology | Version | Purpose |
| --- | --- | --- |
| Node.js | 24 | Runtime. |
| TypeScript | 6 | Language, as ES modules. |
| NestJS | 12 | Application framework, with its CQRS, Swagger, Terminus and throttler modules. |
| Passport JWT and jwks-rsa | 4 | Access token validation. |
| Joi | 18 | Validation of the environment at start-up. |
| SWC | 1 | Build, without type checking. |
| Vitest | 5 | Unit and end-to-end tests. |
| pnpm | 10 | Package manager. |

## External dependencies

| Dependency | Type | Purpose | Reference |
| --- | --- | --- | --- |
| Keycloak | Identity provider | Issues the access tokens the service validates. | [Security](security.md) |
| Tables folder | File system | Holds the tables that are not bundled in the image, or that replace the bundled ones. | [Configuration](configuration.md) |

The service has no database and no message broker, and calls no other API.

## Related decisions

The project has no architectural decision records of its own under `docs/adr/` yet.
