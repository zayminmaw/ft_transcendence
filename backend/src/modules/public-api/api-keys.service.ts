import { createHash, randomBytes } from 'node:crypto';
import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { RequestMeta } from '../../common/context/request-meta';
import { ID_PATTERN } from '../../common/ids';
import type { ApiKeyContext, TenantContext } from '../../common/types/authenticated-request';
import { AuditService } from '../audit';
import { ApiKeysRepository, type ApiKeyView } from './api-keys.repository';
import {
  API_KEY_EXPIRED, API_KEY_INVALID, API_KEY_NOT_FOUND, API_KEY_PREFIX, API_KEY_RAW_PATTERN, API_KEY_REVOKED,
  DEFAULT_RATE_LIMIT_PER_MINUTE, ORGANIZATION_INACTIVE,
} from './constants';
import type { CreateApiKeyDto } from './dto/api-key.dto';

export interface ApiKeysActor {
  tenant: TenantContext;
  userId: string;
  meta: RequestMeta;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const LAST_USED_TOUCH_INTERVAL_MS = 60_000;

export function hashApiKey(rawKey: string): string {
  return createHash('sha256').update(rawKey).digest('hex');
}

export function generateRawApiKey(): { rawKey: string; keyPrefix: string; keyHash: string } {
  const secretHex = randomBytes(24).toString('hex');
  const rawKey = `${API_KEY_PREFIX}${secretHex}`;
  const keyPrefix = rawKey.slice(0, API_KEY_PREFIX.length + 8);
  const keyHash = hashApiKey(rawKey);
  return { rawKey, keyPrefix, keyHash };
}

function auditSnapshot(key: ApiKeyView) {
  return {
    name: key.name,
    keyPrefix: key.keyPrefix,
    scopes: key.scopes,
    rateLimitPerMinute: key.rateLimitPerMinute,
    expiresAt: key.expiresAt,
    revokedAt: key.revokedAt,
  };
}

@Injectable()
export class ApiKeysService {
  private readonly lastTouchedAt = new Map<string, number>();

  constructor(
    private readonly keys: ApiKeysRepository,
    private readonly audit: AuditService,
  ) {}

  list(organizationId: string): Promise<ApiKeyView[]> {
    return this.keys.list(organizationId);
  }

  async create(actor: ApiKeysActor, dto: CreateApiKeyDto): Promise<{ apiKey: ApiKeyView; key: string }> {
    const { rawKey, keyPrefix, keyHash } = generateRawApiKey();
    const rateLimitPerMinute = dto.rateLimitPerMinute ?? DEFAULT_RATE_LIMIT_PER_MINUTE;
    const expiresAt = typeof dto.expiresInDays === 'number' ? new Date(Date.now() + dto.expiresInDays * DAY_MS) : null;
    const apiKey = await this.keys.create(
      {
        organizationId: actor.tenant.organizationId,
        createdByUserId: actor.userId,
        name: dto.name,
        keyPrefix,
        keyHash,
        scopes: dto.scopes,
        rateLimitPerMinute,
        expiresAt,
      },
      (manager, created) => this.audit.record(manager, {
        module: 'public_api',
        action: 'create',
        resourceType: 'api_key',
        recordId: created.id,
        resourceLabel: `${created.name} (${created.keyPrefix})`,
        organizationId: actor.tenant.organizationId,
        actorId: actor.userId,
        before: null,
        after: auditSnapshot(created),
        meta: actor.meta,
      }),
    );
    return { apiKey, key: rawKey };
  }

  async revoke(actor: ApiKeysActor, id: string): Promise<void> {
    if (!ID_PATTERN.test(id)) throw new NotFoundException(API_KEY_NOT_FOUND);
    const result = await this.keys.revoke(
      actor.tenant.organizationId,
      id,
      (manager, before, after) => this.audit.record(manager, {
        module: 'public_api',
        action: 'revoke',
        resourceType: 'api_key',
        recordId: before.id,
        resourceLabel: `${before.name} (${before.keyPrefix})`,
        organizationId: actor.tenant.organizationId,
        actorId: actor.userId,
        before: auditSnapshot(before),
        after: auditSnapshot(after),
        meta: actor.meta,
      }),
    );
    if (result === 'not_found') throw new NotFoundException(API_KEY_NOT_FOUND);
  }

  async authenticate(rawKey: string): Promise<ApiKeyContext> {
    if (!API_KEY_RAW_PATTERN.test(rawKey)) throw new UnauthorizedException(API_KEY_INVALID);
    const stored = await this.keys.findByHash(hashApiKey(rawKey));
    if (!stored) throw new UnauthorizedException(API_KEY_INVALID);
    if (stored.revokedAt) throw new UnauthorizedException(API_KEY_REVOKED);
    if (stored.expiresAt && stored.expiresAt.getTime() <= Date.now()) throw new UnauthorizedException(API_KEY_EXPIRED);
    if (!stored.organizationActive) throw new ForbiddenException(ORGANIZATION_INACTIVE);

    // last_used_at is written at most once a minute per key, without waiting, so a busy key doesn't write on every
    // request.
    const now = Date.now();
    const lastTouch = this.lastTouchedAt.get(stored.id) ?? 0;
    if (now - lastTouch >= LAST_USED_TOUCH_INTERVAL_MS) {
      this.lastTouchedAt.set(stored.id, now);
      void this.keys.touchLastUsed(stored.id).catch(() => {});
    }

    return {
      id: stored.id,
      organizationId: stored.organizationId,
      createdByUserId: stored.createdByUserId,
      name: stored.name,
      keyPrefix: stored.keyPrefix,
      scopes: stored.scopes,
      rateLimitPerMinute: stored.rateLimitPerMinute,
    };
  }
}

