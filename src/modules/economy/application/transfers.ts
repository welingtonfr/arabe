import { credit, debit } from "../domain/wallet.js";
import type { MemberId } from "../../../shared/index.js";
import type { EconomyCtx } from "./ports.js";

export interface MoveCoinsInput {
  memberId: MemberId;
  amount: number;
  reason: string;
  ref?: string | null;
  now: Date;
}

export async function creditCoins(ctx: EconomyCtx, input: MoveCoinsInput): Promise<number> {
  if (input.amount === 0) return (await ctx.wallets.getOrCreateForUpdate(input.memberId)).coinAmount;
  const wallet = credit(await ctx.wallets.getOrCreateForUpdate(input.memberId), input.amount);
  await ctx.wallets.save(wallet);
  await ctx.ledger.append({
    memberId: input.memberId,
    delta: input.amount,
    reason: input.reason,
    ref: input.ref ?? null,
    createdAt: input.now,
  });
  return wallet.coinAmount;
}

export async function spendCoins(ctx: EconomyCtx, input: MoveCoinsInput): Promise<number> {
  if (input.amount === 0) return (await ctx.wallets.getOrCreateForUpdate(input.memberId)).coinAmount;
  const wallet = debit(await ctx.wallets.getOrCreateForUpdate(input.memberId), input.amount);
  await ctx.wallets.save(wallet);
  await ctx.ledger.append({
    memberId: input.memberId,
    delta: -input.amount,
    reason: input.reason,
    ref: input.ref ?? null,
    createdAt: input.now,
  });
  return wallet.coinAmount;
}
