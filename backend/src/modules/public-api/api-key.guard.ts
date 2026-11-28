import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedRequest } from '../../common/types/authenticated-request';
import { ApiKeysService } from './api-keys.service';
import { API_KEY_INSUFFICIENT_SCOPE, API_KEY_REQUIRED, type PublicApiScope } from './constants';
import { REQUIRED_API_SCOPE } from './require-api-scope.decorator';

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
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const rawKey = extractApiKey(request);
    if (!rawKey) throw new UnauthorizedException(API_KEY_REQUIRED);

    const apiKey = await this.apiKeys.authenticate(rawKey);
    const requiredScope = this.reflector.getAllAndOverride<PublicApiScope | undefined>(REQUIRED_API_SCOPE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredScope && !apiKey.scopes.includes(requiredScope)) {
      throw new ForbiddenException(API_KEY_INSUFFICIENT_SCOPE);
    }

    request.apiKey = apiKey;
    return true;
  }
}

