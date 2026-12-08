import { useTranslation } from 'react-i18next';
import { DashboardLayout } from '@global-components';
import type { NavigationGroup } from '@global-components';
import { AccountFooter } from './AccountFooter';
import { WorkspaceScopeCard, WorkspaceSwitcher } from './WorkspaceSwitcher';

// For /profile opened outside a company or the platform, so the profile page still gets the dashboard layout.
export function AccountLayout() {
	const { t } = useTranslation('auth');
	const groups: NavigationGroup[] = [
		{
			items: [
				{ to: '/app', label: t('switcher.allWorkspaces'), end: true },
				{ to: '/profile', label: t('account.profile'), end: true },
			],
		},
	];
	return (
		<DashboardLayout
			scope={t('account.profile')}
			homeTo="/app"
			groups={groups}
			header={<WorkspaceScopeCard current={t('account.profile')} />}
			workspaceSelector={<WorkspaceSwitcher />}
			footer={<AccountFooter profileTo="/profile" />}
		/>
	);
}
