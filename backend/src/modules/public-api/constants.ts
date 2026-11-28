export const API_KEY_PREFIX = 'trc_live_';
export const API_KEY_RAW_PATTERN = /^trc_live_[a-f0-9]{48}$/;

export const PUBLIC_API_SCOPES = [
  'parcels:read',
  'parcels:write',
  'clients:read',
  'clients:write',
  'drivers:read',
  'assets:read',
] as const;

export type PublicApiScope = (typeof PUBLIC_API_SCOPES)[number];

export const DEFAULT_RATE_LIMIT_PER_MINUTE = 60;
export const MIN_RATE_LIMIT_PER_MINUTE = 10;
export const MAX_RATE_LIMIT_PER_MINUTE = 600;
export const PUBLIC_DOCS_RATE_LIMIT_PER_MINUTE = 60;
export const RATE_LIMIT_WINDOW_MS = 60_000;

export const API_KEY_REQUIRED = {
  message: 'An API key is required. Send X-API-Key or Authorization: ApiKey <key>.',
  code: 'API_KEY_REQUIRED',
};
export const API_KEY_INVALID = {
  message: 'The API key is invalid.',
  code: 'API_KEY_INVALID',
};
export const API_KEY_REVOKED = {
  message: 'This API key has been revoked.',
  code: 'API_KEY_REVOKED',
};
export const API_KEY_EXPIRED = {
  message: 'This API key has expired.',
  code: 'API_KEY_EXPIRED',
};
export const ORGANIZATION_INACTIVE = {
  message: 'The organization associated with this API key is not active.',
  code: 'ORGANIZATION_INACTIVE',
};
export const API_KEY_INSUFFICIENT_SCOPE = {
  message: 'This API key does not have the required scope for this operation.',
  code: 'API_KEY_INSUFFICIENT_SCOPE',
};
export const API_RATE_LIMIT_EXCEEDED = {
  message: 'API rate limit exceeded. Wait before retrying.',
  code: 'API_RATE_LIMIT_EXCEEDED',
};
export const API_KEY_NOT_FOUND = {
  message: 'That API key could not be found in this organization.',
  code: 'API_KEY_NOT_FOUND',
};

