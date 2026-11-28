import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../common/types/authenticated-request';
import { API_RATE_LIMIT_EXCEEDED, PUBLIC_DOCS_RATE_LIMIT_PER_MINUTE, RATE_LIMIT_WINDOW_MS } from './constants';

interface Bucket {
  count: number;
  resetAt: number;
}

const MAX_BUCKETS = 10_000;

// Fixed-window per-API-key rate limiter (falls back to client IP for unauthenticated discovery/spec routes).
// Always attaches X-RateLimit-Limit, X-RateLimit-Remaining, and X-RateLimit-Reset headers; adds Retry-After on 429.
@Injectable()
export class PublicApiRateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>();

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const request = http.getRequest<AuthenticatedRequest>();
    const response = http.getResponse<Response>();

    const key = request.apiKey
      ? `key:${request.apiKey.id}`
      : `ip:${request.ip ?? 'unknown'}`;
    const limit = request.apiKey
      ? request.apiKey.rateLimitPerMinute
      : PUBLIC_DOCS_RATE_LIMIT_PER_MINUTE;

    const now = Date.now();
    this.evictExpiredIfNeeded(now);

    let bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
      this.buckets.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, limit - bucket.count);
    const resetEpochSeconds = Math.ceil(bucket.resetAt / 1000);

    response.setHeader('X-RateLimit-Limit', String(limit));
    response.setHeader('X-RateLimit-Remaining', String(remaining));
    response.setHeader('X-RateLimit-Reset', String(resetEpochSeconds));

    if (bucket.count > limit) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      response.setHeader('Retry-After', String(retryAfterSeconds));
      throw new HttpException(API_RATE_LIMIT_EXCEEDED, HttpStatus.TOO_MANY_REQUESTS);
    }

    return true;
  }

  reset(): void {
    this.buckets.clear();
  }

  private evictExpiredIfNeeded(now: number): void {
    if (this.buckets.size < MAX_BUCKETS) return;
    for (const [k, bucket] of this.buckets.entries()) {
      if (bucket.resetAt <= now) this.buckets.delete(k);
    }
  }
}

