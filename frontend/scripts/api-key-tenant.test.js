import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MutationObserver, QueryClient } from '@tanstack/react-query';
import { loadTypeScript } from './load-typescript-for-test.js';

for (const operation of ['create', 'revoke']) {
	for (const lostResponse of [false, true]) {
		test(`API key ${operation} ${lostResponse ? 'lost response' : 'success'} refreshes its original company after switching`, async (t) => {
			const client = new QueryClient();
			t.after(() => client.clear());
			let company = 'A';
			const key = (...parts) => ['tenant', 'user', company, ...parts];
			const a = key('api-keys');
			client.setQueryData(a, []);
			company = 'B';
			const b = key('api-keys');
			client.setQueryData(b, []);
			company = 'A';
			let finish, started;
			const requestStarted = new Promise((resolve) => {
				started = resolve;
			});
			const response = new Promise((resolve) => {
				finish = resolve;
			});
			const mutate = async () => {
				started();
				await response;
				if (lostResponse) throw new Error('Response lost after commit');
				return operation === 'create' ? { key: 'one-time-disposable-key' } : undefined;
			};
			const hooks = loadTypeScript(new URL('../src/modules/rbac/hooks.ts', import.meta.url), {
				'@tanstack/react-query': {
					useQueryClient: () => client,
					useMutation: (options) =>
						new MutationObserver(client, options).getCurrentResult(),
				},
				'@services/api-client': {},
				'@utils/query-keys': { tenantQueryKey: key },
				'./api': { createApiKey: mutate, revokeApiKey: mutate },
			});
			const mutation =
				operation === 'create' ? hooks.useCreateApiKey() : hooks.useRevokeApiKey();
			const action = mutation.mutate(
				operation === 'create' ? { name: 'Integration', scopes: ['parcels:read'] } : '7',
			);
			await requestStarted;
			company = 'B';
			finish();
			if (lostResponse) await assert.rejects(action, /Response lost/);
			else await action;
			assert.equal(client.getQueryState(a).isInvalidated, true);
			assert.equal(client.getQueryState(b).isInvalidated, false);
		});
	}
}
