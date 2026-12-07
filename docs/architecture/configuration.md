# Configuration

This document describes how rmu-api-attack-tables is configured and lists every configuration variable it reads. It is intended for developers and for whoever deploys the service.

## Configuration sources

From highest to lowest precedence:

1. Environment variables of the process.
2. The `.env` file in the working directory, when it exists. It is used for local development and is not part of the image.
3. The defaults of the Joi schema in `src/config/env.schema.ts`.

The schema is validated at start-up, and the service does not start when a required variable is missing or has the wrong type.

## Profiles and environments

The service has no profiles. The same image runs in every environment and only its environment variables change. Locally, `.env` is copied from `.env.example`, which points to the Keycloak started from rmu-platform as seen from the host. As a container on that network, `make compose-up` reads `.env.docker`, copied from `.env.docker.example`. In the full stack the variables come from the Compose files of rmu-platform, which also mount the tables folder read-only. The image sets `NODE_ENV=production` and `PORT=3005`.

## Secrets

The service reads no secret: it has no database, gets no token of its own and only needs the public keys of Keycloak.

## Configuration variables

| Name | Description | Type | Required | Default | Secret |
| --- | --- | --- | --- | --- | --- |
| `PORT` | HTTP port. | Integer | No | `3005` | No |
| `LOG_LEVEL` | Lowest log level written: `error`, `warn`, `info`, `debug` or `verbose`. | String | No | `info` | No |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Base address of the OpenTelemetry collector. Empty turns telemetry off. The other `OTEL_*` variables are in [Observability](observability.md#telemetry). | URI | No | - | No |
| `RMU_ATTACK_TABLES_DIR` | Folder with the tables. Empty: only the tables bundled in the image. A relative path is resolved from the working directory. | Path | No | empty | No |
| `RMU_IAM_URI` | Address of Keycloak as the browser sees it. It only builds the OAuth URLs of the Swagger UI. | URI | No | `http://localhost/sso` | No |
| `RMU_IAM_REALM` | Keycloak realm of those OAuth URLs. | String | No | `rmu` | No |
| `RMU_IAM_JWK_URI` | JWKS endpoint with the keys that sign the access tokens. | URI | Yes | - | No |
| `RMU_IAM_ISSUER_URI` | Issuer an access token must carry. | URI | Yes | - | No |
| `RMU_IAM_AUDIENCE` | Audience an access token must carry. | String | Yes | - | No |
| `RMU_CORS_ORIGINS` | Origins allowed by CORS, separated by commas. Empty turns CORS off. | String | No | empty | No |
| `RMU_THROTTLE_LIMIT` | Requests allowed per client IP in each window. `0` turns the limit off. | Integer | No | `300` | No |
| `RMU_THROTTLE_TTL_MS` | Length of the request limit window, in milliseconds. | Integer | No | `60000` | No |
| `RMU_TRUST_PROXY` | Express `trust proxy` setting: the proxies whose `X-Forwarded-For` gives the client IP. | String | No | `loopback, linklocal, uniquelocal` | No |

## Tables folder

`RMU_ATTACK_TABLES_DIR` accepts two layouts, checked in this order for every file:

1. `<dir>/attack`, `<dir>/critical`, `<dir>/fumble`, `<dir>/spellcasting`, `<dir>/spell-failure`, the layout of the bundled `tables/` folder.
2. `<dir>/attack-tables`, `<dir>/critical-tables`, `<dir>/fumble-tables`, `<dir>/spellcasting-tables`, `<dir>/spell-failure-tables`.

File names are the same in both, and are listed in [Architecture](architecture.md#tables). A file missing from the folder is read from the bundled one. When the folder does not exist the service logs a warning and serves the bundled tables.

rmu-api-tactical makes several lookups for each action of a combat, so a deployment that serves it needs a request limit above the default.
