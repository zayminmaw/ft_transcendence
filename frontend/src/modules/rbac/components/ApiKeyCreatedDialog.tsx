import { useTranslation } from 'react-i18next';
import { Button, CodeBlock, Dialog } from '@global-components';
import type { CreateApiKeyResponse } from '../api';

// Displays the raw API key once immediately after creation. Never stored in state after close.
export function ApiKeyCreatedDialog({
	created,
	company,
	onClose,
}: {
	created: CreateApiKeyResponse;
	company: string;
	onClose: () => void;
}) {
	const { t } = useTranslation('rbac');
	const curlExample = `curl -k -H "X-API-Key: ${created.key}" "${window.location.origin}/api/v1/parcels"`;

	return (
		<Dialog
			open
			onClose={onClose}
			title={t('apiKeys.createdTitle')}
			description={t('apiKeys.createdDescription', {
				name: created.apiKey.name,
				company,
			})}
			actions={<Button onClick={onClose}>{t('manage.close')}</Button>}
		>
			<div className="flex flex-col gap-4">
				<p role="alert" className="alert alert-warning alert-soft text-xs">
					{t('apiKeys.oneTimeWarning')}
				</p>
				<CodeBlock
					inline
					label={t('apiKeys.secretLabel')}
					code={created.key}
					copyLabel={t('manage.copy')}
					copiedLabel={t('manage.copied')}
				/>
				<CodeBlock
					label={t('apiKeys.quickTestLabel')}
					code={curlExample}
					copyLabel={t('manage.copy')}
					copiedLabel={t('manage.copied')}
				/>
			</div>
		</Dialog>
	);
}
