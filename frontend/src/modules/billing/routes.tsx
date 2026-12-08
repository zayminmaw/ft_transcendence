import type { RouteObject } from 'react-router-dom';
import { CashHandoverPage } from './pages/CashHandoverPage';
import { InvoicesPage } from './pages/InvoicesPage';

// The cashier's page has its own sidebar link and permission (billing.reconcile_cod).
export const cashHandoverRoutes: RouteObject[] = [
	{ path: 'cash-handover', element: <CashHandoverPage /> },
];

// Needs billing.create_invoice; the CSV export also needs billing.export.
export const invoicesRoutes: RouteObject[] = [{ path: 'invoices', element: <InvoicesPage /> }];
