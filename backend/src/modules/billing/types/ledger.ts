import type { LedgerReferenceType, MerchantLedgerEntry } from '../entities/merchant-ledger-entry.entity';

// A credit raises what the courier owes the merchant, a debit lowers it. Amounts are positive; the direction is the sign.
export type LedgerLine = {
  direction: 'credit' | 'debit';
  amount: string;
  referenceType: LedgerReferenceType;
  referenceId: string | null;
  description: string;
};

export type LedgerPost = {
  organizationId: string;
  clientId: string;
  // Posted in order, each line's balance_after following the one before.
  lines: LedgerLine[];
  // Signed change to pending COD, e.g. '-100.00' when the cash is handed over.
  pendingChange?: string;
  createdByUserId: string | null;
};

export type LedgerResult =
  | { status: 'posted'; entries: MerchantLedgerEntry[]; currentBalance: string; pendingCodBalance: string }
  // The pending change would take pending COD below zero. Nothing was written; this is the current pending balance.
  | { status: 'pending_too_low'; pendingCodBalance: string }
  | { status: 'client_not_found' };
