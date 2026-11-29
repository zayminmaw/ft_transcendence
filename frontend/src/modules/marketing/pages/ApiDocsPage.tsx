import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ApiEndpointCatalog } from '../components/ApiEndpointCatalog';
import { ApiEndpointDetails } from '../components/ApiEndpointDetails';
import { ApiReferenceTables } from '../components/ApiReferenceTables';
import { ApiTryItConsole } from '../components/ApiTryItConsole';
import {
	buildCurlExample,
	buildEndpointUrl,
	PUBLIC_API_ENDPOINTS,
	type ApiEndpointDoc,
} from '../constants/api-docs-catalog';

export function ApiDocsPage() {
	const { t } = useTranslation('marketing');
	const [endpoint, setEndpoint] = useState<ApiEndpointDoc>(PUBLIC_API_ENDPOINTS[2]);
	const [apiKey, setApiKey] = useState('');
	const [draft, setDraft] = useState({
		pathParam: endpoint.defaultPathParam?.value ?? '',
		query: endpoint.defaultQuery ?? '',
		bodyText: endpoint.defaultBody ?? '',
	});

	useEffect(() => {
		document.title = t('apiDocs.pageTitle');
	}, [t]);

	const handleSelect = (next: ApiEndpointDoc) => {
		setEndpoint(next);
		setDraft({
			pathParam: next.defaultPathParam?.value ?? '',
			query: next.defaultQuery ?? '',
			bodyText: next.defaultBody ?? '',
		});
	};

	const origin = typeof window !== 'undefined' ? window.location.origin : 'https://localhost';
	const requestUrl = buildEndpointUrl(endpoint, draft.pathParam, draft.query);
	const curlCommand = buildCurlExample(origin, endpoint, requestUrl, apiKey, draft.bodyText);

	return (
		<div className="bg-base-100 text-base-content">
			<section className="border-b border-base-300">
				<div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-12 md:px-10 md:py-16">
					<div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
						<div className="max-w-2xl">
							<h1 className="text-4xl font-semibold tracking-tight md:text-5xl">
								{t('apiDocs.heading')}
							</h1>
							<p className="mt-4 text-base leading-relaxed text-[var(--color-charcoal)]">
								{t('apiDocs.intro')}
							</p>
						</div>
						<div className="flex flex-wrap items-center gap-3">
							<a
								href="/api/v1/openapi.json"
								target="_blank"
								rel="noreferrer"
								className="btn rounded-xl border-0 bg-[var(--color-volt-lime)] text-[var(--color-ink)] hover:brightness-95"
							>
								{t('apiDocs.openApiButton')}
							</a>
							<Link to="/app" className="btn btn-neutral rounded-xl">
								{t('apiDocs.manageKeysButton')}
							</Link>
						</div>
					</div>
					<div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-base-300 pt-4 text-xs text-[var(--color-slate)]">
						<span>
							{t('apiDocs.baseUrlLabel')}{' '}
							<code dir="ltr" className="font-mono text-base-content">
								{origin}/api/v1
							</code>
						</span>
						<span>
							{t('apiDocs.authHeaderLabel')}{' '}
							<code dir="ltr" className="font-mono text-base-content">
								X-API-Key: trc_live_…
							</code>
						</span>
						<span>{t('apiDocs.rateLimitSummary')}</span>
					</div>
				</div>
			</section>

			<section className="border-b border-base-300 bg-base-200/40">
				<div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-10 md:px-10 lg:grid-cols-12">
					<div className="lg:col-span-4">
						<ApiEndpointCatalog selectedId={endpoint.id} onSelect={handleSelect} />
					</div>
					<div className="flex flex-col gap-6 lg:col-span-8">
						<ApiEndpointDetails endpoint={endpoint} curlCommand={curlCommand} />
						<ApiTryItConsole
							key={endpoint.id}
							endpoint={endpoint}
							apiKey={apiKey}
							onApiKeyChange={setApiKey}
							onDraftChange={setDraft}
						/>
					</div>
				</div>
			</section>

			<ApiReferenceTables />
		</div>
	);
}
