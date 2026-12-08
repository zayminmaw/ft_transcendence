export type PayoutView = {
  id: string;
  clientId: string;
  wireReference: string;
  amount: string;
  balanceAfter: string;
  createdAt: string;
  // True when the wire reference was already used: nothing new was recorded.
  repeated: boolean;
};
