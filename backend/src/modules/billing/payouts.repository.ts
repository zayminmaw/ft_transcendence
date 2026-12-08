import { Injectable } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';
import type { Client } from '../clients/entities/client.entity';
import { MerchantLedgerEntry } from './entities/merchant-ledger-entry.entity';
import { LedgerRepository } from './ledger.repository';

// A payout is stored only as a ledger line; there is no payouts table. Every query is scoped to the company.
@Injectable()
export class PayoutsRepository {
  constructor(private readonly database: DataSource, private readonly ledger: LedgerRepository) {}

  inTransaction<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.database.transaction(work);
  }

  // Locked until the transaction ends, so two payouts for one merchant run one after the other and the balance checked
  // is the balance the payout is posted against.
  lockClient(manager: EntityManager, organizationId: string, clientId: string): Promise<Client | null> {
    return this.ledger.lockClient(manager, organizationId, clientId);
  }

  // The wire reference is only stored in the description, so that is how a repeated payout is found.
  findPayout(manager: EntityManager, organizationId: string, clientId: string, description: string): Promise<MerchantLedgerEntry | null> {
    return manager.getRepository(MerchantLedgerEntry).findOneBy({ organizationId, clientId, referenceType: 'payout_disbursement', description });
  }

  // Returns how many invoices changed.
  async markInvoicesPaid(manager: EntityManager, organizationId: string, clientId: string): Promise<number> {
    const result = await manager
      .createQueryBuilder()
      .update('invoices')
      .set({ status: 'paid_via_bank_transfer' })
      .where('organization_id = :organizationId', { organizationId })
      .andWhere('client_id = :clientId', { clientId })
      .andWhere('status = :status', { status: 'issued' })
      .execute();
    return result.affected ?? 0;
  }
}
