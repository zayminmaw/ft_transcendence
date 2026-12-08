export const RECONCILE_PERMISSION = 'billing.reconcile_cod';

export const COD_DRIVER_NOT_FOUND = { message: "That driver isn't in this company.", code: 'COD_DRIVER_NOT_FOUND' };
export const COD_PARCELS_NOT_ELIGIBLE = {
  message: "Some of these parcels can't be settled. They must be delivered by this driver, in this company, and not settled before.",
  code: 'COD_PARCELS_NOT_ELIGIBLE',
};
export const COD_REFERENCE_REUSED = { message: 'This settlement reference was used for a different handover. Use a new reference if the driver, cash or parcels differ.', code: 'COD_REFERENCE_REUSED' };
// Zero tolerance: the cash must equal the parcels' COD exactly. The amounts are put in the message because only the
// message and code reach the client.
export const codDiscrepancy = (expected: string, counted: string) => ({
  message: `The cash counted is ${counted} but these parcels were collected for ${expected}, so the handover was not recorded.`,
  code: 'COD_DISCREPANCY',
});
// Pending COD is filled when a delivery is recorded, so this means some of these parcels skipped that step.
export const COD_PENDING_TOO_LOW = {
  message: "A merchant's pending COD is lower than these parcels' cash, so the handover was not recorded. Record their delivery first.",
  code: 'COD_PENDING_TOO_LOW',
};
