import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedRequest } from '../../common/types/authenticated-request';
import { ApiKeysService } from './api-keys.service';
import { API_KEY_INSUFFICIENT_SCOPE, API_KEY_REQUIRED, type PublicApiScope } from './constants';
import { REQUIRED_API_SCOPE } from './require-api-scope.decorator';
import { PublicApiRateLimitGuard } from './public-api-rate-limit.guard';

function extractApiKey(request: AuthenticatedRequest): string | null {
  const header = request.headers['x-api-key'];
  if (typeof header === 'string' && header.trim().length > 0) return header.trim();
  const auth = request.headers.authorization;
  if (typeof auth === 'string') {
    const match = /^ApiKey\s+(\S+)$/i.exec(auth.trim());
    if (match) return match[1];
  }
  return null;
}

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly apiKeys: ApiKeysService,
    private readonly rateLimit: PublicApiRateLimitGuard,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    // Refuse repeated authentication failures by IP before another key-hash database lookup.
    this.rateLimit.checkAuthentication(context);
    let apiKey;
    try {
      const rawKey = extractApiKey(request);
      if (!rawKey) throw new UnauthorizedException(API_KEY_REQUIRED);
      apiKey = await this.apiKeys.authenticate(rawKey);
    } catch (error) {
      if (error instanceof UnauthorizedException || error instanceof ForbiddenException) {
        this.rateLimit.recordAuthenticationFailure(context);
      }
      throw error;
    }
    request.apiKey = apiKey;
    // Authenticated refusals (including missing scopes) count against the key's budget too.
    this.rateLimit.canActivate(context);
    const requiredScope = this.reflector.getAllAndOverride<PublicApiScope | undefined>(REQUIRED_API_SCOPE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredScope && !apiKey.scopes.includes(requiredScope)) {
      throw new ForbiddenException(API_KEY_INSUFFICIENT_SCOPE);
    }

    return true;
  }
}

