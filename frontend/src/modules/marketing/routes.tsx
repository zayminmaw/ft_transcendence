import type { RouteObject } from 'react-router-dom';
import { MarketingLayout } from './components/MarketingLayout';
import { LandingPage } from './pages/LandingPage';
import { ProductPage } from './pages/ProductPage';
import { SolutionsPage } from './pages/SolutionsPage';
import { ContactPage } from './pages/ContactPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { ApiDocsPage } from './pages/ApiDocsPage';
import { NotFoundPage } from './pages/NotFoundPage';

export const marketingRoutes: RouteObject[] = [
	{
		element: <MarketingLayout />,
		children: [
			{ index: true, element: <LandingPage /> },
			{ path: 'product', element: <ProductPage /> },
			{ path: 'solutions', element: <SolutionsPage /> },
			{ path: 'contact', element: <ContactPage /> },
			{ path: 'api-docs', element: <ApiDocsPage /> },
			{ path: 'privacy', element: <PrivacyPage /> },
			{ path: 'terms', element: <TermsPage /> },
			{ path: '*', element: <NotFoundPage /> },
		],
	},
];
