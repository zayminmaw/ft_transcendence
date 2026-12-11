import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog } from '@global-components';
import { useRoleName } from '@modules/auth';
import { errorCode } from '@services/api-client';
import { formatDate } from '@utils/format';
import type { Member } from '../api';
import { memberErrorKey } from '../errors';
import {
	useAssignableRoles,
	useChangeMemberRole,
	useResetMemberPassword,
	useSetMemberActive,
} from '../hooks';

type Step = 'details' | 'changeRole' | 'confirmActive' | 'confirmReset' | 'password';

// A reset's one-time password lives only in this dialog's state and is gone once it closes, so while it shows only the
// Close button closes the dialog.
export function ManageMemberDialog({
	member,
	company,
	onClose,
}: {
	member: Member;
	company: string;
	onClose: () => void;
}) {
	const { t, i18n } = useTranslation('rbac');
	const roleName = useRoleName();
	const [step, setStep] = useState<Step>('details');
	const [temporaryPassword, setTemporaryPassword] = useState('');
	const [copied, setCopied] = useState(false);
	const setActive = useSetMemberActive();
	const reset = useResetMemberPassword();
	const changeRole = useChangeMemberRole();
	const roles = useAssignableRoles();
	const [chosenRole, setChosenRole] = useState(member.role.code);
	const roleSelectId = useId();
	// Only the refusal of what this step asks for: a mutation keeps its error until it runs again, so an earlier
	// refusal would otherwise stay under the next step, even under a change that worked.
	const failure =
		step === 'changeRole'
			? changeRole.error
			: step === 'confirmActive'
				? setActive.error
				: step === 'confirmReset'
					? reset.error
					: null;
	// While a change is on its way the dialog stays: a reset's one-time password only arrives in this dialog, and
	// closing it mid-way would hide whether a change went through.
	const busy = setActive.isPending || reset.isPending || changeRole.isPending;
	const name = member.username;

	const cancel = (
		<button
			type="button"
			className="btn btn-ghost bg-base-200"
			disabled={busy}
			onClick={() => setStep('details')}
		>
			{t('manage.cancel')}
		</button>
	);
	const close = (
		<button type="button" className="btn btn-ghost bg-base-200" onClick={onClose}>
			{t('manage.close')}
		</button>
	);

	let description = t('manage.description', { company });
	let body = null;
	let actions = (
		<div className="grid w-full grid-cols-2 gap-2 [&>.btn]:h-auto [&>.btn]:min-h-10 [&>.btn]:min-w-0 [&>.btn]:py-2 [&>.btn]:whitespace-normal">
			{close}
			<button
				type="button"
				className="btn btn-ghost bg-base-200"
				onClick={() => {
					setChosenRole(member.role.code);
					setStep('changeRole');
				}}
			>
				{t('manage.changeRole')}
			</button>
			<button
				type="button"
				className="btn btn-ghost bg-base-200"
				onClick={() => setStep('confirmReset')}
			>
				{t('manage.reset')}
			</button>
			<Button onClick={() => setStep('confirmActive')}>
				{member.isActive ? t('manage.deactivate') : t('manage.reactivate')}
			</Button>
		</div>
	);

	if (step === 'changeRole') {
		const chosen = roles.data?.find((role) => role.code === chosenRole);
		description = t('manage.changeRoleIntro', { name, company });
		body = (
			<div className="flex flex-col gap-3">
				<label className="text-sm font-medium" htmlFor={roleSelectId}>
					{t('manage.role')}
				</label>
				<select
					id={roleSelectId}
					className="select w-full"
					value={chosenRole}
					disabled={!roles.isSuccess}
					onChange={(event) => setChosenRole(event.target.value)}
				>
					{roles.data?.map((role) => (
						<option key={role.code} value={role.code}>
							{roleName(role)}
						</option>
					))}
				</select>
				{chosen && chosen.code !== member.role.code && (
					<p className="text-sm text-[var(--color-slate)]">
						{t('manage.changeRoleNote', { name, role: roleName(chosen), company })}
					</p>
				)}
				{roles.isError && (
					<p role="alert" className="text-sm text-error">
						{t(memberErrorKey(roles.error))}
					</p>
				)}
			</div>
		);
		actions = (
			<>
				{cancel}
				<Button
					disabled={chosenRole === member.role.code || changeRole.isPending}
					onClick={() =>
						changeRole.mutate(
							{ userId: member.userId, roleCode: chosenRole },
							{ onSuccess: () => setStep('details') },
						)
					}
				>
					{t('manage.saveRole')}
				</Button>
			</>
		);
	} else if (step === 'confirmActive') {
		description = member.isActive
			? t('manage.deactivateConfirm', { name, company })
			: t('manage.reactivateConfirm', { name, company });
		actions = (
			<>
				{cancel}
				<Button
					disabled={setActive.isPending}
					onClick={() =>
						setActive.mutate(
							{ userId: member.userId, isActive: !member.isActive },
							{ onSuccess: () => setStep('details') },
						)
					}
				>
					{member.isActive ? t('manage.deactivate') : t('manage.reactivate')}
				</Button>
			</>
		);
	} else if (step === 'confirmReset') {
		description = t('manage.resetConfirm', { name });
		actions = (
			<>
				{cancel}
				<Button
					disabled={reset.isPending}
					onClick={() =>
						reset.mutate(member.userId, {
							onSuccess: (answer) => {
								setTemporaryPassword(answer.temporaryPassword);
								setStep('password');
							},
						})
					}
				>
					{t('manage.reset')}
				</Button>
			</>
		);
	} else if (step === 'password') {
		description = t('manage.passwordIntro', { name });
		body = (
			<div className="flex flex-col gap-3">
				<p
					className="rounded-box bg-base-200 p-4 text-center font-mono text-2xl tracking-wider"
					dir="ltr"
				>
					{temporaryPassword}
				</p>
				<p className="text-sm text-[var(--color-slate)]">{t('manage.passwordNote')}</p>
			</div>
		);
		actions = (
			<>
				{close}
				<Button
					onClick={() =>
						void navigator.clipboard
							.writeText(temporaryPassword)
							.then(() => setCopied(true))
					}
				>
					{copied ? t('manage.copied') : t('manage.copy')}
				</Button>
			</>
		);
	}

	return (
		<Dialog
			open
			onClose={onClose}
			title={t('manage.title', { name })}
			description={description}
			actions={actions}
			dismissible={step !== 'password' && !busy}
		>
			{step === 'details' && (
				<dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm [&>dd]:wrap-anywhere">
					<dt className="text-[var(--color-slate)]">{t('manage.email')}</dt>
					<dd>{member.email}</dd>
					<dt className="text-[var(--color-slate)]">{t('manage.role')}</dt>
					<dd>{roleName(member.role)}</dd>
					<dt className="text-[var(--color-slate)]">{t('manage.status')}</dt>
					<dd>
						{member.isActive
							? member.mustChangePassword
								? t('status.mustChange')
								: t('status.active')
							: t('status.inactive')}
					</dd>
					<dt className="text-[var(--color-slate)]">{t('manage.lastLogin')}</dt>
					<dd>
						{member.lastLoginAt
							? formatDate(new Date(member.lastLoginAt), i18n.language, {
									dateStyle: 'medium',
									timeStyle: 'short',
								})
							: t('table.never')}
					</dd>
				</dl>
			)}
			{body}
			{failure && (
				<p role="alert" className="alert alert-error alert-soft text-sm">
					{t(memberErrorKey(failure))}
					{errorCode(failure) === 'MEMBER_NOT_FOUND' && ` ${t('manage.listReloaded')}`}
				</p>
			)}
		</Dialog>
	);
}
