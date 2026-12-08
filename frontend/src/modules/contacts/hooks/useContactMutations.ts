import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tenantQueryKey } from '@utils/query-keys';
import { addContact, removeContact } from '../api';

// Both lists reload after every add or remove, and after a refusal too, since that means the page was out of date.
// The key is captured in onMutate, so an answer that arrives after a company switch or logout reloads the company and
// account it was sent for, never the current one.
function useReloadContacts() {
	const queryClient = useQueryClient();
	return {
		onMutate: () => ({ queryKey: tenantQueryKey('contacts') }),
		onSettled: (
			_data: unknown,
			_error: unknown,
			_variables: unknown,
			context: { queryKey: readonly unknown[] } | undefined,
		) => {
			if (context) void queryClient.invalidateQueries({ queryKey: context.queryKey });
		},
	};
}

export function useAddContact() {
	return useMutation({ mutationFn: addContact, ...useReloadContacts() });
}

export function useRemoveContact() {
	return useMutation({ mutationFn: removeContact, ...useReloadContacts() });
}
