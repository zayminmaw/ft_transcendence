import { useTranslation } from 'react-i18next';
import { CodeBlock } from '@global-components';
import type { ApiEndpointDoc } from '../constants/api-docs-catalog';
import { ApiMethodBadge } from './ApiMethodBadge';

export function ApiEndpointDetails({
	endpoint,
	curlCommand,
}: {
	endpoint: ApiEndpointDoc;
	curlCommand: string;
}) {
	const { t } = useTranslation('marketing');

	return (
		<article className="flex flex-col gap-5 rounded-2xl border border-base-300 bg-base-100 p-6">
			<div className="flex flex-wrap items-center gap-2.5">
				<ApiMethodBadge method={endpoint.method} size="sm" />
				<code dir="ltr" className="font-mono text-sm font-semibold">
					{endpoint.path}
				</code>
				{endpoint.scope ? (
					<span dir="ltr" className="badge badge-soft badge-sm ms-auto font-mono">
						{endpoint.scope}
					</span>
				) : (
					<span className="badge badge-soft badge-sm ms-auto">
						{t('apiDocs.publicBadge')}
					</span>
				)}
			</div>
			<p className="text-sm text-[var(--color-charcoal)]">{t(endpoint.summaryKey)}</p>
			<CodeBlock
				label={t('apiDocs.curlExample')}
				code={curlCommand}
				copyLabel={t('apiDocs.copyCurl')}
				copiedLabel={t('apiDocs.copied')}
			/>
		</article>
	);
}

