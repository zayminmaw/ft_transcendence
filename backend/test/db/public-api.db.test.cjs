const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const { Test } = require('@nestjs/testing');
const request = require('supertest');
const { createTestDatabase } = require('./test-database.cjs');
const { Organization } = require('../../dist/modules/organizations/entities/organization.entity');
const { User } = require('../../dist/modules/users/entities/user.entity');
const { hashPassword } = require('../../dist/modules/users/password');

let database, app, server;
let meridian, harbor, adminToken, otherToken;
const password = 'Review-public-29!';
before(async () => {
  database = await createTestDatabase();
  Object.assign(process.env, {
    NODE_ENV: 'test', DB_NAME: database.options.database,
    JWT_SECRET: 'disposable-public-api-database-test-secret-20261129',
    CORS_ORIGIN: 'http://localhost:5173', STORAGE_DIR: 'D:/ft_transcendence/scratch/pr-merge-2026-11-29/test-storage',
    FORTYTWO_APP_ID: '', FORTYTWO_APP_SECRET: '',
  });
  const { AppModule } = require('../../dist/app.module');
  const { configureApp } = require('../../dist/app.setup');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication({ logger: false });
  configureApp(app, process.env.CORS_ORIGIN);
  await app.init();
  server = app.getHttpServer();
  const [{ id: adminRole }] = await database.query("SELECT id FROM roles WHERE code = 'org_admin'");
  for (const slug of ['api-meridian', 'api-harbor']) {
    const organization = await database.getRepository(Organization).save({ name: slug, slug, contactEmail: `${slug}@api.test` });
    const user = await database.getRepository(User).save({ username: slug, email: `${slug}@api.test`, passwordHash: await hashPassword(password), isActive: true });
    await database.query('INSERT INTO organization_members (organization_id, user_id, role_id, is_active) VALUES (?, ?, ?, TRUE)', [organization.id, user.id, adminRole]);
    const login = await request(server).post('/api/auth/login').set('Origin', process.env.CORS_ORIGIN).send({ login: slug, password }).expect(200);
    if (slug === 'api-meridian') { meridian = organization.id; adminToken = login.body.accessToken; }
    else { harbor = organization.id; otherToken = login.body.accessToken; }
  }
});
after(async () => { await app?.close(); await database?.destroy(); });

const asAdmin = (call, token = adminToken, company = meridian) => call.set('Authorization', `Bearer ${token}`).set('X-Organization-Id', company);
const merchant = (code) => ({ clientCode: code, businessName: 'API merchant', contactPersonName: 'Contact', mobile1: '+962790000001', email: `${code}@api.test`, billingAddress: 'Billing street', defaultPickupAddress: 'Pickup street' });

test('real public API keys protect tenants, redact client financials, persist mutations and audit API source', async () => {
  const created = (await asAdmin(request(server).post('/api/api-keys')).send({ name: 'Integration', scopes: ['clients:read', 'clients:write', 'parcels:read', 'parcels:write', 'drivers:read', 'assets:read'], rateLimitPerMinute: 120 }).expect(201)).body;
  const rawKey = created.key;
  const call = (method, path) => request(server)[method](`/api/v1/${path}`).set('X-API-Key', rawKey);
  const stored = (await database.query('SELECT key_hash, key_prefix FROM api_keys WHERE id = ?', [created.apiKey.id]))[0];
  assert.notEqual(stored.key_hash, rawKey);
  assert.match(stored.key_hash, /^[a-f0-9]{64}$/);
  const client = (await call('post', 'clients').send(merchant('API-LOCAL')).expect(201)).body;
  for (const field of ['currentBalance', 'pendingCodBalance', 'rateProfileTier']) assert.ok(!(field in client));
  const foreign = (await asAdmin(request(server).post('/api/clients'), otherToken, harbor).send(merchant('API-FOREIGN')).expect(201)).body;
  await call('get', `clients/${foreign.id}`).expect(404);
  const clients = (await call('get', 'clients').set('X-Organization-Id', harbor).expect(200)).body;
  assert.deepEqual(clients.items.map((item) => item.id), [client.id]);
  await call('patch', `clients/${client.id}`).send({ businessName: 'Updated API merchant' }).expect(200);
  assert.equal((await database.query('SELECT business_name FROM clients WHERE id = ?', [client.id]))[0].business_name, 'Updated API merchant');
  const parcelBody = { clientId: client.id, recipientName: 'Recipient', recipientPhone: '+962790000002', deliveryAddress: 'Delivery street', deliveryCityZone: 'Amman', weightKg: '1.50', deliveryFee: '4.50', codAmount: '25.00' };
  await call('post', 'parcels').send({ ...parcelBody, clientId: foreign.id }).expect(400);
  const parcel = (await call('post', 'parcels').send(parcelBody).expect(201)).body;
  const detail = (await call('get', `parcels/${parcel.id}`).expect(200)).body;
  assert.equal(detail.canRecordDelivery, false, 'API keys retain the synthetic unprivileged role after org-admin grants expand');
  await call('patch', `parcels/${parcel.id}/status`).send({ status: 'delivered' }).expect(400);
  await call('delete', `parcels/${parcel.id}`).expect(204);
  await call('get', `parcels/${parcel.id}`).expect(404);
  assert.equal(Number((await database.query('SELECT COUNT(*) AS total FROM parcels WHERE id = ?', [parcel.id]))[0].total), 0);
  const picked = (await call('post', 'parcels').send(parcelBody).expect(201)).body;
  await call('patch', `parcels/${picked.id}/status`).send({ status: 'picked_up' }).expect(200);
  const refused = await call('delete', `parcels/${picked.id}`).expect(409);
  assert.equal(refused.body.code, 'PARCEL_CANNOT_CANCEL');
  await call('get', 'drivers').expect(200);
  await call('get', 'assets').expect(200);
  const audits = await database.query("SELECT source FROM audit_logs WHERE resource_type = 'parcel' AND record_id = ? ORDER BY id", [parcel.id]);
  assert.deepEqual(audits.map((row) => row.source), ['api', 'api']);
  const listedKeys = (await asAdmin(request(server).get('/api/api-keys')).expect(200)).body;
  assert.ok(!JSON.stringify(listedKeys).includes(rawKey));
  await asAdmin(request(server).delete(`/api/api-keys/${created.apiKey.id}`), otherToken, harbor).expect(404);
  await asAdmin(request(server).delete(`/api/api-keys/${created.apiKey.id}`)).expect(204);
  const revoked = await call('get', 'parcels').expect(401);
  assert.equal(revoked.body.code, 'API_KEY_REVOKED');
});
