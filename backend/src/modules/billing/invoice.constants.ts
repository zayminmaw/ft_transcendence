export const INVOICE_PERMISSION = 'billing.create_invoice';

export const INVOICE_EXPORT_PERMISSION = 'billing.export';

// The CSV is built in memory, so larger exports are refused.
export const INVOICE_EXPORT_LIMIT = 10_000;

export const INVOICE_DUE_DAYS = 14;

export const INVOICE_MERCHANT_NOT_FOUND = { message: "That merchant isn't in this company.", code: 'INVOICE_MERCHANT_NOT_FOUND' };
export const INVOICE_NOT_FOUND = { message: "That invoice isn't in this company.", code: 'INVOICE_NOT_FOUND' };
export const INVOICE_BAD_PERIOD = { message: 'The period must end on or after the day it starts.', code: 'INVOICE_BAD_PERIOD' };
export const INVOICE_NOTHING_TO_BILL = {
  message: 'This merchant has no delivered parcels with a delivery fee in that period that are not already on an invoice.',
  code: 'INVOICE_NOTHING_TO_BILL',
};
export const INVOICE_NOT_DRAFT = { message: 'Only a draft invoice can be issued.', code: 'INVOICE_NOT_DRAFT' };
