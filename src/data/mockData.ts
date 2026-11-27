export type KycStatus = "verified" | "pending_documents" | "rejected";

export interface Player {
  id: string;
  name: string;
  balance: number;
  kycStatus: KycStatus;
  state: string;
  selfExcluded?: boolean;
}

export interface Withdrawal {
  playerId: string;
  amount: number;
  status: "processing" | "on_hold" | "completed" | "rejected";
  reason?: string;
  requestedAt: string;
  method: string;
}

export const players: Player[] = [
  { id: "P1001", name: "Alex", balance: 245.5, kycStatus: "verified", state: "NJ" },
  { id: "P1002", name: "Jordan", balance: 12, kycStatus: "pending_documents", state: "PA" },
  { id: "P1003", name: "Sam", balance: 0, kycStatus: "verified", state: "MI", selfExcluded: true },
];

export const withdrawals: Withdrawal[] = [
  { playerId: "P1001", amount: 100, status: "processing", requestedAt: "2026-11-26T14:00:00Z", method: "bank_transfer" },
  { playerId: "P1002", amount: 50, status: "on_hold", reason: "kyc_incomplete", requestedAt: "2026-11-25T09:30:00Z", method: "paypal" },
];