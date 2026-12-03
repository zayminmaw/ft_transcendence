import type { RouteObject } from 'react-router-dom';
import { RequirePermission } from '@modules/auth';
import { AssignDriverPage } from './pages/AssignDriverPage';
import { CreateParcelPage } from './pages/CreateParcelPage';
import { DispatchPage } from './pages/DispatchPage';
import { ParcelDetailsPage } from './pages/ParcelDetailsPage';
import { RecordDeliveryPage } from './pages/RecordDeliveryPage';
import { TrackParcelPage } from './pages/TrackParcelPage';

// Every page also needs parcels.view (app/routes.tsx). Creating and assigning need their own permission: without it
// their form options are refused, and the page would read that as "no merchants" or "no driver on duty".
export const parcelsRoutes: RouteObject[] = [
	{ path: 'parcels', element: <DispatchPage /> },
	{
		path: 'parcels/new',
		element: (
			<RequirePermission permission="parcels.create" label="workspace.nav.parcels">
				<CreateParcelPage />
			</RequirePermission>
		),
	},
	{
		path: 'parcels/assign',
		element: (
			<RequirePermission permission="parcels.dispatch" label="workspace.nav.parcels">
				<AssignDriverPage />
			</RequirePermission>
		),
	},
	{ path: 'parcels/:parcelId', element: <ParcelDetailsPage /> },
	{ path: 'parcels/:parcelId/deliver', element: <RecordDeliveryPage /> },
];

// Open to anyone, outside the workspace.
export const parcelTrackingRoutes: RouteObject[] = [
	{ path: 'track/:trackingNumber?', element: <TrackParcelPage /> },
];
