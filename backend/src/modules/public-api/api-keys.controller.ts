import { Body, Controller, Delete, Get, HttpCode, Param, Post, Req } from '@nestjs/common';
import { requestMeta } from '../../common/context/request-meta';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import type { AuthenticatedRequest } from '../../common/types/authenticated-request';
import { type ApiKeysActor, ApiKeysService } from './api-keys.service';
import { CreateApiKeyDto } from './dto/api-key.dto';

const actor = (request: AuthenticatedRequest): ApiKeysActor => ({
  tenant: request.tenant!,
  userId: request.user!.id,
  meta: requestMeta(request),
});

// Tenant Admin management of Public API keys for the open organization.
// Strictly gated by admin.manage_users (org_admin only). Raw keys are returned once at creation.
@Controller('api-keys')
@RequirePermission('admin.manage_users')
export class ApiKeysController {
  constructor(private readonly apiKeys: ApiKeysService) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.apiKeys.list(request.tenant!.organizationId);
  }

  @Post()
  create(@Body() body: CreateApiKeyDto, @Req() request: AuthenticatedRequest) {
    return this.apiKeys.create(actor(request), body);
  }

  @Delete(':apiKeyId')
  @HttpCode(204)
  revoke(@Param('apiKeyId') id: string, @Req() request: AuthenticatedRequest) {
    return this.apiKeys.revoke(actor(request), id);
  }
}

