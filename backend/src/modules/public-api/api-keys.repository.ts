import { Injectable } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';
import type { PublicApiScope } from './constants';

export type ApiKeyStatus = 'active' | 'expired' | 'revoked';

export interface ApiKeyView {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: PublicApiScope[];
  rateLimitPerMinute: number;
  status: ApiKeyStatus;
  createdBy: { userId: string; username: string; displayName: string | null };
  lastUsedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface StoredApiKeyAuth {
  id: string;
  organizationId: string;
  organizationActive: boolean;
  createdByUserId: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  rateLimitPerMinute: number;
  expiresAt: Date | null;
  revokedAt: Date | null;
}

type Row = Record<string, string | number | Date | null>;

function parseScopes(raw: unknown): PublicApiScope[] {
  if (Array.isArray(raw)) return raw.filter((item): item is PublicApiScope => typeof item === 'string');
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((item): item is PublicApiScope => typeof item === 'string');
    } catch {
      return [];
    }
  }
  return [];
}

function iso(value: Row[string]): string | null {
  if (value === null || value === undefined) return null;
  return new Date(value as string | Date).toISOString();
}

function computeStatus(revokedAt: Date | null, expiresAt: Date | null, now = new Date()): ApiKeyStatus {
  if (revokedAt) return 'revoked';
  if (expiresAt && expiresAt.getTime() <= now.getTime()) return 'expired';
  return 'active';
}

function toView(row: Row): ApiKeyView {
  const revokedAt = row.revokedAt ? new Date(row.revokedAt as string | Date) : null;
  const expiresAt = row.expiresAt ? new Date(row.expiresAt as string | Date) : null;
  return {
    id: String(row.id),
    name: String(row.name),
    keyPrefix: String(row.keyPrefix),
    scopes: parseScopes(row.scopes),
    rateLimitPerMinute: Number(row.rateLimitPerMinute),
    status: computeStatus(revokedAt, expiresAt),
    createdBy: {
      userId: String(row.createdByUserId),
      username: String(row.createdByUsername),
      displayName: row.createdByDisplayName === null ? null : String(row.createdByDisplayName),
    },
    lastUsedAt: iso(row.lastUsedAt),
    expiresAt: iso(row.expiresAt),
    revokedAt: iso(row.revokedAt),
    createdAt: new Date(row.createdAt as string | Date).toISOString(),
  };
}

const SELECT_VIEW = `
  SELECT k.id, k.name, k.key_prefix AS keyPrefix, k.scopes, k.rate_limit_per_minute AS rateLimitPerMinute,
         k.last_used_at AS lastUsedAt, k.expires_at AS expiresAt, k.revoked_at AS revokedAt, k.created_at AS createdAt,
         creator.id AS createdByUserId, creator.username AS createdByUsername, creator.display_name AS createdByDisplayName
    FROM api_keys k
    JOIN users creator ON creator.id = k.created_by_user_id`;

@Injectable()
export class ApiKeysRepository {
  constructor(private readonly database: DataSource) {}

  async list(organizationId: string): Promise<ApiKeyView[]> {
    const rows: Row[] = await this.database.query(
      `${SELECT_VIEW} WHERE k.organization_id = ? ORDER BY k.created_at DESC, k.id DESC`,
      [organizationId],
    );
    return rows.map(toView);
  }

  async create(
    values: {
      organizationId: string;
      createdByUserId: string;
      name: string;
      keyPrefix: string;
      keyHash: string;
      scopes: PublicApiScope[];
      rateLimitPerMinute: number;
      expiresAt: Date | null;
    },
    audit: (manager: EntityManager, created: ApiKeyView) => Promise<void>,
  ): Promise<ApiKeyView> {
    return this.database.transaction(async (manager) => {
      const insert = await manager.query(
        `INSERT INTO api_keys (organization_id, created_by_user_id, name, key_prefix, key_hash, scopes, rate_limit_per_minute, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          values.organizationId,
          values.createdByUserId,
          values.name,
          values.keyPrefix,
          values.keyHash,
          JSON.stringify(values.scopes),
          values.rateLimitPerMinute,
          values.expiresAt,
        ],
      );
      const id = String(insert.insertId);
      const [row]: Row[] = await manager.query(`${SELECT_VIEW} WHERE k.id = ? AND k.organization_id = ?`, [id, values.organizationId]);
      const created = toView(row);
      await audit(manager, created);
      return created;
    });
  }

  async revoke(
    organizationId: string,
    id: string,
    audit: (manager: EntityManager, before: ApiKeyView, after: ApiKeyView) => Promise<void>,
  ): Promise<'revoked' | 'already_revoked' | 'not_found'> {
    return this.database.transaction(async (manager) => {
      const [existing]: Row[] = await manager.query(
        `${SELECT_VIEW} WHERE k.id = ? AND k.organization_id = ? FOR UPDATE`,
        [id, organizationId],
      );
      if (!existing) return 'not_found';
      const before = toView(existing);
      if (before.revokedAt) return 'already_revoked';
      const now = new Date();
      await manager.query('UPDATE api_keys SET revoked_at = ? WHERE id = ? AND organization_id = ?', [now, id, organizationId]);
      const after: ApiKeyView = { ...before, revokedAt: now.toISOString(), status: 'revoked' };
      await audit(manager, before, after);
      return 'revoked';
    });
  }

  async findByHash(keyHash: string): Promise<StoredApiKeyAuth | null> {
    const [row]: Row[] = await this.database.query(
      `SELECT k.id, k.organization_id AS organizationId, org.is_active AS organizationActive,
              k.created_by_user_id AS createdByUserId, k.name, k.key_prefix AS keyPrefix,
              k.scopes, k.rate_limit_per_minute AS rateLimitPerMinute,
              k.expires_at AS expiresAt, k.revoked_at AS revokedAt
         FROM api_keys k
         JOIN organizations org ON org.id = k.organization_id
        WHERE k.key_hash = ?
        LIMIT 1`,
      [keyHash],
    );
    if (!row) return null;
    return {
      id: String(row.id),
      organizationId: String(row.organizationId),
      organizationActive: Boolean(row.organizationActive),
      createdByUserId: String(row.createdByUserId),
      name: String(row.name),
      keyPrefix: String(row.keyPrefix),
      scopes: parseScopes(row.scopes),
      rateLimitPerMinute: Number(row.rateLimitPerMinute),
      expiresAt: row.expiresAt ? new Date(row.expiresAt as string | Date) : null,
      revokedAt: row.revokedAt ? new Date(row.revokedAt as string | Date) : null,
    };
  }

  async touchLastUsed(id: string): Promise<void> {
    await this.database.query('UPDATE api_keys SET last_used_at = CURRENT_TIMESTAMP WHERE id = ?', [id]);
  }
}

