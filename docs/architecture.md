# Architecture

A short overview of how Transcend is built. The [main README](../README.md) covers setup, the tech stack and the database tables.

## Overview

```text
Browser ──HTTPS──▶ NGINX ──┬──▶ React app (static files)
                           └──▶ /api ──▶ NestJS API ──▶ MariaDB
                                          │
                                          ├── Socket.IO (live updates, presence)
                                          └── File storage (uploads volume)
```

- **Frontend:** React, Vite and TypeScript, styled with Tailwind CSS and daisyUI. TanStack Query handles server data.
- **Backend:** NestJS with TypeORM. Each business area (parcels, billing, clients, drivers, assets, …) is its own module under `backend/src/modules`.
- **Database:** MariaDB. The schema is created and changed only by the migrations in `backend/src/database/migrations`.
- **Proxy:** NGINX serves the app over HTTPS, redirects HTTP to HTTPS and forwards `/api` and websockets to the API.

Everything runs with Docker Compose (`docker/docker-compose.yml`).

## Companies and access

- Every company (tenant) has its own data. Each request names the company in the `X-Organization-Id` header, and the API checks that the user is an active member of that company and that the company is active.
- Each member has one role per company, and each role has a set of permissions (for example `parcels.dispatch` or `billing.reconcile_cod`). Every endpoint declares the permission it needs.
- Drivers only reach parcels assigned to them.
- Platform administration is separate from company roles and does not give access to company records.

## Sign-in and sessions

- Passwords are hashed with Argon2id.
- A short-lived access token is sent with each request. A refresh token in an HttpOnly cookie gets a new one; refresh tokens rotate, and reusing an old one ends the session.
- 42 OAuth signs in an existing account with the same email. It never creates accounts.

## Money

- Amounts use `DECIMAL` columns, never floating point.
- Each merchant has a ledger. Every balance change (COD credit, delivery fee, payout) is a ledger line written in the same database transaction as the action that caused it, together with its audit record. Either everything is saved or nothing is.

## Live updates

The browser keeps one Socket.IO connection per selected company. When a record is created, updated or deleted, members who may see it are told to refresh. The same connection drives contact presence (Online / Offline / Suspended).

## Files

Uploads (proof of delivery, avatars) are stored on disk under a random name in a per-company folder, and their details are kept in the `storage_files` table. File types are checked, and files are served through signed links that expire after a few minutes.

## Audit

Changes, sign-ins and refused requests are written to an append-only audit log. Entries are kept for 90 to 365 days depending on their type.

## Public API

External systems use the `/api/v1` endpoints with an API key instead of a user session. See [Public API](public-api.md).
