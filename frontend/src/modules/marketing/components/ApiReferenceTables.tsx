import { useTranslation } from 'react-i18next';
import { Table } from '@global-components';
import type { TableColumn } from '@global-components';
import {
	API_ERROR_CODES_DOC,
	API_SCOPES_DOC,
	type ApiErrorCodeDocRow,
	type ApiScopeDocRow,
} from '../constants/api-docs-catalog';

export function ApiReferenceTables() {
	const { t } = useTranslation('marketing');

	const scopeColumns: TableColumn<ApiScopeDocRow>[] = [
		{
			key: 'scope',
			header: t('apiDocs.scopeCol'),
			cell: (row) => (
				<code dir="ltr" className="font-mono text-xs font-medium">
					{row.scope}
				</code>
			),
		},
		{
			key: 'description',
			header: t('apiDocs.descriptionCol'),
			cell: (row) => (
				<span className="text-xs text-[var(--color-charcoal)]">{t(row.key)}</span>
			),
		},
	];

	const errorColumns: TableColumn<ApiErrorCodeDocRow>[] = [
		{
			key: 'status',
			header: t('apiDocs.statusCol'),
			cell: (row) => <span className="font-mono text-xs tabular-nums">{row.status}</span>,
		},
		{
			key: 'code',
			header: t('apiDocs.codeCol'),
			cell: (row) => (
				<code dir="ltr" className="font-mono text-xs">
					{row.code}
				</code>
			),
		},
		{
			key: 'description',
			header: t('apiDocs.descriptionCol'),
			cell: (row) => (
				<span className="text-xs text-[var(--color-charcoal)]">{t(row.key)}</span>
			),
		},
	];

	return (
		<section className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-12 md:px-10 lg:grid-cols-2">
			<div className="flex flex-col gap-3">
				<h2 className="text-xl font-semibold">{t('apiDocs.scopesTitle')}</h2>
				<Table
					caption={t('apiDocs.scopesTitle')}
					columns={scopeColumns}
					rows={API_SCOPES_DOC}
					getRowKey={(row) => row.scope}
				/>
			</div>

			<div className="flex flex-col gap-3">
				<h2 className="text-xl font-semibold">{t('apiDocs.errorsTitle')}</h2>
				<Table
					caption={t('apiDocs.errorsTitle')}
					columns={errorColumns}
					rows={API_ERROR_CODES_DOC}
					getRowKey={(row) => row.code}
				/>
			</div>
		</section>
	);
}

