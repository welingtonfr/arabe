import { DomainError, type MemberId } from "../../../shared/index.js";

export interface Wallet {
  memberId: MemberId;
  coinAmount: number;
  lastMessageRewardAt: Date | null;
}

export function credit(w: Wallet, amount: number): Wallet {
  if (!Number.isInteger(amount) || amount <= 0) throw new DomainError("INVALID_AMOUNT");
  return { ...w, coinAmount: w.coinAmount + amount };
}

export function debit(w: Wallet, amount: number): Wallet {
  if (!Number.isInteger(amount) || amount <= 0) throw new DomainError("INVALID_AMOUNT");
  if (w.coinAmount < amount) throw new DomainError("INSUFFICIENT_FUNDS");
  return { ...w, coinAmount: w.coinAmount - amount };
}
