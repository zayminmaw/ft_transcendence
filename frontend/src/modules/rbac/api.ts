import { apiDownload, apiRequest } from '@services/api-client';

// /api/members: the people of the company that is open (the API client sends its X-Organization-Id).
export type Member = {
	userId: string;
	username: string;
	email: string;
	// The name the person chose on their profile; null shows the username.
	displayName: string | null;
	role: { code: string; name: string };
	isActive: boolean;
	lastLoginAt: string | null;
	mustChangePassword: boolean;
};
export type AssignableRole = { code: string; name: string; description: string | null };
export type NewMember = { username: string; email: string; password: string; roleCode: string };
// /api/members/roles: what each company role allows (read-only; roles are shared by every company) and how many people
// hold it in this one. scope "assigned_only" means only their own records.
export type RoleOverview = {
	code: string;
	name: string;
	members: number;
	permissions: { code: string; scope: 'all' | 'assigned_only' }[];
};
export type InviteStatus = 'pending' | 'used' | 'expired' | 'revoked';
export type MemberInvite = {
	id: string;
	email: string | null;
	role: { code: string; name: string };
	status: InviteStatus;
	invitedBy: { userId: string; username: string; displayName: string | null };
	usedBy: { userId: string; username: string; displayName: string | null } | null;
	expiresAt: string;
	usedAt: string | null;
	revokedAt: string | null;
	createdAt: string;
};
export type CreateInviteValues = { roleCode: string; email?: string | null };
export type CreateInviteResponse = { invite: MemberInvite; token: string };

export function listMembers() {
	return apiRequest<Member[]>('members');
}

export function listRoleOverview() {
	return apiRequest<RoleOverview[]>('members/roles');
}

export function listAssignableRoles() {
	return apiRequest<AssignableRole[]>('members/assignable-roles');
}

export function createMember(values: NewMember) {
	return apiRequest<Member>('members', { method: 'POST', body: JSON.stringify(values) });
}

export function setMemberActive({ userId, isActive }: { userId: string; isActive: boolean }) {
	return apiRequest<Member>(`members/${encodeURIComponent(userId)}`, {
		method: 'PATCH',
		body: JSON.stringify({ isActive }),
	});
}

// Applies on the person's next request (the API reads the membership's role every time).
export function changeMemberRole({ userId, roleCode }: { userId: string; roleCode: string }) {
	return apiRequest<Member>(`members/${encodeURIComponent(userId)}`, {
		method: 'PATCH',
		body: JSON.stringify({ roleCode }),
	});
}

// The answer is the one-time password: shown once, never stored.
export function resetMemberPassword(userId: string) {
	return apiRequest<{ temporaryPassword: string }>(
		`members/${encodeURIComponent(userId)}/password-reset`,
		{ method: 'POST' },
	);
}

export function listInvites() {
	return apiRequest<MemberInvite[]>('members/invites');
}

export function createInvite(values: CreateInviteValues) {
	return apiRequest<CreateInviteResponse>('members/invites', {
		method: 'POST',
		body: JSON.stringify(values),
	});
}

export function revokeInvite(inviteId: string) {
	return apiRequest<void>(`members/invites/${encodeURIComponent(inviteId)}`, {
		method: 'DELETE',
	});
}

export const EXPORT_SECTIONS = [
	'all',
	'members',
	'clients',
	'drivers',
	'assets',
	'parcels',
	'invoices',
] as const;

export type ExportSection = (typeof EXPORT_SECTIONS)[number];
export type ExportFormat = 'json' | 'csv';

export function downloadCompanyExport({
	format,
	section = 'all',
	slug,
}: {
	format: ExportFormat;
	section?: ExportSection;
	slug?: string;
}) {
	const params = new URLSearchParams({ format });
	if (format === 'csv') params.set('section', section);
	const dateStamp = new Date().toISOString().slice(0, 10);
	const safeSlug = (slug || 'company').toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
	const fallback =
		format === 'json'
			? `${safeSlug}-export-${dateStamp}.json`
			: `${safeSlug}-${section}-${dateStamp}.csv`;
	return apiDownload(`company-export?${params.toString()}`, fallback);
}

export const PUBLIC_API_SCOPES = [
	'parcels:read',
	'parcels:write',
	'clients:read',
	'clients:write',
	'drivers:read',
	'assets:read',
] as const;

export type PublicApiScope = (typeof PUBLIC_API_SCOPES)[number];
export type ApiKeyStatus = 'active' | 'expired' | 'revoked';

export type ApiKeyItem = {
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
};

export type CreateApiKeyValues = {
	name: string;
	scopes: PublicApiScope[];
	rateLimitPerMinute: number;
	expiresInDays: number | null;
};

export type CreateApiKeyResponse = {
	apiKey: ApiKeyItem;
	key: string;
};

export function listApiKeys() {
	return apiRequest<ApiKeyItem[]>('api-keys');
}

export function createApiKey(values: CreateApiKeyValues) {
	return apiRequest<CreateApiKeyResponse>('api-keys', {
		method: 'POST',
		body: JSON.stringify(values),
	});
}

export function revokeApiKey(apiKeyId: string) {
	return apiRequest<void>(`api-keys/${encodeURIComponent(apiKeyId)}`, {
		method: 'DELETE',
	});
}
