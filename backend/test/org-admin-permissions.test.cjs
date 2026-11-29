const { test } = require('node:test');
const assert = require('node:assert/strict');
const { OrgAdminAllPermissions1793923200000 } = require('../dist/database/migrations/1793923200000-OrgAdminAllPermissions');

for (const method of ['up', 'down']) {
  test(`org-admin migration ${method} rolls back its data changes on failure`, async () => {
    const calls = [];
    const runner = {
      startTransaction: async () => calls.push('begin'),
      commitTransaction: async () => calls.push('commit'),
      rollbackTransaction: async () => calls.push('rollback'),
      query: async (sql) => {
        if (sql.includes('CREATE TABLE')) { calls.push('create snapshot'); return; }
        throw new Error('simulated SQL failure');
      },
    };
    const migration = new OrgAdminAllPermissions1793923200000();
    assert.equal(migration.transaction, false, 'DDL stays outside the explicit data transaction');
    await assert.rejects(migration[method](runner), /simulated SQL failure/);
    assert.deepEqual(calls, method === 'up' ? ['create snapshot', 'begin', 'rollback'] : ['begin', 'rollback']);
  });
}
