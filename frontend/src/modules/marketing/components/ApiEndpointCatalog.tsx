import { useTranslation } from 'react-i18next';
import {
	PUBLIC_API_ENDPOINTS,
	PUBLIC_API_TAGS,
	type ApiEndpointDoc,
} from '../constants/api-docs-catalog';
import { ApiMethodBadge } from './ApiMethodBadge';

export function ApiEndpointCatalog({
	selectedId,
	onSelect,
}: {
	selectedId: string;
	onSelect: (endpoint: ApiEndpointDoc) => void;
}) {
	const { t } = useTranslation('marketing');

	return (
		<nav aria-label={t('apiDocs.endpointNavLabel')} className="flex flex-col gap-6">
			{PUBLIC_API_TAGS.map((tag) => {
				const group = PUBLIC_API_ENDPOINTS.filter((item) => item.tag === tag);
				return (
					<div key={tag} className="flex flex-col gap-1.5">
						<h2 className="text-xs font-semibold tracking-wider text-[var(--color-slate)] uppercase">
							{t(`apiDocs.tags.${tag}`)}
						</h2>
						<ul className="flex flex-col gap-1" role="list">
							{group.map((item) => {
								const active = item.id === selectedId;
								return (
									<li key={item.id}>
										<button
											type="button"
											aria-current={active ? 'true' : undefined}
											onClick={() => onSelect(item)}
											className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-start text-sm transition-colors ${
												active
													? 'border-[var(--color-ink)] bg-base-100 font-medium'
													: 'border-transparent hover:border-base-300 hover:bg-base-100/70'
											}`}
										>
											<ApiMethodBadge method={item.method} size="xs" />
											<span
												dir="ltr"
												className="min-w-0 flex-1 truncate font-mono text-xs"
											>
												{item.path.replace('/api/v1', '') || '/'}
											</span>
										</button>
									</li>
								);
							})}
						</ul>
					</div>
				);
			})}
		</nav>
	);
}

