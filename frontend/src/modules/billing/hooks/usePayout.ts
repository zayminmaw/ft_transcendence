import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tenantQueryKey } from '@utils/query-keys';
import { apiRequest } from '@services/api-client';
import type { Payout, PayoutValues } from '../api';

// Every client query is refreshed, also after a refusal: the balance may have moved on in the meantime.
export function usePayout() {
	const queryClient = useQueryClient();
	const payout = useMutation({
		// A company switch while POST is in flight must not redirect its cache refresh.
		onMutate: () => ({ clientsKey: tenantQueryKey('clients') }),
		mutationFn: (values: PayoutValues) =>
			apiRequest<Payout>('billing/payouts', { method: 'POST', body: JSON.stringify(values) }),
		onSettled: (_data, _error, _values, context) =>
			context && queryClient.invalidateQueries({ queryKey: context.clientsKey }),
	});

	return {
		payMerchant: payout.mutate,
		isPaying: payout.isPending,
		payError: payout.error,
		resetPay: payout.reset,
	};
}
