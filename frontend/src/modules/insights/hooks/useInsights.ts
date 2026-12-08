import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@services/api-client';
import { tenantQueryKey } from '@utils/query-keys';
import { isForbidden, type ActivityInsights, type InsightsRange } from '../api';

export function useInsights(range: InsightsRange) {
	return useQuery({
		queryKey: tenantQueryKey('insights', range),
		queryFn: () => apiRequest<ActivityInsights>(`activity-insights?range=${range}`),
		placeholderData: keepPreviousData,
		// Every read is audited, so don't reload just because the window got focus back.
		refetchOnWindowFocus: false,
		// A refusal won't change on retry.
		retry: (failures, error) => !isForbidden(error) && failures < 3,
	});
}
