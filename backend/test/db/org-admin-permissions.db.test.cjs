const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const { createTestDatabase } = require('./test-database.cjs');
const { OrgAdminAllPermissions1793923200000 } = require('../../dist/database/migrations/1793923200000-OrgAdminAllPermissions');

let database;
before(async () => { database = await createTestDatabase(); });
after(() => database?.destroy());

const grants = () => database.query(`SELECT r.code AS role, p.code AS permission, rp.scope
  FROM role_permissions rp JOIN roles r ON r.id = rp.role_id JOIN permissions p ON p.id = rp.permission_id
  ORDER BY r.code, p.code`);

test('org-admin grants upgrade to all, repeat safely and restore pre-existing grants/scopes on rollback', async () => {
  const migration = new OrgAdminAllPermissions1793923200000();
  const runner = database.createQueryRunner();
  await runner.connect();
  try {
    const fresh = await grants();
    assert.equal(fresh.filter((grant) => grant.role === 'org_admin').length, 31);
    assert.ok(fresh.filter((grant) => grant.role === 'org_admin').every((grant) => grant.scope === 'all'));
    assert.equal(fresh.filter((grant) => grant.role === 'platform_admin').length, 0);
    await migration.down(runner);
    assert.deepEqual((await grants()).filter((grant) => grant.role === 'org_admin').map((grant) => grant.permission),
      ['admin.audit_logs', 'admin.manage_roles', 'admin.manage_users', 'contacts.manage_own']);
    for (const [permission, scope] of [['clients.view', 'all'], ['parcels.view', 'assigned_only']]) {
      await database.query(`INSERT INTO role_permissions (role_id, permission_id, scope)
        SELECT r.id, p.id, ? FROM roles r JOIN permissions p ON p.code = ? WHERE r.code = 'org_admin'`, [scope, permission]);
    }
    const original = await grants();
    await migration.up(runner);
    const upgraded = await grants();
    const admin = upgraded.filter((grant) => grant.role === 'org_admin');
    assert.equal(admin.length, 31);
    assert.ok(admin.every((grant) => grant.scope === 'all'));
    assert.deepEqual(upgraded.filter((grant) => grant.role !== 'org_admin'), original.filter((grant) => grant.role !== 'org_admin'));
    await migration.up(runner);
    assert.deepEqual(await grants(), upgraded);
    await migration.down(runner);
    assert.deepEqual(await grants(), original);
  } finally { await runner.release(); }
});
