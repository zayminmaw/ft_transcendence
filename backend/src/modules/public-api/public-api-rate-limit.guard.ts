import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../common/types/authenticated-request';
import { API_RATE_LIMIT_EXCEEDED, PUBLIC_DOCS_RATE_LIMIT_PER_MINUTE, RATE_LIMIT_WINDOW_MS } from './constants';

interface Bucket {
  count: number;
  resetAt: number;
}

const MAX_BUCKETS = 10_000;
const AUTH_FAILURE_LIMIT_PER_MINUTE = 60;

// Fixed-window per-API-key rate limiter (falls back to client IP for unauthenticated discovery/spec routes).
// Always attaches X-RateLimit-Limit, X-RateLimit-Remaining, and X-RateLimit-Reset headers; adds Retry-After on 429.
@Injectable()
export class PublicApiRateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const key = request.apiKey
      ? `key:${request.apiKey.id}`
      : `ip:${request.ip ?? 'unknown'}`;
    const limit = request.apiKey
      ? request.apiKey.rateLimitPerMinute
      : PUBLIC_DOCS_RATE_LIMIT_PER_MINUTE;

    this.consume(context, key, limit);
    return true;
  }

  checkAuthentication(context: ExecutionContext): void {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const bucket = this.buckets.get(`auth-ip:${request.ip ?? 'unknown'}`);
    if (bucket && bucket.resetAt > Date.now() && bucket.count >= AUTH_FAILURE_LIMIT_PER_MINUTE) {
      this.headers(context, bucket, AUTH_FAILURE_LIMIT_PER_MINUTE);
      this.refuse(context, bucket);
    }
  }

  recordAuthenticationFailure(context: ExecutionContext): void {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    this.consume(context, `auth-ip:${request.ip ?? 'unknown'}`, AUTH_FAILURE_LIMIT_PER_MINUTE);
  }

  private consume(context: ExecutionContext, key: string, limit: number): void {
    const now = Date.now();
    this.evictExpiredIfNeeded(now);

    let bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
      this.buckets.set(key, bucket);
    }

    bucket.count += 1;
    this.headers(context, bucket, limit);
    if (bucket.count > limit) this.refuse(context, bucket);
  }

  private headers(context: ExecutionContext, bucket: Bucket, limit: number): void {
    const response = context.switchToHttp().getResponse<Response>();
    const remaining = Math.max(0, limit - bucket.count);
    const resetEpochSeconds = Math.ceil(bucket.resetAt / 1000);

    response.setHeader('X-RateLimit-Limit', String(limit));
    response.setHeader('X-RateLimit-Remaining', String(remaining));
    response.setHeader('X-RateLimit-Reset', String(resetEpochSeconds));
  }

  private refuse(context: ExecutionContext, bucket: Bucket): never {
    const response = context.switchToHttp().getResponse<Response>();
    response.setHeader('Retry-After', String(Math.max(1, Math.ceil((bucket.resetAt - Date.now()) / 1000))));
    throw new HttpException(API_RATE_LIMIT_EXCEEDED, HttpStatus.TOO_MANY_REQUESTS);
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

