import type { ParcelStatus, ProofKind } from '../constants';

export interface ParcelClient { id: string; code: string; name: string }
export interface ParcelDriver { id: string; name: string; employeeCode: string }
export interface ParcelVehicle { id: string; tag: string; name: string; licensePlate: string | null }
// `code` is RUN-<yyyymmdd>-<id>.
export interface ParcelRun { id: string; code: string }

// Money and weight stay strings, like the DECIMAL columns, so no precision is lost.
export interface ParcelRecord {
  id: string;
  trackingNumber: string;
  status: ParcelStatus;
  client: ParcelClient;
  driver: ParcelDriver | null;
  vehicle: ParcelVehicle | null;
  run: ParcelRun | null;
  recipientName: string;
  recipientPhone: string;
  recipientSecondaryPhone: string | null;
  deliveryAddress: string;
  deliveryCityZone: string;
  deliveryLandmark: string | null;
  weightKg: string;
  isFragile: boolean;
  deliveryFee: string;
  codAmount: string;
  collectedAmount: string | null;
  deliveryAttemptCount: number;
  failedReasonCode: string | null;
  // The location is where the device was when the delivery was confirmed, if it shared it.
  deliveredAt: Date | null;
  deliveryLocation: { latitude: string; longitude: string } | null;
  createdAt: Date;
  updatedAt: Date;
}

// `actor` is null once the account that recorded the step is deleted.
export interface ParcelEventRecord {
  id: string;
  status: ParcelStatus;
  at: Date;
  actor: { userId: string; name: string } | null;
  hubLocation: string | null;
  driver: ParcelDriver | null;
  vehicle: ParcelVehicle | null;
  run: ParcelRun | null;
  reasonCode: string | null;
  notes: string | null;
}

// `url` is a signed link valid for 10 to 15 minutes.
export interface ProofFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
}

export type ParcelProof = Record<ProofKind, ProofFile | null>;

export interface ParcelDetails extends ParcelRecord {
  canRecordDelivery: boolean;
  events: ParcelEventRecord[];
  proof: ParcelProof;
}

export interface DeliveryValues {
  collected: string;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
}

// Public: never add the recipient, address, money or who handled the parcel here.
export interface ParcelTracking {
  trackingNumber: string;
  status: ParcelStatus;
  company: string;
  events: { status: ParcelStatus; at: Date }[];
}

export interface ParcelCounts {
  statuses: Record<ParcelStatus, number>;
  driversOut: number;
}

// `expectedCod` is the COD of the parcels the driver has out for delivery now. It is only an operational figure;
// nothing reaches a merchant's balance until the cash is handed over.
export interface DispatchDriver extends ParcelDriver {
  expectedCod: string;
  zone: string | null;
  category: string;
  dispatchStatus: string;
  vehicle: ParcelVehicle | null;
  run: (ParcelRun & { parcelsOut: number }) | null;
}

export interface ParcelFormOptions {
  clients: ParcelClient[];
  zones: string[];
}

export interface NewParcel {
  clientId: string;
  recipientName: string;
  recipientPhone: string;
  recipientSecondaryPhone: string | null;
  deliveryAddress: string;
  deliveryCityZone: string;
  deliveryLandmark: string | null;
  weightKg: string;
  isFragile: boolean;
  deliveryFee: string;
  codAmount: string;
}
