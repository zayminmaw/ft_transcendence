import { Module } from '@nestjs/common';
import { AuditModule } from '../audit';
import { InvoicesController } from './invoices.controller';
import { InvoicesRepository } from './invoices.repository';
import { InvoicesService } from './invoices.service';
import { CodController } from './cod.controller';
import { CodRepository } from './cod.repository';
import { CodService } from './cod.service';
import { LedgerHistoryController } from './ledger-history.controller';
import { LedgerHistoryRepository } from './ledger-history.repository';
import { LedgerHistoryService } from './ledger-history.service';
import { LedgerRepository } from './ledger.repository';
import { LedgerService } from './ledger.service';
import { PayoutsController } from './payouts.controller';
import { PayoutsRepository } from './payouts.repository';
import { PayoutsService } from './payouts.service';
import { PendingCodService } from './pending-cod.service';

// LedgerService is the only code that changes a merchant's balance. The COD handover, payouts and recorded
// deliveries (PendingCodService, used by the parcels module) call it inside their own transaction. Invoices never
// change a balance.
@Module({
  imports: [AuditModule],
  controllers: [InvoicesController, CodController, LedgerHistoryController, PayoutsController],
  providers: [
    LedgerRepository, LedgerService, PendingCodService, CodRepository, CodService, LedgerHistoryRepository, LedgerHistoryService,
    PayoutsRepository, PayoutsService, InvoicesRepository, InvoicesService,
  ],
  exports: [LedgerService, PendingCodService],
})
export class BillingModule {}
