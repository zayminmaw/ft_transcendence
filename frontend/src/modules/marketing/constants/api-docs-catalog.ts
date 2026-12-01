import type { ParseKeys } from 'i18next';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type ApiEndpointTag = 'Discovery' | 'Parcels' | 'Clients' | 'Drivers' | 'Assets';

export type ApiEndpointDoc = {
	id: string;
	tag: ApiEndpointTag;
	method: HttpMethod;
	path: string;
	scope: string | null;
	summaryKey: ParseKeys<'marketing'>;
	defaultPathParam?: { name: string; value: string };
	defaultQuery?: string;
	defaultBody?: string;
	responseStatus: number;
};

export const PUBLIC_API_TAGS: ApiEndpointTag[] = [
	'Discovery',
	'Parcels',
	'Clients',
	'Drivers',
	'Assets',
];

export const PUBLIC_API_ENDPOINTS: ApiEndpointDoc[] = [
	{
		id: 'discovery-info',
		tag: 'Discovery',
		method: 'GET',
		path: '/api/v1',
		scope: null,
		summaryKey: 'apiDocs.endpoints.info',
		responseStatus: 200,
	},
	{
		id: 'discovery-openapi',
		tag: 'Discovery',
		method: 'GET',
		path: '/api/v1/openapi.json',
		scope: null,
		summaryKey: 'apiDocs.endpoints.openapi',
		responseStatus: 200,
	},
	{
		id: 'parcels-list',
		tag: 'Parcels',
		method: 'GET',
		path: '/api/v1/parcels',
		scope: 'parcels:read',
		summaryKey: 'apiDocs.endpoints.listParcels',
		defaultQuery: 'queue=all&page=1&pageSize=10',
		responseStatus: 200,
	},
	{
		id: 'parcels-get',
		tag: 'Parcels',
		method: 'GET',
		path: '/api/v1/parcels/:parcelId',
		scope: 'parcels:read',
		summaryKey: 'apiDocs.endpoints.getParcel',
		defaultPathParam: { name: 'parcelId', value: '1' },
		responseStatus: 200,
	},
	{
		id: 'parcels-create',
		tag: 'Parcels',
		method: 'POST',
		path: '/api/v1/parcels',
		scope: 'parcels:write',
		summaryKey: 'apiDocs.endpoints.createParcel',
		defaultBody: JSON.stringify(
			{
				clientId: '1',
				recipientName: 'Nadia Haddad',
				recipientPhone: '+962791234567',
				deliveryAddress: '42 Rainbow St, Apt 3B',
				deliveryCityZone: 'Central Amman',
				weightKg: '1.50',
				isFragile: false,
				deliveryFee: '4.50',
				codAmount: '25.00',
				notes: 'Call before arrival',
			},
			null,
			2,
		),
		responseStatus: 201,
	},
	{
		id: 'parcels-status',
		tag: 'Parcels',
		method: 'PATCH',
		path: '/api/v1/parcels/:parcelId/status',
		scope: 'parcels:write',
		summaryKey: 'apiDocs.endpoints.updateParcelStatus',
		defaultPathParam: { name: 'parcelId', value: '1' },
		defaultBody: JSON.stringify(
			{
				status: 'picked_up',
				notes: 'Collected from merchant warehouse',
			},
			null,
			2,
		),
		responseStatus: 200,
	},
	{
		id: 'parcels-cancel',
		tag: 'Parcels',
		method: 'DELETE',
		path: '/api/v1/parcels/:parcelId',
		scope: 'parcels:write',
		summaryKey: 'apiDocs.endpoints.cancelParcel',
		defaultPathParam: { name: 'parcelId', value: '1' },
		responseStatus: 204,
	},
	{
		id: 'clients-list',
		tag: 'Clients',
		method: 'GET',
		path: '/api/v1/clients',
		scope: 'clients:read',
		summaryKey: 'apiDocs.endpoints.listClients',
		defaultQuery: 'status=active&page=1&pageSize=10',
		responseStatus: 200,
	},
	{
		id: 'clients-get',
		tag: 'Clients',
		method: 'GET',
		path: '/api/v1/clients/:clientId',
		scope: 'clients:read',
		summaryKey: 'apiDocs.endpoints.getClient',
		defaultPathParam: { name: 'clientId', value: '1' },
		responseStatus: 200,
	},
	{
		id: 'clients-create',
		tag: 'Clients',
		method: 'POST',
		path: '/api/v1/clients',
		scope: 'clients:write',
		summaryKey: 'apiDocs.endpoints.createClient',
		defaultBody: JSON.stringify(
			{
				clientCode: 'MER-API-01',
				businessName: 'Cedar Books Co.',
				contactPersonName: 'Tariq Mansour',
				mobile1: '+962795551234',
				email: 'ops@cedarbooks.example',
				billingAddress: '15 King Hussein St, Amman',
				defaultPickupAddress: 'Warehouse 4, Sahab Industrial Park',
			},
			null,
			2,
		),
		responseStatus: 201,
	},
	{
		id: 'clients-put',
		tag: 'Clients',
		method: 'PUT',
		path: '/api/v1/clients/:clientId',
		scope: 'clients:write',
		summaryKey: 'apiDocs.endpoints.replaceClient',
		defaultPathParam: { name: 'clientId', value: '1' },
		defaultBody: JSON.stringify(
			{
				contactPersonName: 'Tariq Mansour',
				operationalNotes: 'Updated daily pickup window 14:00-17:00',
			},
			null,
			2,
		),
		responseStatus: 200,
	},
	{
		id: 'clients-update',
		tag: 'Clients',
		method: 'PATCH',
		path: '/api/v1/clients/:clientId',
		scope: 'clients:write',
		summaryKey: 'apiDocs.endpoints.updateClient',
		defaultPathParam: { name: 'clientId', value: '1' },
		defaultBody: JSON.stringify(
			{
				contactPersonName: 'Tariq Mansour',
				operationalNotes: 'Updated daily pickup window 14:00-17:00',
			},
			null,
			2,
		),
		responseStatus: 200,
	},
	{
		id: 'drivers-list',
		tag: 'Drivers',
		method: 'GET',
		path: '/api/v1/drivers',
		scope: 'drivers:read',
		summaryKey: 'apiDocs.endpoints.listDrivers',
		defaultQuery: 'status=all&page=1&pageSize=10',
		responseStatus: 200,
	},
	{
		id: 'assets-list',
		tag: 'Assets',
		method: 'GET',
		path: '/api/v1/assets',
		scope: 'assets:read',
		summaryKey: 'apiDocs.endpoints.listAssets',
		defaultQuery: 'status=all&page=1&pageSize=10',
		responseStatus: 200,
	},
];

export type ApiScopeDocRow = {
	scope: string;
	key: ParseKeys<'marketing'>;
};

export const API_SCOPES_DOC: ApiScopeDocRow[] = [
	{ scope: 'parcels:read', key: 'apiDocs.scopes.parcelsRead' },
	{ scope: 'parcels:write', key: 'apiDocs.scopes.parcelsWrite' },
	{ scope: 'clients:read', key: 'apiDocs.scopes.clientsRead' },
	{ scope: 'clients:write', key: 'apiDocs.scopes.clientsWrite' },
	{ scope: 'drivers:read', key: 'apiDocs.scopes.driversRead' },
	{ scope: 'assets:read', key: 'apiDocs.scopes.assetsRead' },
];

export type ApiErrorCodeDocRow = {
	status: number;
	code: string;
	key: ParseKeys<'marketing'>;
};

export const API_ERROR_CODES_DOC: ApiErrorCodeDocRow[] = [
	{ status: 401, code: 'API_KEY_REQUIRED', key: 'apiDocs.errors.required' },
	{ status: 401, code: 'API_KEY_INVALID', key: 'apiDocs.errors.invalid' },
	{ status: 401, code: 'API_KEY_REVOKED', key: 'apiDocs.errors.revoked' },
	{ status: 401, code: 'API_KEY_EXPIRED', key: 'apiDocs.errors.expired' },
	{ status: 403, code: 'API_KEY_INSUFFICIENT_SCOPE', key: 'apiDocs.errors.scope' },
	{ status: 409, code: 'PARCEL_CANNOT_CANCEL', key: 'apiDocs.errors.cannotCancel' },
	{ status: 429, code: 'API_RATE_LIMIT_EXCEEDED', key: 'apiDocs.errors.rateLimit' },
];

export function buildEndpointUrl(
	endpoint: ApiEndpointDoc,
	pathParamValue: string,
	query: string,
): string {
	let resolved = endpoint.path;
	if (endpoint.defaultPathParam) {
		resolved = resolved.replace(
			`:${endpoint.defaultPathParam.name}`,
			encodeURIComponent(pathParamValue.trim() || endpoint.defaultPathParam.value),
		);
	}
	const trimmedQuery = query.trim().replace(/^\?/, '');
	return trimmedQuery ? `${resolved}?${trimmedQuery}` : resolved;
}

export function buildCurlExample(
	origin: string,
	endpoint: ApiEndpointDoc,
	urlPath: string,
	apiKey: string,
	bodyText: string,
): string {
	const lines = [`curl -k -i -X ${endpoint.method} "${origin}${urlPath}"`];
	if (endpoint.scope) {
		lines.push(`  -H "X-API-Key: ${apiKey.trim() || 'trc_live_your_api_key'}"`);
	}
	if (endpoint.method === 'POST' || endpoint.method === 'PUT' || endpoint.method === 'PATCH') {
		lines.push('  -H "Content-Type: application/json"');
		lines.push(`  -d '${bodyText.replace(/'/g, "'\\''")}'`);
	}
	return lines.join(' \\\n');
}
