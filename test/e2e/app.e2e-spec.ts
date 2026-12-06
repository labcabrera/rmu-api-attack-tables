import request from 'supertest';
import { buildOpenApiDocument } from '../../src/bootstrap/openapi.js';
import { AUDIENCE, ISSUER } from './support/jwks.js';
import { type E2eApp, startApp, USERS } from './support/app.js';

// What every endpoint shares: health, authentication against the local JWKS, the OpenAPI document and the HTTP
// headers. The tables are in tables.e2e-spec.ts; the request limit and CORS origins in http.e2e-spec.ts.
type Operation = { operationId?: string; tags?: string[]; summary?: string; description?: string; security?: unknown };

describe('AppModule (e2e)', () => {
  let e2e: E2eApp;

  beforeAll(async () => {
    e2e = await startApp();
  });

  afterAll(async () => {
    await e2e?.stop();
  });

  it('GET /v1/health is up without a token', async () => {
    const res = await request(e2e.server).get('/v1/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok' });
  });

  it('accepts a valid token without any group', async () => {
    await request(e2e.server).get('/v1/attack-tables').set('Authorization', e2e.auth('noRole')).expect(200);
  });

  it.each([
    ['no token', undefined],
    ['a malformed token', 'Bearer not-a-jwt'],
    ['an expired token', { exp: Math.floor(Date.now() / 1000) - 60 }],
    ['a token from another issuer', { iss: `${ISSUER}-other` }],
    ['a token for another audience', { aud: `${AUDIENCE}-other` }],
  ])('rejects %s with 401', async (_, token) => {
    const call = request(e2e.server).get('/v1/attack-tables/broadsword/5/100');
    if (typeof token === 'string') call.set('Authorization', token);
    else if (token) call.set('Authorization', `Bearer ${e2e.jwks.token({ ...USERS.user, ...token })}`);
    const res = await call.expect(401);
    expect(res.body).toMatchObject({ statusCode: 401, error: 'UnauthorizedException', path: '/v1/attack-tables/broadsword/5/100' });
  });

  it.each([
    '/v1/attack-tables',
    '/v1/critical-tables',
    '/v1/critical-tables/P',
    '/v1/critical-tables/locations',
    '/v1/fumble-tables/bows/10',
    '/v1/spellcasting-tables/modifiers',
    '/v1/spell-failure-tables',
  ])('%s needs a token', async path => {
    await request(e2e.server).get(path).expect(401);
  });

  it('documents every operation with a unique operationId, one declared tag, a description and security', () => {
    const document = buildOpenApiDocument(e2e.app, { uri: 'http://localhost/sso', realm: 'rmu' });
    const tags = (document.tags ?? []).map(tag => tag.name);
    const operations = Object.values(document.paths).flatMap(methods =>
      Object.values(methods as Record<string, Operation>).filter(operation => typeof operation === 'object' && 'responses' in operation),
    );
    const ids = operations.map(operation => operation.operationId);
    expect(ids).toHaveLength(15);
    expect(ids.every(id => typeof id === 'string' && /^[a-z][a-zA-Z0-9]*$/.test(id))).toBe(true);
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
    for (const operation of operations) {
      expect(operation.tags).toHaveLength(1);
      expect(tags).toContain(operation.tags?.[0]);
      expect(operation.summary).toBeTruthy();
      expect(operation.description).toBeTruthy();
      expect(operation.security).toEqual([{ oauth2: [], 'access-token': [] }]);
    }
  });

  // Operational endpoints for the platform: they are served, and left out of the contract.
  it('leaves the health check and the info endpoint out of the contract', () => {
    const document = buildOpenApiDocument(e2e.app, { uri: 'http://localhost/sso', realm: 'rmu' });
    expect(document.openapi).toBe('3.1.0');
    expect(document.info.contact).toEqual({ name: expect.any(String) as string, url: expect.any(String) as string });
    expect(document.paths['/v1/health']).toBeUndefined();
    expect(document.paths['/v1/info']).toBeUndefined();
    expect(Object.keys(document.paths).every(path => path.startsWith('/v1/'))).toBe(true);
  });

  it('answers with the helmet security headers and no CORS headers', async () => {
    const res = await request(e2e.server).get('/v1/health').set('Origin', 'http://evil.test').expect(200);
    expect(res.headers).toMatchObject({ 'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN' });
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('answers an unknown route, and the old root, with 404 in the error format', async () => {
    const res = await request(e2e.server).get('/v1/unknown').set('Authorization', e2e.auth('admin')).expect(404);
    expect(res.body).toMatchObject({ statusCode: 404, code: 'not-found', path: '/v1/unknown' });
    await request(e2e.server).get('/').expect(404);
  });
});
