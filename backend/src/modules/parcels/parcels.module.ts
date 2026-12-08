import { Module } from '@nestjs/common';
import { AuditModule } from '../audit';
import { BillingModule } from '../billing';
import { StorageModule } from '../storage';
import { RbacModule } from '../rbac';
import { OrganizationsModule } from '../organizations';
import { ParcelAccessGuard } from './parcel-access.guard';
import { ParcelsController } from './parcels.controller';
import { ParcelsRepository } from './parcels.repository';
import { ParcelsService } from './parcels.service';
import { TrackingController } from './tracking.controller';
import { TrackingThrottlerGuard } from './tracking.throttler';

// Every parcel change is audited, and that audit event is what refreshes other users' parcel screens (notifications
// module). Recording a delivery adds the collected cash to the merchant's pending COD (billing module).
@Module({
  imports: [AuditModule, BillingModule, StorageModule, RbacModule, OrganizationsModule],
  controllers: [ParcelsController, TrackingController],
  providers: [ParcelsRepository, ParcelsService, TrackingThrottlerGuard, ParcelAccessGuard],
  exports: [ParcelsService],
})
export class ParcelsModule {}
