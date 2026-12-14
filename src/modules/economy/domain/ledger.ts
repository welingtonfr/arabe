import type { MemberId } from "../../../shared/index.js";

export interface LedgerEntry {
  memberId: MemberId;
  delta: number;
  reason: string;
  ref: string | null;
  createdAt: Date;
}
