import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
	API_ERROR_CODES_DOC,
	API_SCOPES_DOC,
	PUBLIC_API_ENDPOINTS,
	type ApiEndpointDoc,
	type HttpMethod,
} from './api-docs-catalog';

const METHOD_BADGE: Record<HttpMethod, string> = {
	GET: 'bg-sky-100 text-sky-900',
	POST: 'bg-emerald-100 text-emerald-900',
	PATCH: 'bg-amber-100 text-amber-900',
	DELETE: 'bg-rose-100 text-rose-900',
};

const TAGS: ApiEndpointDoc['tag'][] = ['Discovery', 'Parcels', 'Clients', 'Drivers', 'Assets'];

type LiveResult = {
	status: number;
	durationMs: number;
	rateLimit: {
		limit: string | null;
		remaining: string | null;
		reset: string | null;
		retryAfter: string | null;
	};
	body: string;
};

function buildRequestUrl(endpoint: ApiEndpointDoc, pathParamValue: string, query: string): string {
	let resolved = endpoint.path;
	if (endpoint.defaultPathParam) {
		resolved = resolved.replace(
			`:${endpoint.defaultPathParam.name}`,
			encodeURIComponent(pathParamValue.trim() || endpoint.defaultPathParam.value),
		);
	}
	const trimmedQuery = query.trim().replace(/^\?/, '');
	return trimmedQuery ? `${resolved}?${trimmedQuery}` : resolved;
}

function buildCurlCommand(
	origin: string,
	endpoint: ApiEndpointDoc,
	urlPath: string,
	apiKey: string,
	bodyText: string,
): string {
	const lines = [`curl -k -i -X ${endpoint.method} "${origin}${urlPath}"`];
	if (endpoint.scope) {
		lines.push(`  -H "X-API-Key: ${apiKey.trim() || 'trc_live_your_api_key'}"`);
	}
	if (endpoint.method === 'POST' || endpoint.method === 'PATCH') {
		lines.push('  -H "Content-Type: application/json"');
		lines.push(`  -d '${bodyText.replace(/'/g, "'\\''")}'`);
	}
	return lines.join(' \\\n');
}

async function sendLiveRequest(
	url: string,
	method: HttpMethod,
	headers: Record<string, string>,
	body: string | undefined,
): Promise<LiveResult> {
	const startedAt = performance.now();
	const response = await fetch(url, { method, headers, body });
	const durationMs = Math.round(performance.now() - startedAt);
	const raw = await response.text();
	let formatted = raw;
	if (raw) {
		try {
			formatted = JSON.stringify(JSON.parse(raw), null, 2);
		} catch {
			formatted = raw;
		}
	} else if (response.status === 204) {
		formatted = '(204 No Content)';
	}
	return {
		status: response.status,
		durationMs,
		rateLimit: {
			limit: response.headers.get('x-ratelimit-limit'),
			remaining: response.headers.get('x-ratelimit-remaining'),
			reset: response.headers.get('x-ratelimit-reset'),
			retryAfter: response.headers.get('retry-after'),
		},
		body: formatted,
	};
}

export function ApiDocsPage() {
	const { t } = useTranslation('marketing');
	const [selectedId, setSelectedId] = useState<string>(PUBLIC_API_ENDPOINTS[2].id);
	const endpoint =
		PUBLIC_API_ENDPOINTS.find((item) => item.id === selectedId) ?? PUBLIC_API_ENDPOINTS[0];

	const [apiKey, setApiKey] = useState('');
	const [pathParam, setPathParam] = useState(endpoint.defaultPathParam?.value ?? '');
	const [query, setQuery] = useState(endpoint.defaultQuery ?? '');
	const [bodyText, setBodyText] = useState(endpoint.defaultBody ?? '');
	const [sending, setSending] = useState(false);
	const [liveResult, setLiveResult] = useState<LiveResult | null>(null);
	const [requestError, setRequestError] = useState<string | null>(null);

	const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
	const [copyAnnouncement, setCopyAnnouncement] = useState('');
	const lastAnnouncement = useRef('');
	const copyTimer = useRef<number | null>(null);

	const apiKeyId = useId();
	const pathParamId = useId();
	const queryId = useId();
	const bodyId = useId();

	useEffect(() => {
		document.title = t('apiDocs.pageTitle');
	}, [t]);

	useEffect(
		() => () => {
			if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
		},
		[],
	);

	const selectEndpoint = (next: ApiEndpointDoc) => {
		setSelectedId(next.id);
		setPathParam(next.defaultPathParam?.value ?? '');
		setQuery(next.defaultQuery ?? '');
		setBodyText(next.defaultBody ?? '');
		setLiveResult(null);
		setRequestError(null);
	};

	const origin = typeof window !== 'undefined' ? window.location.origin : 'https://localhost';
	const requestUrl = buildRequestUrl(endpoint, pathParam, query);
	const curlCommand = buildCurlCommand(origin, endpoint, requestUrl, apiKey, bodyText);

	const handleCopyCurl = async () => {
		if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
		try {
			await navigator.clipboard.writeText(curlCommand);
			setCopyState('copied');
			const base = t('apiDocs.copied');
			const next = base === lastAnnouncement.current ? `${base}\u00A0` : base;
			lastAnnouncement.current = next;
			setCopyAnnouncement(next);
		} catch {
			setCopyState('failed');
			const base = t('apiDocs.copyFailed');
			const next = base === lastAnnouncement.current ? `${base}\u00A0` : base;
			lastAnnouncement.current = next;
			setCopyAnnouncement(next);
		}
		copyTimer.current = window.setTimeout(() => {
			setCopyState('idle');
			setCopyAnnouncement('');
		}, 2000);
	};

	const handleSend = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setRequestError(null);
		setLiveResult(null);

		const headers: Record<string, string> = { Accept: 'application/json' };
		if (endpoint.scope && apiKey.trim()) {
			headers['X-API-Key'] = apiKey.trim();
		}
		let payload: string | undefined;
		if (endpoint.method === 'POST' || endpoint.method === 'PATCH') {
			try {
				JSON.parse(bodyText);
			} catch {
				setRequestError(t('apiDocs.console.invalidJson'));
				return;
			}
			headers['Content-Type'] = 'application/json';
			payload = bodyText;
		}

		setSending(true);
		try {
			setLiveResult(await sendLiveRequest(requestUrl, endpoint.method, headers, payload));
		} catch {
			setRequestError(t('apiDocs.console.networkError'));
		} finally {
			setSending(false);
		}
	};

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
					<nav
						aria-label={t('apiDocs.endpointNavLabel')}
						className="flex flex-col gap-6 lg:col-span-4"
					>
						{TAGS.map((tag) => {
							const group = PUBLIC_API_ENDPOINTS.filter((item) => item.tag === tag);
							return (
								<div key={tag} className="flex flex-col gap-1.5">
									<h2 className="text-xs font-semibold tracking-wider text-[var(--color-slate)] uppercase">
										{t(`apiDocs.tags.${tag}`)}
									</h2>
									<ul className="flex flex-col gap-1" role="list">
										{group.map((item) => {
											const active = item.id === endpoint.id;
											return (
												<li key={item.id}>
													<button
														type="button"
														aria-current={active ? 'true' : undefined}
														onClick={() => selectEndpoint(item)}
														className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-start text-sm transition-colors ${
															active
																? 'border-[var(--color-ink)] bg-base-100 font-medium'
																: 'border-transparent hover:border-base-300 hover:bg-base-100/70'
														}`}
													>
														<span
															dir="ltr"
															className={`w-14 shrink-0 rounded-md px-1.5 py-0.5 text-center font-mono text-[11px] font-semibold ${METHOD_BADGE[item.method]}`}
														>
															{item.method}
														</span>
														<span
															dir="ltr"
															className="min-w-0 flex-1 truncate font-mono text-xs"
														>
															{item.path.replace('/api/v1', '') ||
																'/'}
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

					<div className="flex flex-col gap-6 lg:col-span-8">
						<article className="flex flex-col gap-5 rounded-2xl border border-base-300 bg-base-100 p-6">
							<div className="flex flex-wrap items-center gap-2.5">
								<span
									dir="ltr"
									className={`rounded-md px-2 py-1 font-mono text-xs font-semibold ${METHOD_BADGE[endpoint.method]}`}
								>
									{endpoint.method}
								</span>
								<code dir="ltr" className="font-mono text-sm font-semibold">
									{endpoint.path}
								</code>
								{endpoint.scope ? (
									<span
										dir="ltr"
										className="badge badge-soft badge-sm ms-auto font-mono"
									>
										{endpoint.scope}
									</span>
								) : (
									<span className="badge badge-soft badge-sm ms-auto">
										{t('apiDocs.publicBadge')}
									</span>
								)}
							</div>
							<p className="text-sm text-[var(--color-charcoal)]">
								{t(endpoint.summaryKey as never)}
							</p>

							<div className="flex flex-col gap-2">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<h3 className="text-xs font-semibold text-[var(--color-slate)] uppercase">
										{t('apiDocs.curlExample')}
									</h3>
									<div className="flex items-center gap-2">
										<span
											role="status"
											className="text-xs text-[var(--color-slate)]"
										>
											{copyAnnouncement}
										</span>
										<button
											type="button"
											className="btn btn-ghost btn-xs min-h-7 min-w-14 bg-base-200"
											onClick={() => void handleCopyCurl()}
										>
											{copyState === 'copied'
												? t('apiDocs.copied')
												: t('apiDocs.copyCurl')}
										</button>
									</div>
								</div>
								<pre
									dir="ltr"
									tabIndex={0}
									className="overflow-x-auto rounded-2xl bg-[var(--color-graphite)] p-4 font-mono text-xs leading-relaxed text-white"
								>
									<code>{curlCommand}</code>
								</pre>
							</div>
						</article>

						<article className="flex flex-col gap-4 rounded-2xl border border-base-300 bg-base-100 p-6">
							<div>
								<h3 className="text-base font-semibold">
									{t('apiDocs.console.title')}
								</h3>
								<p className="mt-1 text-xs text-[var(--color-slate)]">
									{t('apiDocs.console.subtitle')}
								</p>
							</div>

							<form
								className="flex flex-col gap-4"
								onSubmit={(e) => void handleSend(e)}
							>
								{endpoint.scope && (
									<div>
										<label
											htmlFor={apiKeyId}
											className="mb-1.5 block text-xs font-medium"
										>
											{t('apiDocs.console.apiKeyLabel')}
										</label>
										<input
											id={apiKeyId}
											type="password"
											dir="ltr"
											autoComplete="off"
											spellCheck={false}
											value={apiKey}
											onChange={(e) => setApiKey(e.target.value)}
											placeholder="trc_live_..."
											className="input input-sm w-full font-mono text-xs"
										/>
									</div>
								)}

								<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
									{endpoint.defaultPathParam && (
										<div>
											<label
												htmlFor={pathParamId}
												className="mb-1.5 block text-xs font-medium"
											>
												{endpoint.defaultPathParam.name}
											</label>
											<input
												id={pathParamId}
												type="text"
												dir="ltr"
												value={pathParam}
												onChange={(e) => setPathParam(e.target.value)}
												className="input input-sm w-full font-mono text-xs"
											/>
										</div>
									)}
									{endpoint.method === 'GET' &&
										endpoint.defaultQuery !== undefined && (
											<div
												className={
													endpoint.defaultPathParam ? '' : 'sm:col-span-2'
												}
											>
												<label
													htmlFor={queryId}
													className="mb-1.5 block text-xs font-medium"
												>
													{t('apiDocs.console.queryLabel')}
												</label>
												<input
													id={queryId}
													type="text"
													dir="ltr"
													value={query}
													onChange={(e) => setQuery(e.target.value)}
													className="input input-sm w-full font-mono text-xs"
												/>
											</div>
										)}
								</div>

								{(endpoint.method === 'POST' || endpoint.method === 'PATCH') && (
									<div>
										<label
											htmlFor={bodyId}
											className="mb-1.5 block text-xs font-medium"
										>
											{t('apiDocs.console.bodyLabel')}
										</label>
										<textarea
											id={bodyId}
											dir="ltr"
											rows={8}
											spellCheck={false}
											value={bodyText}
											onChange={(e) => setBodyText(e.target.value)}
											className="textarea w-full font-mono text-xs leading-relaxed"
										/>
									</div>
								)}

								{requestError && (
									<p
										role="alert"
										className="alert alert-error alert-soft text-xs"
									>
										{requestError}
									</p>
								)}

								<div className="flex flex-wrap items-center gap-3">
									<button
										type="submit"
										className="btn btn-primary btn-sm rounded-xl"
										disabled={sending}
									>
										{sending && (
											<span
												className="loading loading-spinner loading-xs"
												aria-hidden="true"
											/>
										)}
										{sending
											? t('apiDocs.console.sending')
											: t('apiDocs.console.sendButton')}
									</button>
									<code
										dir="ltr"
										className="font-mono text-xs text-[var(--color-slate)]"
									>
										{endpoint.method} {requestUrl}
									</code>
								</div>
							</form>

							{liveResult && (
								<div className="flex flex-col gap-2 border-t border-base-300 pt-4">
									<div className="flex flex-wrap items-center gap-2 text-xs">
										<span
											className={`badge badge-sm font-mono ${
												liveResult.status >= 200 && liveResult.status < 300
													? 'badge-success'
													: 'badge-error'
											}`}
										>
											HTTP {liveResult.status}
										</span>
										<span className="tabular-nums text-[var(--color-slate)]">
											{liveResult.durationMs} ms
										</span>
										{liveResult.rateLimit.limit && (
											<span
												dir="ltr"
												className="ms-auto font-mono text-[11px] text-[var(--color-slate)]"
											>
												Rate limit: {liveResult.rateLimit.remaining ?? '?'}/
												{liveResult.rateLimit.limit}
												{liveResult.rateLimit.retryAfter
													? ` · Retry-After: ${liveResult.rateLimit.retryAfter}s`
													: ''}
											</span>
										)}
									</div>
									<pre
										dir="ltr"
										tabIndex={0}
										className="max-h-96 overflow-auto rounded-2xl bg-[var(--color-graphite)] p-4 font-mono text-xs leading-relaxed text-white"
									>
										<code>{liveResult.body}</code>
									</pre>
								</div>
							)}
						</article>
					</div>
				</div>
			</section>

			<section className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-12 md:px-10 lg:grid-cols-2">
				<div className="flex flex-col gap-3">
					<h2 className="text-xl font-semibold">{t('apiDocs.scopesTitle')}</h2>
					<div className="overflow-x-auto rounded-2xl border border-base-300">
						<table className="table table-sm">
							<caption className="sr-only">{t('apiDocs.scopesTitle')}</caption>
							<thead>
								<tr>
									<th scope="col">{t('apiDocs.scopeCol')}</th>
									<th scope="col">{t('apiDocs.descriptionCol')}</th>
								</tr>
							</thead>
							<tbody>
								{API_SCOPES_DOC.map((item) => (
									<tr key={item.scope}>
										<td>
											<code
												dir="ltr"
												className="font-mono text-xs font-medium"
											>
												{item.scope}
											</code>
										</td>
										<td className="text-xs text-[var(--color-charcoal)]">
											{t(item.key as never)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>

				<div className="flex flex-col gap-3">
					<h2 className="text-xl font-semibold">{t('apiDocs.errorsTitle')}</h2>
					<div className="overflow-x-auto rounded-2xl border border-base-300">
						<table className="table table-sm">
							<caption className="sr-only">{t('apiDocs.errorsTitle')}</caption>
							<thead>
								<tr>
									<th scope="col">{t('apiDocs.statusCol')}</th>
									<th scope="col">{t('apiDocs.codeCol')}</th>
									<th scope="col">{t('apiDocs.descriptionCol')}</th>
								</tr>
							</thead>
							<tbody>
								{API_ERROR_CODES_DOC.map((item) => (
									<tr key={item.code}>
										<td className="font-mono text-xs tabular-nums">
											{item.status}
										</td>
										<td>
											<code dir="ltr" className="font-mono text-xs">
												{item.code}
											</code>
										</td>
										<td className="text-xs text-[var(--color-charcoal)]">
											{t(item.key as never)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>
			</section>
		</div>
	);
}
