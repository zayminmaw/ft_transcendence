import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectThrottlerStorage, ThrottlerGuard, type ThrottlerStorage } from '@nestjs/throttler';

const MINUTE = 60_000;

// Per-IP limit for the public tracking page, so nobody can try many tracking numbers. It has its own options, so the
// sign-in limits don't apply; only the counter storage from the auth module's ThrottlerModule is shared.
@Injectable()
export class TrackingThrottlerGuard extends ThrottlerGuard {
  // Both parameters need explicit tokens: ThrottlerGuard's @InjectThrottlerOptions/@InjectThrottlerStorage are
  // inherited by position and would otherwise inject the module options as the first argument.
  constructor(@InjectThrottlerStorage() storage: ThrottlerStorage, @Inject(Reflector) reflector: Reflector) {
    super({ throttlers: [{ name: 'tracking', ttl: MINUTE, limit: 30 }] }, storage, reflector);
  }

  protected async throwThrottlingException(): Promise<void> {
    throw new HttpException(
      { message: 'Too many lookups. Wait a minute and try again.', code: 'TRACKING_TOO_MANY_LOOKUPS' },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
