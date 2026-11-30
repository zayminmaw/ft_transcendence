import { PUBLIC_API_SCOPES } from './constants';

const RATE_LIMIT_HEADERS = {
  'X-RateLimit-Limit': {
    description: 'Maximum requests permitted per 60-second window for this API key.',
    schema: { type: 'integer', example: 60 },
  },
  'X-RateLimit-Remaining': {
    description: 'Remaining requests in the current 60-second window.',
    schema: { type: 'integer', example: 59 },
  },
  'X-RateLimit-Reset': {
    description: 'Unix timestamp (seconds) when the current rate-limit window resets.',
    schema: { type: 'integer', example: 1795873500 },
  },
};

const ERROR_RESPONSES = {
  '400': { description: 'Validation error.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
  '401': { description: 'Missing, invalid, revoked, or expired API key.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
  '403': { description: 'Insufficient API key scope or inactive organization.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
  '429': {
    description: 'Rate limit exceeded.',
    headers: {
      ...RATE_LIMIT_HEADERS,
      'Retry-After': { description: 'Seconds until the window resets.', schema: { type: 'integer', example: 42 } },
    },
    content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
  },
};

const API_KEY_SECURITY = [{ ApiKeyHeader: [] }, { ApiKeyAuth: [] }];

export function buildOpenApiSpec() {
  return {
    openapi: '3.1.0',
    info: {
      title: 'Transcend Public API',
      version: '1.0.0',
      description:
        'Organization-scoped REST API for integrating external storefronts, ERPs, and warehouse systems with Transcend. '
        + 'Authenticate with a Tenant Admin API key via `X-API-Key` or `Authorization: ApiKey <key>`. '
        + 'Authenticated requests, including scope refusals, enforce per-key rate limits and strict multi-tenant isolation. '
        + 'Failed authentication is limited to 60 attempts per minute per IP; discovery endpoints are IP rate-limited.',
    },
    servers: [{ url: '/api/v1', description: 'Current host (HTTPS)' }],
    tags: [
      { name: 'Discovery', description: 'API metadata and machine-readable OpenAPI schema.' },
      { name: 'Parcels', description: 'Create, inspect, advance, and cancel shipment waybills.' },
      { name: 'Clients', description: 'Manage merchant accounts linked to your organization.' },
      { name: 'Drivers', description: 'Read operational courier rosters (sensitive HR/payroll fields excluded).' },
      { name: 'Assets', description: 'Read fleet vehicles and equipment.' },
    ],
    components: {
      securitySchemes: {
        ApiKeyHeader: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key',
          description: 'Organization API key created in People & access → API keys (format: `trc_live_<48 hex chars>`).',
        },
        ApiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'Authorization',
          description: 'Alternative header format: `Authorization: ApiKey trc_live_<48 hex chars>`.',
        },
      },
      schemas: {
        ErrorResponse: {
          type: 'object',
          properties: {
            statusCode: { type: 'integer', example: 401 },
            message: { oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }], example: 'The API key is invalid.' },
            code: { type: 'string', example: 'API_KEY_INVALID' },
            timestamp: { type: 'string', format: 'date-time' },
          },
          required: ['statusCode', 'message', 'timestamp'],
        },
        CreateParcelRequest: {
          type: 'object',
          required: ['clientId', 'recipientName', 'recipientPhone', 'deliveryAddress', 'deliveryCityZone', 'weightKg', 'deliveryFee', 'codAmount'],
          properties: {
            clientId: { type: 'string', pattern: '^[1-9]\\d*$', example: '1', description: 'Active merchant ID belonging to your organization.' },
            recipientName: { type: 'string', maxLength: 128, example: 'Nadia Haddad' },
            recipientPhone: { type: 'string', example: '+962791234567' },
            recipientSecondaryPhone: { type: ['string', 'null'], example: null },
            deliveryAddress: { type: 'string', maxLength: 2000, example: '42 Rainbow St, Apt 3B' },
            deliveryCityZone: { type: 'string', maxLength: 64, example: 'Central Amman' },
            deliveryLandmark: { type: ['string', 'null'], maxLength: 128, example: 'Near First Circle' },
            weightKg: { type: 'string', example: '1.50', description: 'Positive decimal string with up to 2 decimal places.' },
            isFragile: { type: 'boolean', default: false },
            deliveryFee: { type: 'string', example: '4.50', description: 'Non-negative decimal string (up to 2 decimal places).' },
            codAmount: { type: 'string', example: '25.00', description: 'Cash on delivery decimal string (0.00 for prepaid).' },
            notes: { type: ['string', 'null'], maxLength: 2000, example: 'Call before arrival' },
          },
        },
        StatusMoveRequest: {
          type: 'object',
          required: ['status'],
          properties: {
            status: { type: 'string', enum: ['picked_up', 'in_hub_sorted', 'failed_attempt', 'returned_to_sender'] },
            hubLocation: { type: 'string', maxLength: 128, description: 'Required when status is `in_hub_sorted`.', example: 'Amman North Hub - Bay 4' },
            reasonCode: {
              type: 'string',
              enum: ['recipient_unavailable', 'address_not_found', 'refused', 'cod_not_ready'],
              description: 'Required when status is `failed_attempt`.',
            },
            notes: { type: ['string', 'null'], maxLength: 2000, description: 'Required when status is `returned_to_sender`.' },
          },
        },
        CreateClientRequest: {
          type: 'object',
          required: ['clientCode', 'businessName', 'contactPersonName', 'mobile1', 'email', 'billingAddress', 'defaultPickupAddress'],
          properties: {
            clientCode: { type: 'string', maxLength: 32, example: 'MER-API-01' },
            businessName: { type: 'string', maxLength: 191, example: 'Cedar Books Co.' },
            tradeLicenseNo: { type: ['string', 'null'], maxLength: 128, example: 'TL-88421' },
            contactPersonName: { type: 'string', maxLength: 128, example: 'Tariq Mansour' },
            contactTitle: { type: ['string', 'null'], maxLength: 64, example: 'Operations Lead' },
            mobile1: { type: 'string', example: '+962795551234' },
            mobile2: { type: ['string', 'null'], example: null },
            email: { type: 'string', format: 'email', example: 'ops@cedarbooks.example' },
            billingAddress: { type: 'string', maxLength: 2000, example: '15 King Hussein St, Amman' },
            defaultPickupAddress: { type: 'string', maxLength: 2000, example: 'Warehouse 4, Sahab Industrial Park' },
            pickupLatitude: { type: ['string', 'null'], example: null },
            pickupLongitude: { type: ['string', 'null'], example: null },
            operationalNotes: { type: ['string', 'null'], maxLength: 2000, example: 'Daily pickup window 14:00-17:00' },
          },
        },
        UpdateClientRequest: {
          type: 'object',
          properties: {
            clientCode: { type: 'string', maxLength: 32 },
            businessName: { type: 'string', maxLength: 191 },
            tradeLicenseNo: { type: ['string', 'null'], maxLength: 128 },
            contactPersonName: { type: 'string', maxLength: 128 },
            contactTitle: { type: ['string', 'null'], maxLength: 64 },
            mobile1: { type: 'string' },
            mobile2: { type: ['string', 'null'] },
            email: { type: 'string', format: 'email' },
            billingAddress: { type: 'string', maxLength: 2000 },
            defaultPickupAddress: { type: 'string', maxLength: 2000 },
            pickupLatitude: { type: ['string', 'null'] },
            pickupLongitude: { type: ['string', 'null'] },
            operationalNotes: { type: ['string', 'null'], maxLength: 2000 },
          },
        },
      },
    },
    paths: {
      '/': {
        get: {
          tags: ['Discovery'],
          summary: 'API metadata and available scopes',
          responses: {
            '200': {
              description: 'API version, authentication headers, docs URL, and supported scopes.',
              headers: RATE_LIMIT_HEADERS,
              content: {
                'application/json': {
                  example: {
                    name: 'Transcend Public API',
                    version: '1.0.0',
                    authentication: ['X-API-Key', 'Authorization: ApiKey <key>'],
                    docsUrl: '/api-docs',
                    openApiUrl: '/api/v1/openapi.json',
                    scopes: [...PUBLIC_API_SCOPES],
                  },
                },
              },
            },
            '429': ERROR_RESPONSES['429'],
          },
        },
      },
      '/openapi.json': {
        get: {
          tags: ['Discovery'],
          summary: 'OpenAPI 3.1.0 specification',
          responses: {
            '200': { description: 'Complete machine-readable OpenAPI 3.1.0 schema.', headers: RATE_LIMIT_HEADERS },
            '429': ERROR_RESPONSES['429'],
          },
        },
      },
      '/parcels': {
        get: {
          tags: ['Parcels'],
          summary: 'List organization parcels',
          description: 'Requires scope `parcels:read`. Supports search, queue/status filtering, sorting, and pagination.',
          security: API_KEY_SECURITY,
          parameters: [
            { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 }, description: 'Search tracking number, recipient name/phone, or merchant.' },
            { name: 'queue', in: 'query', schema: { type: 'string', default: 'all' }, description: 'Queue or lifecycle status (`all`, `ready`, `exceptions`, `assignable`, `pickup_scheduled`, `picked_up`, `in_hub_sorted`, `out_for_delivery`, `delivered`, `failed_attempt`, `returned_to_sender`).' },
            { name: 'sort', in: 'query', schema: { type: 'string', enum: ['createdAt', 'tracking', 'merchant'], default: 'createdAt' } },
            { name: 'direction', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' } },
            { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
            { name: 'pageSize', in: 'query', schema: { type: 'integer', enum: [10, 25, 50], default: 10 } },
          ],
          responses: {
            '200': { description: 'Paginated parcel list and status counts.', headers: RATE_LIMIT_HEADERS },
            ...ERROR_RESPONSES,
          },
        },
        post: {
          tags: ['Parcels'],
          summary: 'Create a parcel waybill',
          description: 'Requires scope `parcels:write`. Generates a unique `TRC-...` tracking number and starts the parcel in `pickup_scheduled`.',
          security: API_KEY_SECURITY,
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateParcelRequest' } } },
          },
          responses: {
            '201': { description: 'Created parcel waybill.', headers: RATE_LIMIT_HEADERS },
            ...ERROR_RESPONSES,
          },
        },
      },
      '/parcels/{parcelId}': {
        get: {
          tags: ['Parcels'],
          summary: 'Get parcel details and timeline',
          description: 'Requires scope `parcels:read`. Returns parcel details, status timeline events, and proof-of-delivery links.',
          security: API_KEY_SECURITY,
          parameters: [{ name: 'parcelId', in: 'path', required: true, schema: { type: 'string', pattern: '^[1-9]\\d*$' } }],
          responses: {
            '200': { description: 'Parcel record with full event history.', headers: RATE_LIMIT_HEADERS },
            '404': { description: 'Parcel not found in this organization.' },
            ...ERROR_RESPONSES,
          },
        },
        delete: {
          tags: ['Parcels'],
          summary: 'Cancel a scheduled parcel',
          description: 'Requires scope `parcels:write`. Deletes a parcel only while it is still in `pickup_scheduled` status. Parcels already picked up or further in the lifecycle return `409 PARCEL_CANNOT_CANCEL`.',
          security: API_KEY_SECURITY,
          parameters: [{ name: 'parcelId', in: 'path', required: true, schema: { type: 'string', pattern: '^[1-9]\\d*$' } }],
          responses: {
            '204': { description: 'Parcel cancelled and removed.', headers: RATE_LIMIT_HEADERS },
            '404': { description: 'Parcel not found in this organization.' },
            '409': { description: 'Parcel is no longer in `pickup_scheduled` status.' },
            ...ERROR_RESPONSES,
          },
        },
      },
      '/parcels/{parcelId}/status': {
        patch: {
          tags: ['Parcels'],
          summary: 'Advance parcel lifecycle status',
          description: 'Requires scope `parcels:write`. Moves a parcel one valid step forward (`picked_up`, `in_hub_sorted`, `failed_attempt`, `returned_to_sender`).',
          security: API_KEY_SECURITY,
          parameters: [{ name: 'parcelId', in: 'path', required: true, schema: { type: 'string', pattern: '^[1-9]\\d*$' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/StatusMoveRequest' } } },
          },
          responses: {
            '200': { description: 'Updated parcel record.', headers: RATE_LIMIT_HEADERS },
            '404': { description: 'Parcel not found in this organization.' },
            '409': { description: 'Transition not allowed from current parcel status.' },
            ...ERROR_RESPONSES,
          },
        },
      },
      '/clients': {
        get: {
          tags: ['Clients'],
          summary: 'List merchant accounts',
          description: 'Requires scope `clients:read`. Returns operational merchant records for the API key organization.',
          security: API_KEY_SECURITY,
          parameters: [
            { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
            { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'inactive', 'all'], default: 'active' } },
            { name: 'sort', in: 'query', schema: { type: 'string', enum: ['businessName', 'clientCode', 'createdAt'], default: 'businessName' } },
            { name: 'direction', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'asc' } },
            { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
            { name: 'pageSize', in: 'query', schema: { type: 'integer', enum: [10, 25, 50], default: 10 } },
          ],
          responses: {
            '200': { description: 'Paginated client list.', headers: RATE_LIMIT_HEADERS },
            ...ERROR_RESPONSES,
          },
        },
        post: {
          tags: ['Clients'],
          summary: 'Create a merchant account',
          description: 'Requires scope `clients:write`. Registers a new merchant client in your organization.',
          security: API_KEY_SECURITY,
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateClientRequest' } } },
          },
          responses: {
            '201': { description: 'Created merchant account.', headers: RATE_LIMIT_HEADERS },
            '409': { description: 'Client code already exists in this organization.' },
            ...ERROR_RESPONSES,
          },
        },
      },
      '/clients/{clientId}': {
        get: {
          tags: ['Clients'],
          summary: 'Get a merchant account',
          description: 'Requires scope `clients:read`.',
          security: API_KEY_SECURITY,
          parameters: [{ name: 'clientId', in: 'path', required: true, schema: { type: 'string', pattern: '^[1-9]\\d*$' } }],
          responses: {
            '200': { description: 'Merchant account details.', headers: RATE_LIMIT_HEADERS },
            '404': { description: 'Client not found in this organization.' },
            ...ERROR_RESPONSES,
          },
        },
        put: {
          tags: ['Clients'],
          summary: 'Update a merchant account (PUT)',
          description: 'Requires scope `clients:write`. Updates merchant contact, pickup, or billing address fields.',
          security: API_KEY_SECURITY,
          parameters: [{ name: 'clientId', in: 'path', required: true, schema: { type: 'string', pattern: '^[1-9]\\d*$' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateClientRequest' } } },
          },
          responses: {
            '200': { description: 'Updated merchant account.', headers: RATE_LIMIT_HEADERS },
            '404': { description: 'Client not found in this organization.' },
            '409': { description: 'Client code already exists in this organization.' },
            ...ERROR_RESPONSES,
          },
        },
        patch: {
          tags: ['Clients'],
          summary: 'Update a merchant account',
          description: 'Requires scope `clients:write`. Partially updates merchant contact, pickup, or billing address fields.',
          security: API_KEY_SECURITY,
          parameters: [{ name: 'clientId', in: 'path', required: true, schema: { type: 'string', pattern: '^[1-9]\\d*$' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateClientRequest' } } },
          },
          responses: {
            '200': { description: 'Updated merchant account.', headers: RATE_LIMIT_HEADERS },
            '404': { description: 'Client not found in this organization.' },
            '409': { description: 'Client code already exists in this organization.' },
            ...ERROR_RESPONSES,
          },
        },
      },
      '/drivers': {
        get: {
          tags: ['Drivers'],
          summary: 'List organization drivers (operational view)',
          description: 'Requires scope `drivers:read`. Returns operational courier status, zone, and capacity; sensitive HR, national ID, and payroll fields are omitted.',
          security: API_KEY_SECURITY,
          parameters: [
            { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
            { name: 'status', in: 'query', schema: { type: 'string', default: 'all' } },
            { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
            { name: 'pageSize', in: 'query', schema: { type: 'integer', enum: [10, 25, 50], default: 10 } },
          ],
          responses: {
            '200': { description: 'Paginated operational driver list.', headers: RATE_LIMIT_HEADERS },
            ...ERROR_RESPONSES,
          },
        },
      },
      '/assets': {
        get: {
          tags: ['Assets'],
          summary: 'List fleet assets',
          description: 'Requires scope `assets:read`. Lists vehicles and equipment with current condition and custody holder.',
          security: API_KEY_SECURITY,
          parameters: [
            { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
            { name: 'status', in: 'query', schema: { type: 'string', default: 'all' } },
            { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
            { name: 'pageSize', in: 'query', schema: { type: 'integer', enum: [10, 25, 50], default: 10 } },
          ],
          responses: {
            '200': { description: 'Paginated fleet asset list.', headers: RATE_LIMIT_HEADERS },
            ...ERROR_RESPONSES,
          },
        },
      },
    },
  };
}

