# Observability

This document describes the logs, metrics, traces and health checks of rmu-api-attack-tables. It is intended for developers and for whoever operates the service.

## Logging

The Nest logger writes plain text lines to standard output, with the time, the level, the component and the message. `LOG_LEVEL` sets the lowest level written (`error`, `warn`, `info`, `debug` or `verbose`). Logs are not structured and carry no correlation identifier.

At start-up the service logs the tables folder in use, or a warning when the configured one does not exist. A request that ends in an error is logged with its method, address and status: as a warning below 500, and as an error with its stack trace from 500 up.

## Metrics

Not applicable. The service exposes no metrics endpoint.

## Tracing

Not applicable. The service is not instrumented for distributed tracing.

## Health checks

`GET /v1/health` is public and is never rate limited. It checks that the heap and the resident memory of the process stay under 350 MB each, and answers `503` when a check fails. It does not read the tables. The image uses it as its `HEALTHCHECK`. There are no separate liveness and readiness endpoints.

`GET /v1/info` needs a token and returns the name, the version and the uptime of the service.

Both are operational endpoints for the platform. They are not part of the OpenAPI contract.

## Dashboards and alerts

Not applicable. No dashboards or alerts are defined for the service.
