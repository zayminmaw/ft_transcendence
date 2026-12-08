import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query, Req, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { requestMeta } from '../../common/context/request-meta';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import type { AuthenticatedRequest } from '../../common/types/authenticated-request';
import { imageOrPdfUploadOptions, type UploadedFileInput } from '../storage';
import { AssignParcelDto, CreateParcelDto, DeliverParcelDto, ListParcelsQueryDto, StatusMoveDto } from './dto/parcel.dto';
import { type ParcelsActor, ParcelsService } from './parcels.service';
import { type ParcelRequest, RequireParcelPermission } from './parcel-access.guard';

const actor = (request: ParcelRequest): ParcelsActor => ({
  tenant: request.tenant!,
  userId: request.user!.id,
  meta: requestMeta(request),
  assignedOnly: request.parcelAssignedOnly,
});

// @RequirePermission routes go through RolesGuard, which needs the permission at 'all' scope. Viewing and recording a
// delivery use ParcelAccessGuard instead, so a driver with 'assigned_only' scope can reach their own parcels. The fixed
// paths are declared before :parcelId so they aren't matched as an id.
@Controller('parcels')
export class ParcelsController {
  constructor(private readonly parcels: ParcelsService) {}

  @Get()
  @RequireParcelPermission('parcels.view', true)
  list(@Query() query: ListParcelsQueryDto, @Req() request: ParcelRequest) {
    return this.parcels.list(request.tenant!, query, request.parcelAssignedOnly ? request.user!.id : undefined);
  }

  @Get('form-options')
  @RequirePermission('parcels.create')
  formOptions(@Req() request: AuthenticatedRequest) {
    return this.parcels.formOptions(request.tenant!);
  }

  // Needs parcels.dispatch, not parcels.view: it lists every on-duty driver and their plate, which hub sorters and
  // drivers have no reason to see.
  @Get('dispatch-drivers')
  @RequirePermission('parcels.dispatch')
  dispatchDrivers(@Req() request: AuthenticatedRequest) {
    return this.parcels.dispatchDrivers(request.tenant!);
  }

  @Get(':parcelId')
  @RequireParcelPermission('parcels.view')
  get(@Param('parcelId') id: string, @Req() request: ParcelRequest) {
    return this.parcels.get(request.tenant!, id, request.user!.id, request.parcelAssignedOnly);
  }

  @Post()
  @RequirePermission('parcels.create')
  create(@Body() body: CreateParcelDto, @Req() request: AuthenticatedRequest) {
    return this.parcels.create(actor(request), body);
  }

  @Post(':parcelId/status')
  @HttpCode(200)
  @RequirePermission('parcels.update_status')
  move(@Param('parcelId') id: string, @Body() body: StatusMoveDto, @Req() request: AuthenticatedRequest) {
    return this.parcels.move(actor(request), id, body);
  }

  @Post(':parcelId/delivery')
  @HttpCode(200)
  @RequireParcelPermission('parcels.mark_delivered')
  deliver(@Param('parcelId') id: string, @Body() body: DeliverParcelDto, @Req() request: ParcelRequest) {
    return this.parcels.deliver(actor(request), id, body);
  }

  @Post(':parcelId/assignment')
  @HttpCode(200)
  @RequirePermission('parcels.dispatch')
  assign(@Param('parcelId') id: string, @Body() body: AssignParcelDto, @Req() request: AuthenticatedRequest) {
    return this.parcels.assign(actor(request), id, body);
  }

  // One file per kind (signature, photo or note) in the form field "file", replacing the previous one. Only the note
  // may be a PDF; the service checks that, since the interceptor accepts PDFs for every kind.
  @Post(':parcelId/proof/:kind')
  @RequireParcelPermission('parcels.mark_delivered')
  @UseInterceptors(FileInterceptor('file', imageOrPdfUploadOptions))
  uploadProof(
    @Param('parcelId') id: string,
    @Param('kind') kind: string,
    @UploadedFile() file: UploadedFileInput | undefined,
    @Req() request: ParcelRequest,
  ) {
    return this.parcels.uploadProof(actor(request), id, kind, file);
  }

  @Delete(':parcelId/proof/:kind')
  @HttpCode(204)
  @RequireParcelPermission('parcels.mark_delivered')
  removeProof(@Param('parcelId') id: string, @Param('kind') kind: string, @Req() request: ParcelRequest) {
    return this.parcels.removeProof(actor(request), id, kind);
  }
}
