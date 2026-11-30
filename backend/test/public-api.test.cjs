const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ConflictException, Module, NotFoundException } = require('@nestjs/common');
const request = require('supertest');
const { hashPassword } = require('../dist/modules/users/password');
const { AUDIT_RESOURCES } = require('../dist/modules/audit/audit-resources');
const { AuditModule } = require('../dist/modules/audit');
const { ParcelsService } = require('../dist/modules/parcels');
const { ClientsService } = require('../dist/modules/clients');
const { DriversService } = require('../dist/modules/drivers');
const { AssetsService } = require('../dist/modules/assets');
const { ApiKeysController } = require('../dist/modules/public-api/api-keys.controller');
const { PublicApiController } = require('../dist/modules/public-api/public-api.controller');
const { ApiKeysRepository } = require('../dist/modules/public-api/api-keys.repository');
const { ApiKeysService, hashApiKey } = require('../dist/modules/public-api/api-keys.service');
const { ApiKeyGuard } = require('../dist/modules/public-api/api-key.guard');
const { PublicApiRateLimitGuard } = require('../dist/modules/public-api/public-api-rate-limit.guard');
const { PublicApiKeys1794009600000 } = require('../dist/database/migrations/1794009600000-PublicApiKeys');
const { createAuthApp, createFakeStore, as, tokenFor, PASSWORD } = require('./helpers/auth-app.cjs');

process.env.NODE_ENV = 'test';

function createFakeApiKeysRepo() {
  let seq = 1;
  const rows = [];
  const orgActive = new Map([['1', true], ['2', true]]);

  const toView = (row) => {
    const status = row.revokedAt ? 'revoked' : (row.expiresAt && row.expiresAt.getTime() <= Date.now() ? 'expired' : 'active');
    return {
      id: row.id,
      name: row.name,
      keyPrefix: row.keyPrefix,
      scopes: [...row.scopes],
      rateLimitPerMinute: row.rateLimitPerMinute,
      status,
      createdBy: { userId: row.createdByUserId, username: row.createdByUsername, displayName: null },
      lastUsedAt: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
      expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
      revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    };
  };

  return {
    rows,
    orgActive,
    list: async (organizationId) => rows.filter((r) => r.organizationId === organizationId).map(toView),
    create: async (values, audit) => {
      const row = {
        id: String(seq++),
        organizationId: values.organizationId,
        createdByUserId: values.createdByUserId,
        createdByUsername: values.createdByUserId === '10' ? 'meridian_admin' : 'harbor_admin',
        name: values.name,
        keyPrefix: values.keyPrefix,
        keyHash: values.keyHash,
        scopes: [...values.scopes],
        rateLimitPerMinute: values.rateLimitPerMinute,
        expiresAt: values.expiresAt,
        lastUsedAt: null,
        revokedAt: null,
        createdAt: new Date(),
      };
      rows.unshift(row);
      const view = toView(row);
      await audit({}, view);
      return view;
    },
    revoke: async (organizationId, id, audit) => {
      const row = rows.find((r) => r.id === id && r.organizationId === organizationId);
      if (!row) return 'not_found';
      if (row.revokedAt) return 'already_revoked';
      const before = toView(row);
      row.revokedAt = new Date();
      const after = toView(row);
      await audit({}, before, after);
      return 'revoked';
    },
    findByHash: async (keyHash) => {
      const row = rows.find((r) => r.keyHash === keyHash);
      if (!row) return null;
      return {
        id: row.id,
        organizationId: row.organizationId,
        organizationActive: orgActive.get(row.organizationId) ?? true,
        createdByUserId: row.createdByUserId,
        name: row.name,
        keyPrefix: row.keyPrefix,
        scopes: [...row.scopes],
        rateLimitPerMinute: row.rateLimitPerMinute,
        expiresAt: row.expiresAt,
        revokedAt: row.revokedAt,
      };
    },
    touchLastUsed: async (id) => {
      const row = rows.find((r) => r.id === id);
      if (row) row.lastUsedAt = new Date();
    },
  };
}

function createFakeDomainServices() {
  const parcels = new Map([
    ['101', { id: '101', organizationId: '1', trackingNumber: 'TRC-MERIDIAN01', status: 'pickup_scheduled', recipientName: 'Nadia' }],
    ['102', { id: '102', organizationId: '1', trackingNumber: 'TRC-MERIDIAN02', status: 'picked_up', recipientName: 'Sami' }],
    ['201', { id: '201', organizationId: '2', trackingNumber: 'TRC-HARBOR01', status: 'pickup_scheduled', recipientName: 'Karim' }],
  ]);
  const clients = new Map([
    ['51', { id: '51', organizationId: '1', clientCode: 'MRD-01', businessName: 'Cedar Books' }],
    ['61', { id: '61', organizationId: '2', clientCode: 'HBR-01', businessName: 'Harbor Goods' }],
  ]);
  const calls = [];
  let parcelSeq = 300;
  let clientSeq = 70;

  return {
    calls,
    parcelsService: {
      list: async (tenant, query) => {
        calls.push({ service: 'parcels.list', tenant, query });
        const items = [...parcels.values()].filter((p) => p.organizationId === tenant.organizationId);
        return { items, total: items.length, page: query.page, pageSize: query.pageSize, counts: { all: items.length } };
      },
      get: async (tenant, id) => {
        calls.push({ service: 'parcels.get', tenant, id });
        const found = parcels.get(id);
        if (!found || found.organizationId !== tenant.organizationId) throw new NotFoundException({ message: 'Not found', code: 'PARCEL_NOT_FOUND' });
        return { ...found, events: [] };
      },
      create: async (actor, body) => {
        calls.push({ service: 'parcels.create', actor, body });
        const id = String(parcelSeq++);
        const created = { id, organizationId: actor.tenant.organizationId, trackingNumber: `TRC-NEW${id}`, status: 'pickup_scheduled', ...body };
        parcels.set(id, created);
        return created;
      },
      move: async (actor, id, body) => {
        calls.push({ service: 'parcels.move', actor, id, body });
        const found = parcels.get(id);
        if (!found || found.organizationId !== actor.tenant.organizationId) throw new NotFoundException({ message: 'Not found', code: 'PARCEL_NOT_FOUND' });
        found.status = body.status;
        return found;
      },
      cancelScheduled: async (actor, id) => {
        calls.push({ service: 'parcels.cancelScheduled', actor, id });
        const found = parcels.get(id);
        if (!found || found.organizationId !== actor.tenant.organizationId) throw new NotFoundException({ message: 'Not found', code: 'PARCEL_NOT_FOUND' });
        if (found.status !== 'pickup_scheduled') throw new ConflictException({ message: 'Cannot cancel', code: 'PARCEL_CANNOT_CANCEL' });
        parcels.delete(id);
      },
    },
    clientsService: {
      list: async (tenant, query) => {
        calls.push({ service: 'clients.list', tenant, query });
        const items = [...clients.values()].filter((c) => c.organizationId === tenant.organizationId);
        return { items, total: items.length, page: query.page, pageSize: query.pageSize, counts: { active: items.length } };
      },
      get: async (tenant, id) => {
        calls.push({ service: 'clients.get', tenant, id });
        const found = clients.get(id);
        if (!found || found.organizationId !== tenant.organizationId) throw new NotFoundException({ message: 'Not found', code: 'CLIENT_NOT_FOUND' });
        return found;
      },
      create: async (actor, body) => {
        calls.push({ service: 'clients.create', actor, body });
        const id = String(clientSeq++);
        const created = { id, organizationId: actor.tenant.organizationId, ...body };
        clients.set(id, created);
        return created;
      },
      update: async (actor, id, body) => {
        calls.push({ service: 'clients.update', actor, id, body });
        const found = clients.get(id);
        if (!found || found.organizationId !== actor.tenant.organizationId) throw new NotFoundException({ message: 'Not found', code: 'CLIENT_NOT_FOUND' });
        Object.assign(found, body);
        return found;
      },
    },
    driversService: {
      list: async (tenant, query) => {
        calls.push({ service: 'drivers.list', tenant, query });
        const items = tenant.organizationId === '1'
          ? [{ id: '401', employeeCode: 'DRV-01', firstName: 'Samir', lastName: 'Farah', dispatchStatus: 'available' }]
          : [];
        return { items, total: items.length, page: query.page, pageSize: query.pageSize, counts: { all: items.length } };
      },
    },
    assetsService: {
      list: async (tenant, query) => {
        calls.push({ service: 'assets.list', tenant, query });
        const items = tenant.organizationId === '1'
          ? [{ id: '501', assetTag: 'VAN-01', assetName: 'Sprinter', category: 'van', currentCondition: 'good' }]
          : [];
        return { items, total: items.length, page: query.page, pageSize: query.pageSize, counts: { all: items.length } };
      },
    },
  };
}

async function setupPublicApiApp(t) {
  const passwordHash = await hashPassword(PASSWORD);
  const store = createFakeStore();
  const repo = createFakeApiKeysRepo();
  const domains = createFakeDomainServices();

  store.rolePermissions.set('1', new Set(['admin.manage_users', 'admin.manage_roles', 'admin.audit_logs']));
  store.rolePermissions.set('2', new Set(['parcels.view', 'clients.view']));

  store.users.push(
    { id: '10', username: 'meridian_admin', email: 'lina@meridian.test', passwordHash, isActive: true },
    { id: '11', username: 'meridian_disp', email: 'dana@meridian.test', passwordHash, isActive: true },
    { id: '20', username: 'harbor_admin', email: 'karim@harbor.test', passwordHash, isActive: true },
  );
  store.memberships.push(
    { organizationId: '1', userId: '10', roleId: '1', isActive: true },
    { organizationId: '1', userId: '11', roleId: '2', isActive: true },
    { organizationId: '2', userId: '20', roleId: '1', isActive: true },
  );

  class TestPublicApiModule {}
  Module({
    imports: [AuditModule],
    controllers: [ApiKeysController, PublicApiController],
    providers: [
      { provide: ApiKeysRepository, useValue: repo },
      { provide: ParcelsService, useValue: domains.parcelsService },
      { provide: ClientsService, useValue: domains.clientsService },
      { provide: DriversService, useValue: domains.driversService },
      { provide: AssetsService, useValue: domains.assetsService },
      ApiKeysService,
      ApiKeyGuard,
      PublicApiRateLimitGuard,
    ],
  })(TestPublicApiModule);

  const harness = await createAuthApp(t, store, { imports: [TestPublicApiModule] });
  return { ...harness, repo, domains };
}

test('api_key is registered in AUDIT_RESOURCES without denied secret field names', () => {
  assert.equal(AUDIT_RESOURCES.api_key.category, 'security');
  assert.equal(AUDIT_RESOURCES.api_key.viewPermission, 'admin.manage_users');
  assert.ok('keyPrefix' in AUDIT_RESOURCES.api_key.fields);
  assert.ok(!('keyHash' in AUDIT_RESOURCES.api_key.fields));
  assert.ok(!('apiKey' in AUDIT_RESOURCES.api_key.fields));
});

test('PublicApiKeys migration creates and drops api_keys cleanly', async () => {
  const queries = [];
  const runner = { query: async (sql) => { queries.push(sql); } };
  const migration = new PublicApiKeys1794009600000();
  await migration.up(runner);
  assert.match(queries[0], /CREATE TABLE IF NOT EXISTS api_keys/i);
  assert.match(queries[0], /key_hash CHAR\(64\) NOT NULL/i);
  assert.match(queries[0], /rate_limit_per_minute INT UNSIGNED NOT NULL DEFAULT 60/i);
  await migration.down(runner);
  assert.match(queries[1], /DROP TABLE IF EXISTS api_keys/i);
});

test('Public API discovery and OpenAPI 3.1.0 spec are publicly accessible with rate-limit headers', async (t) => {
  const { server } = await setupPublicApiApp(t);
  const info = await request(server).get('/api/v1').expect(200);
  assert.equal(info.body.name, 'Transcend Public API');
  assert.equal(info.body.openApiUrl, '/api/v1/openapi.json');
  assert.ok(info.headers['x-ratelimit-limit']);
  assert.ok(info.headers['x-ratelimit-remaining']);
  assert.ok(info.headers['x-ratelimit-reset']);

  const spec = await request(server).get('/api/v1/openapi.json').expect(200);
  assert.equal(spec.body.openapi, '3.1.0');
  assert.ok(spec.body.components.securitySchemes.ApiKeyHeader);
  assert.ok(spec.body.components.securitySchemes.ApiKeyAuth);
  assert.ok(spec.body.paths['/parcels'].get);
  assert.ok(spec.body.paths['/parcels'].post);
  assert.ok(spec.body.paths['/parcels/{parcelId}'].delete);
  assert.ok(spec.body.paths['/parcels/{parcelId}/status'].patch);
  assert.ok(spec.body.paths['/clients'].get);
  assert.ok(spec.body.paths['/clients'].post);
  assert.ok(spec.body.paths['/clients/{clientId}'].put);
  assert.ok(spec.body.paths['/clients/{clientId}'].patch);
  assert.ok(spec.body.paths['/drivers'].get);
  assert.ok(spec.body.paths['/assets'].get);
});

test('API key management is Tenant Admin only, hashes keys, returns raw key once, and revokes keys', async (t) => {
  const { server, store, repo } = await setupPublicApiApp(t);
  const adminToken = await tokenFor(server, 'meridian_admin');
  const dispToken = await tokenFor(server, 'meridian_disp');

  await as(request(server).get('/api/api-keys'), dispToken, '1').expect(403);
  await as(request(server).post('/api/api-keys'), dispToken, '1')
    .send({ name: 'Unauthorized', scopes: ['parcels:read'] })
    .expect(403);

  const created = await as(request(server).post('/api/api-keys'), adminToken, '1')
    .send({ name: 'Storefront Sync', scopes: ['parcels:read', 'parcels:write'], rateLimitPerMinute: 30, expiresInDays: 90 })
    .expect(201);

  assert.match(created.body.key, /^trc_live_[a-f0-9]{48}$/);
  assert.equal(created.body.apiKey.name, 'Storefront Sync');
  assert.equal(created.body.apiKey.rateLimitPerMinute, 30);
  assert.equal(created.body.apiKey.status, 'active');
  assert.equal(repo.rows[0].keyHash, hashApiKey(created.body.key));
  assert.ok(store.auditEntries.some((entry) => entry.action === 'create' && entry.resourceType === 'api_key'));

  const listed = await as(request(server).get('/api/api-keys'), adminToken, '1').expect(200);
  assert.equal(listed.body.length, 1);
  assert.equal(listed.body[0].key, undefined);
  assert.equal(listed.body[0].keyHash, undefined);

  // Another tenant cannot see or revoke Org 1's API key.
  const harborToken = await tokenFor(server, 'harbor_admin');
  const harborList = await as(request(server).get('/api/api-keys'), harborToken, '2').expect(200);
  assert.equal(harborList.body.length, 0);
  await as(request(server).delete(`/api/api-keys/${created.body.apiKey.id}`), harborToken, '2').expect(404);

  await as(request(server).delete(`/api/api-keys/${created.body.apiKey.id}`), adminToken, '1').expect(204);
  const afterRevoke = await request(server)
    .get('/api/v1/parcels')
    .set('X-API-Key', created.body.key)
    .expect(401);
  assert.equal(afterRevoke.body.code, 'API_KEY_REVOKED');
});

test('Public API enforces API key auth, scopes, tenant isolation, synthetic roleId 0, and CRUD operations', async (t) => {
  const { server, repo, domains } = await setupPublicApiApp(t);
  const adminToken = await tokenFor(server, 'meridian_admin');

  // Missing and malformed keys
  const missing = await request(server).get('/api/v1/parcels').expect(401);
  assert.equal(missing.body.code, 'API_KEY_REQUIRED');

  const invalid = await request(server).get('/api/v1/parcels').set('X-API-Key', 'not-a-real-key').expect(401);
  assert.equal(invalid.body.code, 'API_KEY_INVALID');

  // Create read-only key for Org 1
  const roRes = await as(request(server).post('/api/api-keys'), adminToken, '1')
    .send({ name: 'Read Only', scopes: ['parcels:read', 'clients:read', 'drivers:read', 'assets:read'] })
    .expect(201);
  const roKey = roRes.body.key;

  // Works with both X-API-Key and Authorization: ApiKey
  const listParcels = await request(server).get('/api/v1/parcels').set('X-API-Key', roKey).expect(200);
  assert.equal(listParcels.body.total, 2);
  assert.equal(domains.calls.at(-1).tenant.organizationId, '1');
  assert.equal(domains.calls.at(-1).tenant.roleId, '0');

  const listClients = await request(server).get('/api/v1/clients').set('Authorization', `ApiKey ${roKey}`).expect(200);
  assert.equal(listClients.body.total, 1);

  await request(server).get('/api/v1/drivers').set('X-API-Key', roKey).expect(200);
  await request(server).get('/api/v1/assets').set('X-API-Key', roKey).expect(200);

  // Cross-tenant parcel access returns 404
  await request(server).get('/api/v1/parcels/201').set('X-API-Key', roKey).expect(404);

  // Scope enforcement blocks write on read-only key
  const forbiddenWrite = await request(server)
    .post('/api/v1/parcels')
    .set('X-API-Key', roKey)
    .send({
      clientId: '51',
      recipientName: 'Nadia Haddad',
      recipientPhone: '+962791234567',
      deliveryAddress: '42 Rainbow St',
      deliveryCityZone: 'Central',
      weightKg: '1.50',
      deliveryFee: '4.50',
      codAmount: '20.00',
    })
    .expect(403);
  assert.equal(forbiddenWrite.body.code, 'API_KEY_INSUFFICIENT_SCOPE');

  // Create full write key for Org 1
  const rwRes = await as(request(server).post('/api/api-keys'), adminToken, '1')
    .send({ name: 'Full Integration', scopes: ['parcels:read', 'parcels:write', 'clients:read', 'clients:write'] })
    .expect(201);
  const rwKey = rwRes.body.key;

  // POST /api/v1/parcels
  const newParcel = await request(server)
    .post('/api/v1/parcels')
    .set('X-API-Key', rwKey)
    .send({
      clientId: '51',
      recipientName: 'Nadia Haddad',
      recipientPhone: '+962791234567',
      deliveryAddress: '42 Rainbow St',
      deliveryCityZone: 'Central',
      weightKg: '1.50',
      deliveryFee: '4.50',
      codAmount: '20.00',
    })
    .expect(201);
  assert.equal(newParcel.body.status, 'pickup_scheduled');

  // PATCH /api/v1/parcels/:parcelId/status
  const moved = await request(server)
    .patch(`/api/v1/parcels/${newParcel.body.id}/status`)
    .set('X-API-Key', rwKey)
    .send({ status: 'picked_up', notes: 'Collected via API' })
    .expect(200);
  assert.equal(moved.body.status, 'picked_up');

  // DELETE /api/v1/parcels/:parcelId: fails 409 once picked up, succeeds 204 when pickup_scheduled
  const cannotCancel = await request(server)
    .delete(`/api/v1/parcels/${newParcel.body.id}`)
    .set('X-API-Key', rwKey)
    .expect(409);
  assert.equal(cannotCancel.body.code, 'PARCEL_CANNOT_CANCEL');

  await request(server).delete('/api/v1/parcels/101').set('X-API-Key', rwKey).expect(204);

  // POST & PATCH /api/v1/clients
  const newClient = await request(server)
    .post('/api/v1/clients')
    .set('X-API-Key', rwKey)
    .send({
      clientCode: 'API-MRD-09',
      businessName: 'Olive Press',
      contactPersonName: 'Rami',
      mobile1: '+962790001122',
      email: 'ops@olivepress.example',
      billingAddress: '10 Main St',
      defaultPickupAddress: 'Warehouse 2',
    })
    .expect(201);
  assert.equal(newClient.body.clientCode, 'API-MRD-09');

  const putClient = await request(server)
    .put(`/api/v1/clients/${newClient.body.id}`)
    .set('X-API-Key', rwKey)
    .send({ contactPersonName: 'Rami Replaced' })
    .expect(200);
  assert.equal(putClient.body.contactPersonName, 'Rami Replaced');

  const updatedClient = await request(server)
    .patch(`/api/v1/clients/${newClient.body.id}`)
    .set('X-API-Key', rwKey)
    .send({ contactPersonName: 'Rami Updated' })
    .expect(200);
  assert.equal(updatedClient.body.contactPersonName, 'Rami Updated');

  // Expired key returns 401 API_KEY_EXPIRED
  repo.rows[0].expiresAt = new Date(Date.now() - 1000);
  const expired = await request(server).get('/api/v1/parcels').set('X-API-Key', rwKey).expect(401);
  assert.equal(expired.body.code, 'API_KEY_EXPIRED');

  // Suspended organization returns 403 ORGANIZATION_INACTIVE
  repo.rows[0].expiresAt = null;
  repo.orgActive.set('1', false);
  const inactiveOrg = await request(server).get('/api/v1/parcels').set('X-API-Key', rwKey).expect(403);
  assert.equal(inactiveOrg.body.code, 'ORGANIZATION_INACTIVE');
});

test('Public API enforces per-key rate limiting with standard headers and 429 Retry-After', async (t) => {
  const { server } = await setupPublicApiApp(t);
  const adminToken = await tokenFor(server, 'meridian_admin');

  const res = await as(request(server).post('/api/api-keys'), adminToken, '1')
    .send({ name: 'Tight Limit', scopes: ['parcels:read'], rateLimitPerMinute: 10 })
    .expect(201);
  const apiKey = res.body.key;

  for (let i = 1; i <= 10; i++) {
    const r = await request(server).get('/api/v1/parcels').set('X-API-Key', apiKey).expect(200);
    assert.equal(r.headers['x-ratelimit-limit'], '10');
    assert.equal(r.headers['x-ratelimit-remaining'], String(10 - i));
    assert.ok(Number(r.headers['x-ratelimit-reset']) > Math.floor(Date.now() / 1000) - 5);
  }

  const blocked = await request(server).get('/api/v1/parcels').set('X-API-Key', apiKey).expect(429);
  assert.equal(blocked.body.code, 'API_RATE_LIMIT_EXCEEDED');
  assert.equal(blocked.headers['x-ratelimit-remaining'], '0');
  assert.ok(Number(blocked.headers['retry-after']) >= 1);
});

test('failed key authentication is throttled by IP before further database lookups and recovers next minute', async (t) => {
  const { server, repo } = await setupPublicApiApp(t);
  let lookups = 0;
  const findByHash = repo.findByHash;
  repo.findByHash = async (...args) => { lookups++; return findByHash(...args); };
  const invalid = `trc_live_${'0'.repeat(48)}`;
  for (let i = 0; i < 60; i++) {
    const attempt = request(server).get('/api/v1/parcels');
    if (i % 2 === 0) attempt.set('X-API-Key', invalid);
    await attempt.expect(401);
  }
  assert.equal(lookups, 30);
  const refused = await request(server).get('/api/v1/parcels').set('X-API-Key', invalid).expect(429);
  assert.equal(refused.body.code, 'API_RATE_LIMIT_EXCEEDED');
  assert.ok(Number(refused.headers['retry-after']) >= 1);
  assert.equal(lookups, 30, 'the blocked attempt must not hit the repository');
  await request(server).get('/api/v1/parcels').set('X-Forwarded-For', '198.51.100.12').set('X-API-Key', invalid).expect(401);
  assert.equal(lookups, 31);
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 60_001 });
  await request(server).get('/api/v1/parcels').set('X-API-Key', invalid).expect(401);
  assert.equal(lookups, 32);
});

test('scope refusals consume the key budget without capping healthy keys at the IP failure limit', async (t) => {
  const { server } = await setupPublicApiApp(t);
  const token = await tokenFor(server, 'meridian_admin');
  const restricted = (await as(request(server).post('/api/api-keys'), token, '1')
    .send({ name: 'Client only', scopes: ['clients:read'], rateLimitPerMinute: 10 }).expect(201)).body.key;
  for (let i = 1; i <= 10; i++) {
    const refused = await request(server).get('/api/v1/parcels').set('X-API-Key', restricted).expect(403);
    assert.equal(refused.body.code, 'API_KEY_INSUFFICIENT_SCOPE');
    assert.equal(refused.headers['x-ratelimit-remaining'], String(10 - i));
  }
  await request(server).get('/api/v1/parcels').set('X-API-Key', restricted).expect(429);
  const healthy = (await as(request(server).post('/api/api-keys'), token, '1')
    .send({ name: 'Healthy', scopes: ['parcels:read'], rateLimitPerMinute: 120 }).expect(201)).body.key;
  for (let i = 0; i < 61; i++) await request(server).get('/api/v1/parcels').set('X-API-Key', healthy).expect(200);
});
