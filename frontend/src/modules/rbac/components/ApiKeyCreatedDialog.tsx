import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog } from '@global-components';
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
	const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
	const [statusMessage, setStatusMessage] = useState('');
	const lastAnnouncement = useRef('');
	const timerRef = useRef<number | null>(null);

	useEffect(
		() => () => {
			if (timerRef.current !== null) window.clearTimeout(timerRef.current);
		},
		[],
	);

	const announce = (state: 'copied' | 'failed') => {
		if (timerRef.current !== null) window.clearTimeout(timerRef.current);
		setCopyState(state);
		const base = state === 'copied' ? t('manage.copied') : t('apiKeys.copyFailed');
		const message = base === lastAnnouncement.current ? `${base}\u00A0` : base;
		lastAnnouncement.current = message;
		setStatusMessage(message);
		timerRef.current = window.setTimeout(() => {
			setCopyState('idle');
			setStatusMessage('');
		}, 2000);
	};

	const copyText = async (text: string) => {
		try {
			await navigator.clipboard.writeText(text);
			announce('copied');
		} catch {
			announce('failed');
		}
	};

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
				<div className="flex flex-col gap-1.5">
					<p className="text-xs font-medium text-[var(--color-slate)]">
						{t('apiKeys.secretLabel')}
					</p>
					<div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--color-graphite)] p-3.5 text-white">
						<code
							dir="ltr"
							className="min-w-0 flex-1 break-all font-mono text-xs select-all"
						>
							{created.key}
						</code>
						<button
							type="button"
							className="btn btn-sm min-h-8 min-w-16 border-0 bg-white text-[var(--color-ink)] hover:bg-base-200"
							onClick={() => void copyText(created.key)}
						>
							{copyState === 'copied' ? t('manage.copied') : t('manage.copy')}
						</button>
					</div>
					<span role="status" className="min-h-4 text-xs text-[var(--color-slate)]">
						{statusMessage}
					</span>
				</div>
				<div className="flex flex-col gap-1.5">
					<p className="text-xs font-medium text-[var(--color-slate)]">
						{t('apiKeys.quickTestLabel')}
					</p>
					<pre
						dir="ltr"
						tabIndex={0}
						className="overflow-x-auto rounded-2xl bg-[var(--color-graphite)] p-3.5 font-mono text-xs text-white"
					>
						<code>{curlExample}</code>
					</pre>
				</div>
			</div>
		</Dialog>
	);
}
