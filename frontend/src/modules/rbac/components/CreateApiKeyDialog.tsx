import { useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ParseKeys } from 'i18next';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Button, Dialog, Input, Select } from '@global-components';
import { PUBLIC_API_SCOPES, type CreateApiKeyResponse, type PublicApiScope } from '../api';
import { useCreateApiKey } from '../hooks';

const RATE_LIMIT_OPTIONS = [30, 60, 120, 300, 600] as const;
const EXPIRY_OPTIONS = ['', '30', '90', '365'] as const;

const createApiKeySchema = z.object({
	name: z
		.string()
		.trim()
		.min(1, 'apiKeys.nameRequired' satisfies ParseKeys<'rbac'>)
		.max(128),
	scopes: z
		.array(z.enum(PUBLIC_API_SCOPES))
		.min(1, 'apiKeys.scopesRequired' satisfies ParseKeys<'rbac'>),
	rateLimitPerMinute: z.enum(['30', '60', '120', '300', '600']),
	expiresInDays: z.enum(EXPIRY_OPTIONS),
});

type FormValues = z.infer<typeof createApiKeySchema>;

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
	const {
		register,
		control,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<FormValues>({
		resolver: zodResolver(createApiKeySchema),
		defaultValues: {
			name: '',
			scopes: ['parcels:read', 'clients:read'],
			rateLimitPerMinute: '60',
			expiresInDays: '90',
		},
	});

	const busy = isSubmitting || create.isPending;
	const fieldError = (key?: string) => key && t(key as ParseKeys<'rbac'>);

	const onSubmit = handleSubmit((values) => {
		create.mutate(
			{
				name: values.name,
				scopes: values.scopes,
				rateLimitPerMinute: Number(values.rateLimitPerMinute),
				expiresInDays: values.expiresInDays ? Number(values.expiresInDays) : null,
			},
			{ onSuccess: onCreated },
		);
	});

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
						disabled={busy}
						onClick={onClose}
					>
						{t('create.cancel')}
					</button>
					<Button type="submit" form={formId} disabled={busy}>
						{busy && (
							<span
								className="loading loading-spinner loading-sm"
								aria-hidden="true"
							/>
						)}
						{busy ? t('apiKeys.creating') : t('apiKeys.createSubmit')}
					</Button>
				</>
			}
		>
			<form id={formId} noValidate className="flex flex-col gap-4" onSubmit={onSubmit}>
				{create.isError && (
					<p role="alert" className="alert alert-error alert-soft text-sm">
						{t('errors.unknown')}
					</p>
				)}
				<Input
					label={t('apiKeys.nameLabel')}
					required
					maxLength={128}
					autoComplete="off"
					placeholder={t('apiKeys.namePlaceholder')}
					error={fieldError(errors.name?.message)}
					{...register('name')}
				/>
				<Controller
					control={control}
					name="scopes"
					render={({ field }) => {
						const toggle = (scope: PublicApiScope) => {
							const next = field.value.includes(scope)
								? field.value.filter((item) => item !== scope)
								: [...field.value, scope];
							field.onChange(next);
						};
						return (
							<fieldset className="flex flex-col gap-2">
								<legend className="mb-1 text-sm font-medium">
									{t('apiKeys.scopesLabel')} *
								</legend>
								<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
									{PUBLIC_API_SCOPES.map((scope) => (
										<label
											key={scope}
											className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-base-300 bg-base-100 px-3 py-2.5 text-sm hover:bg-base-200/60"
										>
											<input
												type="checkbox"
												className="checkbox checkbox-sm mt-0.5"
												checked={field.value.includes(scope)}
												onChange={() => toggle(scope)}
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
									))}
								</div>
								{errors.scopes?.message && (
									<p role="alert" className="text-sm text-error">
										{fieldError(errors.scopes.message)}
									</p>
								)}
							</fieldset>
						);
					}}
				/>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<Select
						label={t('apiKeys.rateLimitLabel')}
						options={RATE_LIMIT_OPTIONS.map((value) => ({
							value: String(value),
							label: t('apiKeys.rateLimitOption', { n: value }),
						}))}
						{...register('rateLimitPerMinute')}
					/>
					<Select
						label={t('apiKeys.expiryLabel')}
						options={EXPIRY_OPTIONS.map((value) => ({
							value,
							label: value
								? t('apiKeys.expiryDays', { n: Number(value) })
								: t('apiKeys.expiryNever'),
						}))}
						{...register('expiresInDays')}
					/>
				</div>
			</form>
		</Dialog>
	);
}
