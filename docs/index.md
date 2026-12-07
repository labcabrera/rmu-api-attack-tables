# RMU Attack Tables API

Internal documentation of rmu-api-attack-tables, the REST API that serves the attack, critical, fumble and spell casting tables of RMU Engine, by roll or whole. It covers how the service is built, configured, secured, tested and deployed. The quick start is in the repository `README.md`, and the contract of the API is `apis/provided/rmu-api-attack-tables-v1.yaml`.

The service has no database, exchanges no events and calls no other API, so there are no persistence, messaging or integrations pages. Where the tables come from is described in [Architecture](architecture/architecture.md).

## Architecture

- [Architecture](architecture/architecture.md)
- [Configuration](architecture/configuration.md)

## Security

- [Security](architecture/security.md)

## Observability

- [Observability](architecture/observability.md)

## Quality and delivery

- [Testing](development/testing.md)
- [Deployment](deployment/deployment.md)
