import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { requestMeta } from '../../common/context/request-meta';
import { Public } from '../../common/decorators/public.decorator';
import type { AuthenticatedRequest, TenantContext } from '../../common/types/authenticated-request';
import { AssetsService, ListAssetsQueryDto } from '../assets';
import { ClientsService, CreateClientDto, ListClientsQueryDto, UpdateClientDto } from '../clients';
import { DriversService, ListDriversQueryDto } from '../drivers';
import { CreateParcelDto, ListParcelsQueryDto, ParcelsService, StatusMoveDto } from '../parcels';
import { ApiKeyGuard } from './api-key.guard';
import { PUBLIC_API_SCOPES } from './constants';
import { buildOpenApiSpec } from './openapi.spec';
import { PublicApiRateLimitGuard } from './public-api-rate-limit.guard';
import { RequireApiScope } from './require-api-scope.decorator';

// Synthetic tenant context with roleId '0' ensures domain services never leak privileged
// HR/payroll/financial fields (baseSalary, nationalId, IBAN, merchant balances) via the Public API.
function apiTenant(request: AuthenticatedRequest): TenantContext {
  return { organizationId: request.apiKey!.organizationId, roleId: '0' };
}

function apiActor(request: AuthenticatedRequest) {
  return {
    tenant: apiTenant(request),
    userId: request.apiKey!.createdByUserId,
    meta: requestMeta(request),
  };
}

// Public API v1 (/api/v1/*): secured by organization-scoped API keys and per-key rate limiting.
// Discovery (/api/v1) and OpenAPI 3.1 specification (/api/v1/openapi.json) are publicly readable and IP rate-limited.
@Controller('v1')
@Public()
export class PublicApiController {
  constructor(
    private readonly parcels: ParcelsService,
    private readonly clients: ClientsService,
    private readonly drivers: DriversService,
    private readonly assets: AssetsService,
  ) {}

  @Get()
  @UseGuards(PublicApiRateLimitGuard)
  info() {
    return {
      name: 'Transcend Public API',
      version: '1.0.0',
      authentication: ['X-API-Key', 'Authorization: ApiKey <key>'],
      docsUrl: '/api-docs',
      openApiUrl: '/api/v1/openapi.json',
      scopes: [...PUBLIC_API_SCOPES],
    };
  }

  @Get('openapi.json')
  @UseGuards(PublicApiRateLimitGuard)
  openApiSpec() {
    return buildOpenApiSpec();
  }

  // --- Parcels ---

  @Get('parcels')
  @UseGuards(ApiKeyGuard)
  @RequireApiScope('parcels:read')
  listParcels(@Query() query: ListParcelsQueryDto, @Req() request: AuthenticatedRequest) {
    return this.parcels.list(apiTenant(request), query);
  }

  @Get('parcels/:parcelId')
  @UseGuards(ApiKeyGuard)
  @RequireApiScope('parcels:read')
  getParcel(@Param('parcelId') id: string, @Req() request: AuthenticatedRequest) {
    return this.parcels.get(apiTenant(request), id, request.apiKey!.createdByUserId, false);
  }

  @Post('parcels')
  @UseGuards(ApiKeyGuard)
  @RequireApiScope('parcels:write')
  createParcel(@Body() body: CreateParcelDto, @Req() request: AuthenticatedRequest) {
    return this.parcels.create(apiActor(request), body);
  }

  @Patch('parcels/:parcelId/status')
  @HttpCode(200)
  @UseGuards(ApiKeyGuard)
  @RequireApiScope('parcels:write')
  updateParcelStatus(@Param('parcelId') id: string, @Body() body: StatusMoveDto, @Req() request: AuthenticatedRequest) {
    return this.parcels.move(apiActor(request), id, body);
  }

  @Delete('parcels/:parcelId')
  @HttpCode(204)
  @UseGuards(ApiKeyGuard)
  @RequireApiScope('parcels:write')
  cancelParcel(@Param('parcelId') id: string, @Req() request: AuthenticatedRequest) {
    return this.parcels.cancelScheduled(apiActor(request), id);
  }

  // --- Clients (Merchants) ---

  @Get('clients')
  @UseGuards(ApiKeyGuard)
  @RequireApiScope('clients:read')
  listClients(@Query() query: ListClientsQueryDto, @Req() request: AuthenticatedRequest) {
    return this.clients.list(apiTenant(request), query);
  }

  @Get('clients/:clientId')
  @UseGuards(ApiKeyGuard)
  @RequireApiScope('clients:read')
  getClient(@Param('clientId') id: string, @Req() request: AuthenticatedRequest) {
    return this.clients.get(apiTenant(request), id);
  }

  @Post('clients')
  @UseGuards(ApiKeyGuard)
  @RequireApiScope('clients:write')
  createClient(@Body() body: CreateClientDto, @Req() request: AuthenticatedRequest) {
    return this.clients.create(apiActor(request), body);
  }

  @Put('clients/:clientId')
  @HttpCode(200)
  @UseGuards(ApiKeyGuard)
  @RequireApiScope('clients:write')
  replaceClient(@Param('clientId') id: string, @Body() body: UpdateClientDto, @Req() request: AuthenticatedRequest) {
    return this.clients.update(apiActor(request), id, body);
  }

  @Patch('clients/:clientId')
  @HttpCode(200)
  @UseGuards(ApiKeyGuard)
  @RequireApiScope('clients:write')
  updateClient(@Param('clientId') id: string, @Body() body: UpdateClientDto, @Req() request: AuthenticatedRequest) {
    return this.clients.update(apiActor(request), id, body);
  }

  // --- Drivers (operational view only; payroll/compliance/personal IDs excluded) ---

  @Get('drivers')
  @UseGuards(ApiKeyGuard)
  @RequireApiScope('drivers:read')
  listDrivers(@Query() query: ListDriversQueryDto, @Req() request: AuthenticatedRequest) {
    return this.drivers.list(apiTenant(request), query);
  }

  // --- Fleet Assets ---

  @Get('assets')
  @UseGuards(ApiKeyGuard)
  @RequireApiScope('assets:read')
  listAssets(@Query() query: ListAssetsQueryDto, @Req() request: AuthenticatedRequest) {
    return this.assets.list(apiTenant(request), query);
  }
}
