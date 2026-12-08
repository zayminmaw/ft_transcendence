import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export function LegalLinks({ className = '' }: { className?: string }) {
	const { t } = useTranslation('auth');

	return (
		<nav
			aria-label={t('legal.label')}
			className={`flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--color-slate)] ${className}`}
		>
			<Link to="/privacy" className="link link-hover">
				{t('legal.privacy')}
			</Link>
			<Link to="/terms" className="link link-hover">
				{t('legal.terms')}
			</Link>
		</nav>
	);
}
