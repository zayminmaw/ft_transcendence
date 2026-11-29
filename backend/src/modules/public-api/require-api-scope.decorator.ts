import { SetMetadata } from '@nestjs/common';
import type { PublicApiScope } from './constants';

export const REQUIRED_API_SCOPE = 'public_api_required_scope';

export const RequireApiScope = (scope: PublicApiScope) => SetMetadata(REQUIRED_API_SCOPE, scope);

