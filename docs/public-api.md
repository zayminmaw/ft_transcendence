# Public API (v1)

Lets other systems read and write a company's parcels, merchants, drivers and assets.

- **Base URL:** `https://localhost/api/v1`
- **Interactive docs:** `https://localhost/api-docs`
- **OpenAPI spec:** `GET /api/v1/openapi.json`

## API keys

A Tenant Admin creates keys in **People & access → API keys**. The key is shown only once. Send it in either header:

```http
X-API-Key: trc_live_...
Authorization: ApiKey trc_live_...
```

Each key belongs to one company and can only do what its scopes allow:

| Scope | Allows |
| --- | --- |
| `parcels:read` | List and view parcels |
| `parcels:write` | Create parcels, change their status, cancel them |
| `clients:read` | List and view merchants |
| `clients:write` | Create and update merchants |
| `drivers:read` | List drivers |
| `assets:read` | List vehicles and equipment |

The API never returns payroll, national IDs, bank details, passwords or merchant balances. Every write is recorded in the audit trail.

## Endpoints

| Method | Path | Scope |
| --- | --- | --- |
| `GET` | `/api/v1` | none |
| `GET` | `/api/v1/openapi.json` | none |
| `GET` | `/api/v1/parcels` | `parcels:read` |
| `GET` | `/api/v1/parcels/:parcelId` | `parcels:read` |
| `POST` | `/api/v1/parcels` | `parcels:write` |
| `PATCH` | `/api/v1/parcels/:parcelId/status` | `parcels:write` |
| `DELETE` | `/api/v1/parcels/:parcelId` | `parcels:write` |
| `GET` | `/api/v1/clients` | `clients:read` |
| `GET` | `/api/v1/clients/:clientId` | `clients:read` |
| `POST` | `/api/v1/clients` | `clients:write` |
| `PUT` | `/api/v1/clients/:clientId` | `clients:write` |
| `PATCH` | `/api/v1/clients/:clientId` | `clients:write` |
| `GET` | `/api/v1/drivers` | `drivers:read` |
| `GET` | `/api/v1/assets` | `assets:read` |

Notes:

- New parcels start as `pickup_scheduled`. The status endpoint accepts `picked_up`, `in_hub_sorted`, `failed_attempt` and `returned_to_sender`.
- Only a parcel still in `pickup_scheduled` can be cancelled (`DELETE`).

## Rate limits

Each key has a limit per minute (10–600, default 60). Every response has `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset` headers. Going over returns `429` with a `Retry-After` header.

## Errors

Errors are JSON with a `code`:

| Status | Codes |
| --- | --- |
| `400` | Invalid query or body |
| `401` | `API_KEY_REQUIRED`, `API_KEY_INVALID`, `API_KEY_REVOKED`, `API_KEY_EXPIRED` |
| `403` | `ORGANIZATION_INACTIVE`, `API_KEY_INSUFFICIENT_SCOPE` |
| `404` | `PARCEL_NOT_FOUND`, `CLIENT_NOT_FOUND` |
| `409` | `PARCEL_CANNOT_CANCEL`, `PARCEL_WRONG_STATUS`, `CLIENT_CODE_TAKEN` |
| `429` | `API_RATE_LIMIT_EXCEEDED` |

## Examples

Add `-k` for the local self-signed certificate.

```sh
export API_KEY="trc_live_your_key_here"

# List merchants
curl -k -H "X-API-Key: $API_KEY" "https://localhost/api/v1/clients?page=1&pageSize=10"

# Create a parcel
curl -k -X POST https://localhost/api/v1/parcels \
  -H "X-API-Key: $API_KEY" -H "Content-Type: application/json" \
  -d '{
    "clientId": "1",
    "recipientName": "Nadia Haddad",
    "recipientPhone": "+962791234567",
    "deliveryAddress": "42 Rainbow St, Apt 3B",
    "deliveryCityZone": "Central Amman",
    "weightKg": "1.50",
    "isFragile": false,
    "deliveryFee": "4.50",
    "codAmount": "25.00"
  }'

# Mark it picked up
curl -k -X PATCH https://localhost/api/v1/parcels/123/status \
  -H "X-API-Key: $API_KEY" -H "Content-Type: application/json" \
  -d '{ "status": "picked_up" }'
```
