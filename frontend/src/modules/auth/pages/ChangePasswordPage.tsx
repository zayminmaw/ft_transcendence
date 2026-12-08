import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';
import { CenteredPage } from '../components/CenteredPage';
import { ChangePasswordForm } from '../components/ChangePasswordForm';
import { LoadingScreen } from '../components/LoadingScreen';
import { useLogout, useMe } from '../hooks';

// An account whose password an admin gave or reset must choose its own here first. Without that flag it goes to /app;
// the profile page changes the password any other time.
export function ChangePasswordPage() {
	const { t } = useTranslation('auth');
	const me = useMe();
	const logout = useLogout();

	if (me.isPending) return <LoadingScreen />;
	if (me.isSuccess && !me.data.mustChangePassword) return <Navigate to="/app" replace />;

	return (
		<CenteredPage title={t('changePassword.title')} description={t('changePassword.intro')}>
			<ChangePasswordForm mode="firstLogin" />
			<button
				type="button"
				className="link link-hover w-fit text-sm"
				disabled={logout.isPending}
				onClick={() => logout.mutate()}
			>
				{t('account.logOut')}
			</button>
		</CenteredPage>
	);
}
