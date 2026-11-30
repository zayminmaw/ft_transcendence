import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ParseKeys } from 'i18next';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Button, CodeBlock, Input, PasswordInput, Textarea } from '@global-components';
import {
	buildEndpointUrl,
	type ApiEndpointDoc,
	type HttpMethod,
} from '../constants/api-docs-catalog';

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

type TryItFormValues = {
	apiKey: string;
	pathParam: string;
	query: string;
	bodyText: string;
};

function createTryItSchema(requiresApiKey: boolean, hasJsonBody: boolean) {
	return z.object({
		apiKey: requiresApiKey
			? z
					.string()
					.trim()
					.min(1, 'apiDocs.console.apiKeyRequired' satisfies ParseKeys<'marketing'>)
			: z.string(),
		pathParam: z.string(),
		query: z.string(),
		bodyText: hasJsonBody
			? z.string().refine((value) => {
					try {
						JSON.parse(value);
						return true;
					} catch {
						return false;
					}
				}, 'apiDocs.console.invalidJson' satisfies ParseKeys<'marketing'>)
			: z.string(),
	});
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

export function ApiTryItConsole({
	endpoint,
	apiKey,
	onApiKeyChange,
	onDraftChange,
}: {
	endpoint: ApiEndpointDoc;
	apiKey: string;
	onApiKeyChange: (value: string) => void;
	onDraftChange: (draft: Omit<TryItFormValues, 'apiKey'>) => void;
}) {
	const { t } = useTranslation('marketing');
	const requiresApiKey = Boolean(endpoint.scope);
	const hasJsonBody =
		endpoint.method === 'POST' || endpoint.method === 'PUT' || endpoint.method === 'PATCH';
	const [liveResult, setLiveResult] = useState<LiveResult | null>(null);
	const [networkError, setNetworkError] = useState<string | null>(null);

	const {
		register,
		control,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<TryItFormValues>({
		resolver: zodResolver(createTryItSchema(requiresApiKey, hasJsonBody)),
		defaultValues: {
			apiKey,
			pathParam: endpoint.defaultPathParam?.value ?? '',
			query: endpoint.defaultQuery ?? '',
			bodyText: endpoint.defaultBody ?? '',
		},
	});

	const pathParamValue = useWatch({ control, name: 'pathParam' });
	const queryValue = useWatch({ control, name: 'query' });
	const bodyTextValue = useWatch({ control, name: 'bodyText' });
	const requestUrl = buildEndpointUrl(endpoint, pathParamValue, queryValue);

	const fieldError = (message?: string) => message && t(message as ParseKeys<'marketing'>);

	const onSubmit = handleSubmit(async (values) => {
		setNetworkError(null);
		setLiveResult(null);
		const headers: Record<string, string> = { Accept: 'application/json' };
		if (requiresApiKey && values.apiKey.trim()) {
			headers['X-API-Key'] = values.apiKey.trim();
		}
		let payload: string | undefined;
		if (hasJsonBody) {
			headers['Content-Type'] = 'application/json';
			payload = values.bodyText;
		}
		try {
			const resolvedUrl = buildEndpointUrl(endpoint, values.pathParam, values.query);
			setLiveResult(await sendLiveRequest(resolvedUrl, endpoint.method, headers, payload));
		} catch {
			setNetworkError(t('apiDocs.console.networkError'));
		}
	});

	const apiKeyReg = register('apiKey');
	const pathParamReg = register('pathParam');
	const queryReg = register('query');
	const bodyReg = register('bodyText');

	return (
		<article className="flex flex-col gap-4 rounded-2xl border border-base-300 bg-base-100 p-6">
			<div>
				<h3 className="text-base font-semibold">{t('apiDocs.console.title')}</h3>
				<p className="mt-1 text-xs text-[var(--color-slate)]">
					{t('apiDocs.console.subtitle')}
				</p>
			</div>

			<form noValidate className="flex flex-col gap-4" onSubmit={onSubmit}>
				{requiresApiKey && (
					<PasswordInput
						label={t('apiDocs.console.apiKeyLabel')}
						required
						autoComplete="off"
						spellCheck={false}
						placeholder="trc_live_..."
						className="grow font-mono text-xs text-base-content"
						error={fieldError(errors.apiKey?.message)}
						{...apiKeyReg}
						onChange={(event) => {
							void apiKeyReg.onChange(event);
							onApiKeyChange(event.target.value);
						}}
					/>
				)}

				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					{endpoint.defaultPathParam && (
						<Input
							label={endpoint.defaultPathParam.name}
							dir="ltr"
							className="font-mono text-xs"
							{...pathParamReg}
							onChange={(event) => {
								void pathParamReg.onChange(event);
								onDraftChange({
									pathParam: event.target.value,
									query: queryValue,
									bodyText: bodyTextValue,
								});
							}}
						/>
					)}
					{endpoint.method === 'GET' && endpoint.defaultQuery !== undefined && (
						<Input
							label={t('apiDocs.console.queryLabel')}
							dir="ltr"
							className="font-mono text-xs"
							containerClassName={endpoint.defaultPathParam ? '' : 'sm:col-span-2'}
							{...queryReg}
							onChange={(event) => {
								void queryReg.onChange(event);
								onDraftChange({
									pathParam: pathParamValue,
									query: event.target.value,
									bodyText: bodyTextValue,
								});
							}}
						/>
					)}
				</div>

				{hasJsonBody && (
					<Textarea
						label={t('apiDocs.console.bodyLabel')}
						dir="ltr"
						rows={8}
						spellCheck={false}
						className="font-mono text-xs leading-relaxed"
						error={fieldError(errors.bodyText?.message)}
						{...bodyReg}
						onChange={(event) => {
							void bodyReg.onChange(event);
							onDraftChange({
								pathParam: pathParamValue,
								query: queryValue,
								bodyText: event.target.value,
							});
						}}
					/>
				)}

				{networkError && (
					<p role="alert" className="alert alert-error alert-soft text-xs">
						{networkError}
					</p>
				)}

				<div className="flex flex-wrap items-center gap-3">
					<Button type="submit" className="btn-sm rounded-xl" disabled={isSubmitting}>
						{isSubmitting && (
							<span
								className="loading loading-spinner loading-xs"
								aria-hidden="true"
							/>
						)}
						{isSubmitting
							? t('apiDocs.console.sending')
							: t('apiDocs.console.sendButton')}
					</Button>
					<code dir="ltr" className="font-mono text-xs text-[var(--color-slate)]">
						{endpoint.method} {requestUrl}
					</code>
				</div>
			</form>

			{liveResult && (
				<div className="flex flex-col gap-3 border-t border-base-300 pt-4">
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
					<CodeBlock code={liveResult.body} copyable maxHeightClassName="max-h-96" />
				</div>
			)}
		</article>
	);
}
