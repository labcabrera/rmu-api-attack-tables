# RMU Engine Attack Tables API

[![License](https://img.shields.io/badge/license-GPL3.0-green.svg)](https://www.gnu.org/licenses/gpl-3.0.html)
[![Rolemaster](https://img.shields.io/badge/rolemaster-rmu-green.svg)](http://ironcrown.co.uk/unified-rolemaster/)
[![NestJS](https://img.shields.io/badge/NestJS-12-green?logo=nestjs)](https://nestjs.com)

This project is part of RMU Engine: https://github.com/labcabrera/rmu-platform

> [!WARNING]
> **This application is an independent project developed by fans of Rolemaster Unified. It is not affiliated with, endorsed by, or licensed by Iron Crown Enterprises (ICE), the owners of the Rolemaster intellectual property.**
> **All Rolemaster trademarks, game systems, and materials are the property of Iron Crown Enterprises. This software is provided for personal, non-commercial use only. If you enjoy Rolemaster, please support the official publications and content from ICE.**

## Overview

REST API that serves the tables combat and spell casting are resolved with in RMU Engine: attack, critical, fumble
and spell casting tables. It answers the result of a roll, which
[rmu-api-tactical](https://github.com/labcabrera/rmu-api-tactical) asks for while it resolves a combat, and returns
whole tables to the frontends that show them. It is read-only and has no database: the tables are files, read once and
kept in memory.

![System context](docs/diagrams/c4-context.svg)

## Getting started

### Requirements

- Node.js 24 (`.nvmrc`; `nvm use`).
- pnpm 10, pinned by the `packageManager` field of `package.json`. `corepack enable` installs that exact version.
- Docker (20.10+) for the infrastructure and the image.

### Infrastructure

The API reads the Keycloak JWKS to validate tokens, and needs nothing else. Start Keycloak from
[rmu-platform](https://github.com/labcabrera/rmu-platform) with `make up-infra`.

### Running locally

```bash
cp .env.example .env   # host ports of the rmu-platform infrastructure
pnpm install
pnpm start:dev         # watch mode on http://localhost:3005, Swagger UI on /api-docs
```

Production build (SWC; `dist/` holds only `.js` and source maps):

```bash
pnpm build
pnpm start:prod
```

## Local development

The API follows the platform and conventions of [rmu-api-core](https://github.com/labcabrera/rmu-api-core): native ESM
with relative `.js` imports, SWC build, Vitest and the hexagonal and CQRS layout described in its README.

`make help` lists the Makefile targets by section:

| Target | What it does |
| --- | --- |
| `make build`, `make lint`, `make format`, `make typecheck` | Compile to `dist/`, ESLint, Prettier, `tsc --noEmit` |
| `make check` | What CI checks before the build: lint, types, the SWC metadata check, unit and end-to-end tests |
| `make test-unit`, `make test-integration`, `make test-coverage` | The unit suite, the end-to-end suite, and both with coverage |
| `make create-image`, `make push-image IMAGE_TAG=<version>` | Build the image locally, or for `linux/amd64` and `linux/arm64` and push it |
| `make compose-up`, `make compose-logs`, `make compose-ps`, `make compose-down` | Run the image on the `rmu-network` Docker network of rmu-platform (needs `.env.docker`, copied from `.env.docker.example`) |
| `make contract-export`, `make contract-check`, `make contract-lint` | Regenerate, verify and lint the OpenAPI contract |
| `make release-create` | semantic-release from a clean `develop` into `master`; `RELEASE_BUMP=patch\|minor\|major` forces the version |

Commit messages follow Conventional Commits, checked by commitlint in a husky hook.

## Configuration

Configuration is read from the environment and, locally, from `.env`. The Joi schema in `src/config/env.schema.ts`
fails startup on a missing required variable. The main ones:

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | no (`3005`) | HTTP port |
| `RMU_ATTACK_TABLES_DIR` | no (empty) | Folder with the tables; empty serves only the ones bundled in `tables/` |
| `RMU_IAM_JWK_URI`, `RMU_IAM_ISSUER_URI`, `RMU_IAM_AUDIENCE` | yes | Validation of access tokens |
| `RMU_THROTTLE_LIMIT` | no (`300`) | Requests per client IP in each window of `RMU_THROTTLE_TTL_MS`; `0` turns the limit off |

`tables/` bundles the attack, critical and fumble tables. The spell casting tables are not bundled: their operations
answer 404 unless `RMU_ATTACK_TABLES_DIR` points to a folder that has them. A file missing from that folder is read
from `tables/`, so a partial folder only replaces the tables it contains.

Every variable, with its default, and the layout of the tables folder are in
[docs/architecture/configuration.md](docs/architecture/configuration.md).

## Testing

```bash
pnpm test        # unit tests (test/unit)
pnpm test:e2e    # the whole application over HTTP, on the bundled tables (test/e2e)
pnpm test:cov    # both suites with the coverage thresholds of vitest.config.ts, as CI runs them
```

See [docs/development/testing.md](docs/development/testing.md).

## API and contracts

The contract of the API is
[docs/apis/provided/rmu-api-attack-tables-v1.yaml](docs/apis/provided/rmu-api-attack-tables-v1.yaml). It is generated
from the controllers and DTOs: after changing them, run `make contract-export` and commit the result; CI fails when the
committed file is out of date. A running service also serves it at `/api-spec`, with the Swagger UI at `/api-docs`.

Every operation needs a bearer token. The lists, the lookups by roll and the modifiers are open to any signed-in user;
a whole table needs the `rmu-core-law` group, or `rmu-admin`, and answers 403 otherwise. Only the attack tables of
Medium attacks are served: the caller applies the size of the attack.

## Documentation

Architecture, configuration, security, observability, testing and deployment: [docs/](docs/index.md).

## Contributing

If you want to contribute:

- Open an issue describing the change.
- Create a branch with a clear name and a PR with description and tests when applicable.
