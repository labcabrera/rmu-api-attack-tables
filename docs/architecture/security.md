# Security

This document describes how rmu-api-attack-tables authenticates and authorizes requests and protects sensitive data. It is intended for developers and security reviewers.

## Overview

The service exposes a read-only REST API to the RMU Engine frontends and to rmu-api-tactical. It writes nothing, calls no other API and consumes no events. Every REST operation needs a valid access token except `GET /v1/health`, an operational endpoint outside the contract. Requests pass through `helmet`, a request limit per client IP and, when `RMU_CORS_ORIGINS` is set, CORS for those origins only.

## Inbound authentication

REST requests carry an OAuth 2.0 bearer access token issued by the Keycloak realm of RMU. The service validates its RS256 signature against the JWKS of `RMU_IAM_JWK_URI`, its issuer (`RMU_IAM_ISSUER_URI`), its audience (`RMU_IAM_AUDIENCE`) and its expiry. The keys are cached.

## Authorization

Permissions come from the `groups` claim of the token:

| Who | What it allows |
| --- | --- |
| Any valid token | The lists of tables, the lookups by roll, the body location of each critical roll, the modifiers of an attack table and the spell casting modifiers. |
| `rmu-core-law` | Also the whole tables: an attack table, every severity of a critical type, a fumble table and the spell failure table of a realm. |
| `rmu-admin` | Everything. |
| Service account of another RMU API | What its groups allow, as any other token: everything when it is an administrator. |

A whole table is rulebook content, so it is only returned to who has access to it, and answers 403 otherwise. The check runs in the query handler of each whole table (`shared/domain/services/core-law-access.ts`). The result of a single roll is open to every signed-in user, because resolving a combat needs it.

The contract declares the scopes `read` and `write`, but the service does not check scopes.

## Outbound credentials

Not applicable. The service calls no other API and gets no token of its own. It only reads the public signing keys of Keycloak.

## Secrets management

Not applicable. The service reads no secret.

## Sensitive data

The service stores nothing and reads no personal data beyond the claims of the token of each request, which it does not keep. Error responses carry a stable code and a message, never a stack trace.

The identifiers of the tables in a request are file names. They are limited to lowercase letters, digits and `-` (letters, digits and `-` for a critical type), and the realm and spell type to fixed lists, so a request cannot name a file outside the tables folders.

The tables are game content of Rolemaster Unified. The whole tables are served only to users with Core Law access.

## API security profile

Frontend-to-backend for the RMU Engine frontends, which sign in with Authorization Code and PKCE, and backend-to-backend for the calls of rmu-api-tactical. No exceptions are recorded.
