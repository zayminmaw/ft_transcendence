import { useQuery } from '@tanstack/react-query';
import { tenantQueryKey } from '@utils/query-keys';
import { apiRequest } from '@services/api-client';
import type { Invoice } from '../api';

// Under 'clients' like the list, so a payout (which can mark invoices paid) refreshes it.
export function useInvoice(invoiceId: string) {
	const query = useQuery({
		queryKey: tenantQueryKey('clients', 'invoice', invoiceId),
		queryFn: () => apiRequest<Invoice>(`billing/invoices/${encodeURIComponent(invoiceId)}`),
	});
	return {
		invoice: query.data,
		isPending: query.isPending,
		invoiceError: query.error,
		isFetching: query.isFetching,
		retryInvoice: query.refetch,
	};
}
