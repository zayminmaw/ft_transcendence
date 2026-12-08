import type { LedgerReferenceType } from '../entities/merchant-ledger-entry.entity';

// Amounts are positive; entryType says which way the balance moved.
export type LedgerEntryView = {
  id: string;
  entryType: 'credit' | 'debit';
  referenceType: LedgerReferenceType;
  referenceId: string | null;
  amount: string;
  balanceAfter: string;
  description: string;
  createdAt: string;
};

export type LedgerPage = { items: LedgerEntryView[]; total: number; page: number; pageSize: number };
