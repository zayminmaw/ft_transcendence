import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AssetsModule } from '../assets';
import { AuditModule } from '../audit';
import { ClientsModule } from '../clients';
import { DriversModule } from '../drivers';
import { ParcelsModule } from '../parcels';
import { ApiKeyGuard } from './api-key.guard';
import { ApiKeysController } from './api-keys.controller';
import { ApiKeysRepository } from './api-keys.repository';
import { ApiKeysService } from './api-keys.service';
import { ApiKey } from './entities/api-key.entity';
import { PublicApiRateLimitGuard } from './public-api-rate-limit.guard';
import { PublicApiController } from './public-api.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([ApiKey]),
    AuditModule,
    ParcelsModule,
    ClientsModule,
    DriversModule,
    AssetsModule,
  ],
  controllers: [ApiKeysController, PublicApiController],
  providers: [ApiKeysRepository, ApiKeysService, ApiKeyGuard, PublicApiRateLimitGuard],
  exports: [ApiKeysService],
})
export class PublicApiModule {}

