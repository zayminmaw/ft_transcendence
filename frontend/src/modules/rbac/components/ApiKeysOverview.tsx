import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Button, Dialog, Table, useToast } from '@global-components';
import type { TableColumn } from '@global-components';
import { InspectChangesButton } from '@modules/audit';
import { useCan } from '@modules/auth';
import { formatDate, formatNumber } from '@utils/format';
import type { ApiKeyItem, ApiKeyStatus, CreateApiKeyResponse } from '../api';
import { useApiKeys, useRevokeApiKey } from '../hooks';
import { ApiKeyCreatedDialog } from './ApiKeyCreatedDialog';
import { CreateApiKeyDialog } from './CreateApiKeyDialog';

const STATUS_BADGE: Record<ApiKeyStatus, string> = {
	active: 'badge-success',
	expired: 'badge-ghost',
	revoked: 'badge-warning',
};

export function ApiKeysOverview({ company }: { company: string }) {
	const { t, i18n } = useTranslation('rbac');
	const can = useCan();
	const { toast } = useToast();
	const keys = useApiKeys();
	const revoke = useRevokeApiKey();
	const [createOpen, setCreateOpen] = useState(false);
	const [created, setCreated] = useState<CreateApiKeyResponse | null>(null);
	const [revoking, setRevoking] = useState<ApiKeyItem | null>(null);

	if (!can('admin.manage_users')) {
		return (
			<p role="alert" className="alert alert-soft text-sm">
				{t('apiKeys.noAccess')}
			</p>
		);
	}

	if (keys.isPending) {
		return <span className="loading loading-spinner" aria-label={t('apiKeys.loading')} />;
	}
	if (keys.isError) {
		return (
			<div role="alert" className="alert alert-error alert-soft flex flex-wrap text-sm">
				{t('apiKeys.loadFailed')}
				<Button className="btn-sm" onClick={() => void keys.refetch()}>
					{t('page.retry')}
				</Button>
			</div>
		);
	}

	const columns: TableColumn<ApiKeyItem>[] = [
		{
			key: 'name',
			header: t('apiKeys.columns.name'),
			cell: (item) => (
				<div>
					<p className="font-medium">{item.name}</p>
					<p className="font-mono text-xs text-[var(--color-slate)]">
						<span dir="ltr">{item.keyPrefix}…</span>
					</p>
				</div>
			),
		},
		{
			key: 'scopes',
			header: t('apiKeys.columns.scopes'),
			cell: (item) => (
				<div className="flex flex-wrap gap-1">
					{item.scopes.map((scope) => (
						<span key={scope} dir="ltr" className="badge badge-soft badge-xs font-mono">
							{scope}
						</span>
					))}
				</div>
			),
		},
		{
			key: 'rateLimit',
			header: t('apiKeys.columns.rateLimit'),
			cell: (item) => (
				<span className="tabular-nums">
					{t('apiKeys.rateLimitShort', {
						n: formatNumber(item.rateLimitPerMinute, i18n.language),
					})}
				</span>
			),
		},
		{
			key: 'status',
			header: t('table.status'),
			cell: (item) => (
				<span className={`badge badge-soft badge-sm ${STATUS_BADGE[item.status]}`}>
					{t(`apiKeys.status.${item.status}`)}
				</span>
			),
		},
		{
			key: 'lastUsed',
			header: t('apiKeys.columns.lastUsed'),
			cell: (item) =>
				item.lastUsedAt
					? formatDate(new Date(item.lastUsedAt), i18n.language, { dateStyle: 'medium' })
					: t('table.never'),
		},
		{
			key: 'action',
			header: t('table.action'),
			cell: (item) => (
				<div className="flex flex-wrap items-center gap-1">
					<InspectChangesButton
						resourceType="api_key"
						recordId={item.id}
						title={item.name}
					/>
					{item.status === 'active' && (
						<button
							type="button"
							className="btn btn-ghost btn-sm text-error"
							aria-label={t('apiKeys.revokeNamed', { name: item.name })}
							onClick={() => setRevoking(item)}
						>
							{t('apiKeys.revoke')}
						</button>
					)}
				</div>
			),
		},
	];

	const confirmRevoke = () => {
		if (!revoking) return;
		revoke.mutate(revoking.id, {
			onSuccess: () => {
				toast({ variant: 'success', title: t('apiKeys.revokedToast') });
				setRevoking(null);
			},
			onError: () => {
				toast({ variant: 'error', title: t('errors.unknown') });
				setRevoking(null);
			},
		});
	};

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-base-300 bg-base-100 p-4">
				<div className="min-w-0">
					<p className="text-sm font-medium">{t('apiKeys.bannerTitle')}</p>
					<p className="mt-0.5 text-xs text-[var(--color-slate)]">
						{t('apiKeys.bannerDescription')}
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<Link
						to="/api-docs"
						className="btn btn-sm rounded-xl border-0 bg-[var(--color-volt-lime)] text-[var(--color-ink)] hover:brightness-95"
					>
						{t('apiKeys.openDocs')}
					</Link>
					<Button className="btn-sm" onClick={() => setCreateOpen(true)}>
						{t('apiKeys.createButton')}
					</Button>
				</div>
			</div>

			<Table
				caption={t('apiKeys.title')}
				columns={columns}
				rows={keys.data}
				getRowKey={(item) => item.id}
				emptyMessage={t('apiKeys.empty')}
			/>

			{createOpen && (
				<CreateApiKeyDialog
					company={company}
					onCreated={(result) => {
						setCreateOpen(false);
						setCreated(result);
					}}
					onClose={() => setCreateOpen(false)}
				/>
			)}

			{created && (
				<ApiKeyCreatedDialog
					created={created}
					company={company}
					onClose={() => setCreated(null)}
				/>
			)}

			{revoking && (
				<Dialog
					open
					onClose={() => setRevoking(null)}
					title={t('apiKeys.revokeTitle')}
					description={t('apiKeys.revokeConfirm', { name: revoking.name })}
					actions={
						<>
							<button
								type="button"
								className="btn btn-ghost bg-base-200"
								disabled={revoke.isPending}
								onClick={() => setRevoking(null)}
							>
								{t('manage.cancel')}
							</button>
							<button
								type="button"
								className="btn btn-error"
								disabled={revoke.isPending}
								onClick={confirmRevoke}
							>
								{revoke.isPending ? t('apiKeys.revoking') : t('apiKeys.revoke')}
							</button>
						</>
					}
				>
					<p className="font-mono text-xs text-[var(--color-slate)]">
						<span dir="ltr">{revoking.keyPrefix}…</span>
					</p>
				</Dialog>
			)}
		</div>
	);
}
