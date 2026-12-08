import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useToast, type TableSort } from '@global-components';
import { useDebounced } from '@hooks/useDebounced';
import { tenantQueryKey } from '@utils/query-keys';
import { apiRequest, retryServerErrors } from '@services/api-client';
import { parcelErrorKey } from '../errors';
import {
	parcelPath,
	type DispatchDriver,
	type ParcelDetails,
	type ParcelFormOptions,
	type ParcelList,
	type ParcelListParams,
	type ParcelQueue,
	type ParcelSortKey,
	type ParcelTracking,
} from '../api';

function listPath(params: ParcelListParams) {
	const search = new URLSearchParams({
		queue: params.queue,
		sort: params.sort,
		direction: params.direction,
		page: String(params.page),
		pageSize: String(params.pageSize),
	});
	if (params.search) search.set('search', params.search);
	return `parcels?${search}`;
}

export function useParcels() {
	const [search, setSearchValue] = useState('');
	const [queue, setQueueValue] = useState<ParcelQueue>('all');
	const [sort, setSortValue] = useState<TableSort | null>(null);
	const [page, setPage] = useState(1);
	const [pageSize, setPageSizeValue] = useState(10);
	const debouncedSearch = useDebounced(search);
	const params: ParcelListParams = {
		// Trimmed here, so "abc" and "abc " share one cached answer.
		search: debouncedSearch.trim(),
		queue,
		sort: (sort?.key as ParcelSortKey | undefined) ?? 'createdAt',
		direction: sort?.direction ?? 'desc',
		page,
		pageSize,
	};
	const query = useQuery({
		queryKey: tenantQueryKey('parcels', 'list', params),
		queryFn: () => apiRequest<ParcelList>(listPath(params)),
		placeholderData: keepPreviousData,
	});

	// One toast per failed load: errorUpdatedAt changes only when a new failure arrives.
	const { t } = useTranslation('parcels');
	const { toast } = useToast();
	const { error, errorUpdatedAt } = query;
	useEffect(() => {
		if (error)
			toast({
				variant: 'error',
				title: t('common.loadFailed'),
				description: t(parcelErrorKey(error)),
			});
	}, [error, errorUpdatedAt, toast, t]);

	const firstPage =
		<T>(set: (value: T) => void) =>
		(value: T) => {
			set(value);
			setPage(1);
		};

	return {
		parcels: query.data?.items ?? [],
		total: query.data?.total ?? 0,
		counts: query.data?.counts,
		isPending: query.isPending,
		search,
		setSearch: firstPage(setSearchValue),
		queue,
		setQueue: firstPage(setQueueValue),
		sort,
		setSort: firstPage(setSortValue),
		page,
		setPage,
		pageSize,
		setPageSize: firstPage(setPageSizeValue),
	};
}

// Only the 50 oldest. AssignDriverPage loads the parcel its link names separately, so that one is never missing.
export function useAssignableParcels() {
	const params: ParcelListParams = {
		search: '',
		queue: 'assignable',
		sort: 'createdAt',
		direction: 'asc',
		page: 1,
		pageSize: 50,
	};
	const { data, isPending } = useQuery({
		queryKey: tenantQueryKey('parcels', 'list', params),
		queryFn: () => apiRequest<ParcelList>(listPath(params)),
	});
	return { assignable: data?.items ?? [], isAssignablePending: isPending };
}

// isLoading rather than isPending, so with `enabled: false` isParcelPending is false instead of stuck true.
export function useParcelDetails(parcelId: string, enabled = true) {
	const { data, isLoading, refetch } = useQuery({
		queryKey: tenantQueryKey('parcels', 'details', parcelId),
		queryFn: () => apiRequest<ParcelDetails>(parcelPath(parcelId)),
		enabled,
	});
	const refreshParcel = useCallback(async () => {
		await refetch({ cancelRefetch: false, throwOnError: true });
	}, [refetch]);
	return { parcel: data, isParcelPending: isLoading, refreshParcel };
}

// Under the parcels key, so an assignment refreshes the run counts. Needs parcels.dispatch: pass `enabled: false`
// without it, and isDriversPending is then false.
export function useDispatchDrivers(enabled = true) {
	const { data, isLoading } = useQuery({
		queryKey: tenantQueryKey('parcels', 'dispatch-drivers'),
		queryFn: () => apiRequest<DispatchDriver[]>('parcels/dispatch-drivers'),
		enabled,
	});
	return { dispatchDrivers: data ?? [], isDriversPending: isLoading };
}

export function useParcelFormOptions() {
	const { data, isPending } = useQuery({
		queryKey: tenantQueryKey('parcels', 'form-options'),
		queryFn: () => apiRequest<ParcelFormOptions>('parcels/form-options'),
	});
	return { options: data, isOptionsPending: isPending };
}

// Public and across companies, so not under the tenant key. Waybill numbers are upper case, so "trc-…" and "TRC-…"
// share one cached answer.
export function useParcelTracking(trackingNumber: string | undefined) {
	const number = trackingNumber?.trim().toUpperCase() ?? '';
	const { data, error, isLoading, refetch } = useQuery({
		queryKey: ['tracking', number],
		queryFn: () => apiRequest<ParcelTracking>(`tracking/${encodeURIComponent(number)}`),
		enabled: number !== '',
		retry: retryServerErrors,
	});
	return {
		tracked: data,
		trackingError: error,
		isTrackingPending: isLoading,
		refetchTracking: refetch,
	};
}
