import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { LedgerService } from './ledger.service';
import { fromCents, toCents } from './money';

export interface PendingCodChange {
  organizationId: string;
  clientId: string;
  // A two-decimal string like the DECIMAL column. '0.00' posts nothing.
  codAmount: string;
  userId: string;
}

// A merchant's pending COD is cash drivers have collected but not yet handed to the cashier. It goes up when a delivery
// is recorded (here) and down at the COD handover (CodService). Runs on the caller's manager, so it commits or rolls
// back with the delivery.
@Injectable()
export class PendingCodService {
  constructor(private readonly ledger: LedgerService) {}

  hold(manager: EntityManager, change: PendingCodChange): Promise<void> {
    return this.move(manager, change, toCents(change.codAmount));
  }

  private async move(manager: EntityManager, change: PendingCodChange, cents: bigint): Promise<void> {
    if (cents === 0n) return;
    const result = await this.ledger.post(manager, {
      organizationId: change.organizationId, clientId: change.clientId, lines: [], pendingChange: fromCents(cents), createdByUserId: change.userId,
    });
    // Should not happen, since a parcel always has its merchant. Throwing rolls the delivery back, so the books and the
    // parcel never disagree.
    if (result.status !== 'posted') throw new Error(`The COD of this parcel could not be tracked (${result.status}), so its move was rolled back.`);
  }
}
