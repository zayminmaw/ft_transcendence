import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { useLogout } from '../hooks';
import { LegalLinks } from './LegalLinks';

// Who is logged in shows in WorkspaceScopeCard at the top of the sidebar, not here.
export function AccountFooter({ profileTo = '/profile' }: { profileTo?: string }) {
	const { t } = useTranslation('auth');
	const logout = useLogout();

	return (
		<div className="flex flex-col items-stretch gap-1">
			<NavLink
				to={profileTo}
				end
				className={({ isActive }) =>
					`btn btn-ghost btn-sm justify-start ${isActive ? 'bg-base-200 text-base-content' : ''}`
				}
			>
				<UserIcon />
				{t('account.profile')}
			</NavLink>
			<button
				type="button"
				className="btn btn-ghost btn-sm justify-start"
				disabled={logout.isPending}
				onClick={() => logout.mutate()}
			>
				<LogOutIcon />
				{t('account.logOut')}
			</button>
			{logout.isError && (
				<p role="alert" className="mt-2 px-3 text-xs text-error">
					{t('account.logOutFailed')}
				</p>
			)}
			<LegalLinks className="mt-3 px-3" />
		</div>
	);
}

// Mirrored in right-to-left languages so the arrow still points out.
function LogOutIcon() {
	return (
		<svg
			aria-hidden="true"
			className="h-[1.1em] rtl:-scale-x-100"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
			<path d="m16 17 5-5-5-5" />
			<path d="M21 12H9" />
		</svg>
	);
}

function UserIcon() {
	return (
		<svg
			aria-hidden="true"
			className="h-[1.1em]"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<circle cx="12" cy="8" r="4" />
			<path d="M4 21a8 8 0 0 1 16 0" />
		</svg>
	);
}
