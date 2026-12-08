import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tenantQueryKey } from '@utils/query-keys';
import { apiRequest } from '@services/api-client';
import type { Client, ClientValues } from '../api';

// Every change invalidates all client queries, so the list and the details both refresh.
export function useClientMutations() {
	const queryClient = useQueryClient();
	const refreshClients = () =>
		queryClient.invalidateQueries({ queryKey: tenantQueryKey('clients') });

	const create = useMutation({
		mutationFn: (values: ClientValues) =>
			apiRequest<Client>('clients', { method: 'POST', body: JSON.stringify(values) }),
		onSuccess: refreshClients,
	});
	const update = useMutation({
		mutationFn: ({ clientId, values }: { clientId: string; values: ClientValues }) =>
			apiRequest<Client>(`clients/${encodeURIComponent(clientId)}`, {
				method: 'PATCH',
				body: JSON.stringify(values),
			}),
		onSuccess: refreshClients,
	});
	const setActive = useMutation({
		mutationFn: ({ clientId, active }: { clientId: string; active: boolean }) =>
			apiRequest<Client>(
				`clients/${encodeURIComponent(clientId)}/${active ? 'reactivate' : 'archive'}`,
				{ method: 'POST' },
			),
		// Also after a refusal: someone else may have changed the client first.
		onSettled: refreshClients,
	});

	return {
		createClient: create.mutate,
		isCreating: create.isPending,
		createError: create.error,
		updateClient: update.mutate,
		isUpdating: update.isPending,
		updateError: update.error,
		setClientActive: setActive.mutate,
		isSettingActive: setActive.isPending,
		setActiveError: setActive.error,
		resetSetActive: setActive.reset,
	};
}
