import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tenantQueryKey } from '@utils/query-keys';
import { apiRequest } from '@services/api-client';
import { driverPath, type DispatchStatus, type Driver, type DriverValues } from '../api';

// Every change invalidates all driver queries, so the list, the details and the choices all refresh.
export function useDriverMutations() {
	const queryClient = useQueryClient();
	const refreshDrivers = () =>
		queryClient.invalidateQueries({ queryKey: tenantQueryKey('drivers') });

	const create = useMutation({
		mutationFn: (values: DriverValues) =>
			apiRequest<Driver>('drivers', { method: 'POST', body: JSON.stringify(values) }),
		onSuccess: refreshDrivers,
	});
	const update = useMutation({
		mutationFn: ({ driverId, values }: { driverId: string; values: DriverValues }) =>
			apiRequest<Driver>(driverPath(driverId), {
				method: 'PATCH',
				body: JSON.stringify(values),
			}),
		onSuccess: refreshDrivers,
	});
	const setDispatchStatus = useMutation({
		mutationFn: ({ driverId, status }: { driverId: string; status: DispatchStatus }) =>
			apiRequest<Driver>(driverPath(driverId, '/duty-status'), {
				method: 'PATCH',
				body: JSON.stringify({ dispatchStatus: status }),
			}),
		onSettled: refreshDrivers,
	});
	const linkAccount = useMutation({
		mutationFn: ({ driverId, userId }: { driverId: string; userId: string | null }) =>
			apiRequest<Driver>(driverPath(driverId, '/account'), {
				method: 'PUT',
				body: JSON.stringify({ userId }),
			}),
		// Also after a refusal: someone may have linked that account to another driver first.
		onSettled: refreshDrivers,
	});

	return {
		createDriver: create.mutate,
		isCreating: create.isPending,
		createError: create.error,
		updateDriver: update.mutate,
		isUpdating: update.isPending,
		updateError: update.error,
		setDriverDispatchStatus: setDispatchStatus.mutate,
		isSettingStatus: setDispatchStatus.isPending,
		setStatusError: setDispatchStatus.error,
		linkDriverAccount: linkAccount.mutate,
		isLinking: linkAccount.isPending,
		linkError: linkAccount.error,
	};
}
