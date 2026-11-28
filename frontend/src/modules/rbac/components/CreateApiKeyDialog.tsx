import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, Input, Select } from '@global-components';
import { PUBLIC_API_SCOPES, type CreateApiKeyResponse, type PublicApiScope } from '../api';
import { useCreateApiKey } from '../hooks';

const RATE_LIMIT_OPTIONS = [30, 60, 120, 300, 600] as const;
const EXPIRY_OPTIONS = ['', '30', '90', '365'] as const;

export function CreateApiKeyDialog({
	company,
	onCreated,
	onClose,
}: {
	company: string;
	onCreated: (result: CreateApiKeyResponse) => void;
	onClose: () => void;
}) {
	const { t } = useTranslation('rbac');
	const create = useCreateApiKey();
	const formId = useId();
	const [name, setName] = useState('');
	const [scopes, setScopes] = useState<PublicApiScope[]>(['parcels:read', 'clients:read']);
	const [rateLimit, setRateLimit] = useState('60');
	const [expiresInDays, setExpiresInDays] = useState('90');
	const [validationError, setValidationError] = useState<string | null>(null);

	const toggleScope = (scope: PublicApiScope) => {
		setScopes((current) =>
			current.includes(scope)
				? current.filter((item) => item !== scope)
				: [...current, scope],
		);
	};

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const trimmed = name.trim();
		if (!trimmed) {
			setValidationError(t('apiKeys.nameRequired'));
			return;
		}
		if (scopes.length === 0) {
			setValidationError(t('apiKeys.scopesRequired'));
			return;
		}
		setValidationError(null);
		create.mutate(
			{
				name: trimmed,
				scopes,
				rateLimitPerMinute: Number(rateLimit),
				expiresInDays: expiresInDays ? Number(expiresInDays) : null,
			},
			{
				onSuccess: onCreated,
			},
		);
	};

	return (
		<Dialog
			open
			onClose={onClose}
			title={t('apiKeys.createTitle')}
			description={t('apiKeys.createDescription', { company })}
			actions={
				<>
					<button
						type="button"
						className="btn btn-ghost bg-base-200"
						disabled={create.isPending}
						onClick={onClose}
					>
						{t('create.cancel')}
					</button>
					<Button type="submit" form={formId} disabled={create.isPending}>
						{create.isPending && (
							<span
								className="loading loading-spinner loading-sm"
								aria-hidden="true"
							/>
						)}
						{create.isPending ? t('apiKeys.creating') : t('apiKeys.createSubmit')}
					</Button>
				</>
			}
		>
			<form id={formId} noValidate className="flex flex-col gap-4" onSubmit={handleSubmit}>
				{(validationError || create.isError) && (
					<p role="alert" className="alert alert-error alert-soft text-sm">
						{validationError ?? t('errors.unknown')}
					</p>
				)}
				<Input
					label={`${t('apiKeys.nameLabel')} *`}
					value={name}
					maxLength={128}
					autoComplete="off"
					placeholder={t('apiKeys.namePlaceholder')}
					onChange={(event) => setName(event.target.value)}
				/>
				<fieldset className="flex flex-col gap-2">
					<legend className="mb-1 text-sm font-medium">
						{t('apiKeys.scopesLabel')} *
					</legend>
					<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
						{PUBLIC_API_SCOPES.map((scope) => {
							const checked = scopes.includes(scope);
							return (
								<label
									key={scope}
									className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-base-300 bg-base-100 px-3 py-2.5 text-sm hover:bg-base-200/60"
								>
									<input
										type="checkbox"
										className="checkbox checkbox-sm mt-0.5"
										checked={checked}
										onChange={() => toggleScope(scope)}
									/>
									<span className="min-w-0">
										<span
											dir="ltr"
											className="block font-mono text-xs font-medium"
										>
											{scope}
										</span>
										<span className="block text-xs text-[var(--color-slate)]">
											{t(`apiKeys.scopeDescriptions.${scope}`)}
										</span>
									</span>
								</label>
							);
						})}
					</div>
				</fieldset>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<Select
						label={t('apiKeys.rateLimitLabel')}
						value={rateLimit}
						onChange={(event) => setRateLimit(event.target.value)}
						options={RATE_LIMIT_OPTIONS.map((value) => ({
							value: String(value),
							label: t('apiKeys.rateLimitOption', { n: value }),
						}))}
					/>
					<Select
						label={t('apiKeys.expiryLabel')}
						value={expiresInDays}
						onChange={(event) => setExpiresInDays(event.target.value)}
						options={EXPIRY_OPTIONS.map((value) => ({
							value,
							label: value
								? t('apiKeys.expiryDays', { n: Number(value) })
								: t('apiKeys.expiryNever'),
						}))}
					/>
				</div>
			</form>
		</Dialog>
	);
}
