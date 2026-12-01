# Transcend Public API (v1)

The **Transcend Public API** provides organization-scoped programmatic access to shipment waybills, merchant accounts, operational courier rosters, and fleet assets.

- **Base URL (Docker HTTPS):** `https://localhost/api/v1`
- **Interactive Docs UI:** `https://localhost/api-docs`
- **OpenAPI 3.1.0 Spec:** `GET /api/v1/openapi.json`
- **Discovery Metadata:** `GET /api/v1`

---

## Authentication

All data endpoints require an active organization API key created by a Tenant Admin (`org_admin`) in **People & access → API keys** (`/app/:companySlug/rbac/api-keys`, backed by `POST /api/api-keys`).

Send your key in **either** header:

```http
X-API-Key: trc_live_<48-hex-characters>
```

or:

```http
Authorization: ApiKey trc_live_<48-hex-characters>
```

### Security Properties
- **Hashed at rest:** Only a SHA-256 hash and display prefix (`trc_live_xxxxxxxx`) are stored in MariaDB; the raw key is returned once upon creation.
- **Strict tenant isolation:** Every key is bound to one organization. Cross-organization IDs always return `404`. Suspended organizations return `403 ORGANIZATION_INACTIVE`.
- **Least-privilege scopes:** Keys only perform actions explicitly included in their `scopes` list (`403 API_KEY_INSUFFICIENT_SCOPE` otherwise).
- **Sensitive field redaction:** The Public API never exposes HR payroll, national IDs, IBANs, passwords, refresh tokens, or internal merchant financial balances.
- **Audit logging:** Every write performed through `/api/v1/*` is recorded in `audit_logs` with `source = 'api'`.

### Available Scopes

| Scope | Grants access to |
| --- | --- |
| `parcels:read` | `GET /api/v1/parcels`, `GET /api/v1/parcels/:parcelId` |
| `parcels:write` | `POST /api/v1/parcels`, `PATCH /api/v1/parcels/:parcelId/status`, `DELETE /api/v1/parcels/:parcelId` |
| `clients:read` | `GET /api/v1/clients`, `GET /api/v1/clients/:clientId` |
| `clients:write` | `POST /api/v1/clients`, `PUT /api/v1/clients/:clientId`, `PATCH /api/v1/clients/:clientId` |
| `drivers:read` | `GET /api/v1/drivers` |
| `assets:read` | `GET /api/v1/assets` |

---

## Rate Limiting

Failed key authentication is limited to 60 attempts per minute per visitor IP. Further attempts return `429` before another key lookup until that window resets. Authenticated requests, including insufficient-scope refusals, consume the key's configured budget. Successful authentication does not consume the IP failure budget.

Every Public API response includes standard rate-limit headers for the current 60-second window:

| Header | Description |
| --- | --- |
| `X-RateLimit-Limit` | Maximum requests allowed per minute for the key (configurable `10–600`, default `60`; `60` per IP on discovery endpoints). |
| `X-RateLimit-Remaining` | Requests remaining in the current window. |
| `X-RateLimit-Reset` | Unix timestamp (seconds) when the window resets. |
| `Retry-After` | Included on `429 Too Many Requests` responses (seconds until reset). |

When exceeded, the API returns `429 Too Many Requests`:

```json
{
  "statusCode": 429,
  "message": "API rate limit exceeded. Wait before retrying.",
  "code": "API_RATE_LIMIT_EXCEEDED",
  "timestamp": "2026-11-28T16:00:00.000Z"
}
```

---

## Endpoints

| Method | Path | Scope | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1` | Public | API version, auth formats, docs URL, and available scopes |
| `GET` | `/api/v1/openapi.json` | Public | Machine-readable OpenAPI 3.1.0 JSON schema |
| `GET` | `/api/v1/parcels` | `parcels:read` | List organization parcels (search, queue, sort, pagination) |
| `GET` | `/api/v1/parcels/:parcelId` | `parcels:read` | Retrieve one parcel with its event timeline |
| `POST` | `/api/v1/parcels` | `parcels:write` | Create a parcel waybill (`TRC-...`) in `pickup_scheduled` |
| `PATCH` | `/api/v1/parcels/:parcelId/status` | `parcels:write` | Advance parcel lifecycle (`picked_up`, `in_hub_sorted`, `failed_attempt`, `returned_to_sender`) |
| `DELETE` | `/api/v1/parcels/:parcelId` | `parcels:write` | Cancel a parcel still in `pickup_scheduled` status (`204 No Content`) |
| `GET` | `/api/v1/clients` | `clients:read` | List merchant accounts (search, status, sort, pagination) |
| `GET` | `/api/v1/clients/:clientId` | `clients:read` | Retrieve one merchant account |
| `POST` | `/api/v1/clients` | `clients:write` | Create a new merchant account |
| `PUT` | `/api/v1/clients/:clientId` | `clients:write` | Update an existing merchant account |
| `PATCH` | `/api/v1/clients/:clientId` | `clients:write` | Partially update an existing merchant account |
| `GET` | `/api/v1/drivers` | `drivers:read` | List operational courier roster (no HR/payroll fields) |
| `GET` | `/api/v1/assets` | `assets:read` | List fleet vehicles and equipment |

### Error Codes

| HTTP Status | `code` | Meaning |
| --- | --- | --- |
| `400` | — | Invalid query/body payload (class-validator errors) |
| `401` | `API_KEY_REQUIRED` | Missing `X-API-Key` and `Authorization: ApiKey` headers |
| `401` | `API_KEY_INVALID` | Malformed or unknown API key |
| `401` | `API_KEY_REVOKED` | API key was revoked by a Tenant Admin |
| `401` | `API_KEY_EXPIRED` | API key passed its `expiresAt` timestamp |
| `403` | `ORGANIZATION_INACTIVE` | Organization is suspended |
| `403` | `API_KEY_INSUFFICIENT_SCOPE` | Key lacks the required scope for the endpoint |
| `404` | `PARCEL_NOT_FOUND` / `CLIENT_NOT_FOUND` | Resource does not exist in the key's organization |
| `409` | `PARCEL_CANNOT_CANCEL` / `PARCEL_WRONG_STATUS` / `CLIENT_CODE_TAKEN` | Domain state or uniqueness conflict |
| `429` | `API_RATE_LIMIT_EXCEEDED` | Key or IP exceeded its per-minute rate limit |

---

## Test Examples (`curl`)

*(Add `-k` when testing against the local self-signed Docker HTTPS certificate on `https://localhost`.)*

### 1. Inspect API Discovery & OpenAPI Spec

```sh
curl -k https://localhost/api/v1
curl -k https://localhost/api/v1/openapi.json | head -n 30
```

### 2. List Clients

```sh
export API_KEY="trc_live_your_key_here"

curl -k -i \
  -H "X-API-Key: $API_KEY" \
  "https://localhost/api/v1/clients?status=active&page=1&pageSize=10"
```

### 3. Create a Merchant Client

```sh
curl -k -X POST https://localhost/api/v1/clients \
  -H "X-API-Key: $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "clientCode": "MER-API-01",
    "businessName": "Cedar Books Co.",
    "contactPersonName": "Tariq Mansour",
    "mobile1": "+962795551234",
    "email": "ops@cedarbooks.example",
    "billingAddress": "15 King Hussein St, Amman",
    "defaultPickupAddress": "Warehouse 4, Sahab Industrial Park"
  }'
```

### 4. Create a Parcel Waybill

```sh
curl -k -X POST https://localhost/api/v1/parcels \
  -H "Authorization: ApiKey $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "clientId": "1",
    "recipientName": "Nadia Haddad",
    "recipientPhone": "+962791234567",
    "deliveryAddress": "42 Rainbow St, Apt 3B",
    "deliveryCityZone": "Central Amman",
    "weightKg": "1.50",
    "isFragile": false,
    "deliveryFee": "4.50",
    "codAmount": "25.00",
    "notes": "Call before arrival"
  }'
```

### 5. Advance Parcel Status (`pickup_scheduled` → `picked_up`)

```sh
curl -k -X PATCH https://localhost/api/v1/parcels/123/status \
  -H "X-API-Key: $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "picked_up",
    "notes": "Collected from merchant warehouse"
  }'
```

### 6. Cancel an Unpicked Parcel (`pickup_scheduled` only)

```sh
curl -k -i -X DELETE https://localhost/api/v1/parcels/124 \
  -H "X-API-Key: $API_KEY"
```

### 7. List Drivers & Fleet Assets

```sh
curl -k -H "X-API-Key: $API_KEY" "https://localhost/api/v1/drivers?page=1&pageSize=10"
curl -k -H "X-API-Key: $API_KEY" "https://localhost/api/v1/assets?page=1&pageSize=10"
```

