# Testing

This document describes how rmu-api-attack-tables is tested and how to run its test suites. It is intended for developers working on the service.

## Strategy

Unit tests cover the parsers, the lookups, the handlers and the shared module, and check the bundled tables against the format the service expects. End-to-end tests start the whole application and call it over HTTP, with real tokens checked against a local JWKS, on the bundled tables or on a temporary tables folder. Nothing else is needed: the service has no database and calls no other API.

## Test types

| Type | Scope | Location | Tooling |
| --- | --- | --- | --- |
| Unit | Domain, handlers, shared module and the bundled tables | `test/unit/` | Vitest |
| End-to-end | The whole application over HTTP | `test/e2e/` | Vitest, supertest |

## Running the tests

| Command | What it runs |
| --- | --- |
| `pnpm test` | Unit tests. |
| `pnpm test:e2e` | End-to-end tests. |
| `pnpm test:cov` | Both suites with coverage. CI runs this. |
| `pnpm check:swc` | Finds the decorators that SWC compiles differently from `tsc`. |
| `pnpm check` | Lint, type check, `check:swc` and the unit tests. |
| `make check` | `pnpm check` and the end-to-end tests. |
| `make test` | `make test-unit` and `make test-integration`, which run `pnpm test` and `pnpm test:e2e`. |
| `make test-coverage` | `pnpm test:cov`. |
| `pnpm openapi:check` | Fails when the committed OpenAPI contract differs from the one the code generates. |
| `pnpm openapi:lint` | Validates the committed OpenAPI contract with Spectral and the rules of `.spectral.yaml`. |

## Test data

The tests read the tables of `tables/`, and write synthetic tables to a temporary folder when they need a table that is not bundled or a broken one. The end-to-end support under `test/e2e/support/` starts the application and signs the tokens. There is no `testdata/` directory.

## Quality criteria

Coverage of both suites together must stay at or above 95.5 % of lines, 95 % of statements, 97 % of functions and 89 % of branches (`vitest.config.ts`). The build fails on any test failure, on a lint or type error, and on a high or critical advisory in a production dependency.
