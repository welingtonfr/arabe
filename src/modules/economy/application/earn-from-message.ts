import type { Clock, MemberId, UnitOfWork } from "../../../shared/index.js";
import { computeMessageReward, type MessageRewardConfig } from "../domain/message-reward.js";
import type { EconomyCtx } from "./ports.js";
import { creditCoins } from "./transfers.js";

export interface EarnFromMessageInput {
  memberId: MemberId;
  text: string;
}

export class EarnFromMessage {
  private readonly recentRewards = new Map<MemberId, number>();

  constructor(
    private readonly uow: UnitOfWork<EconomyCtx>,
    private readonly clock: Clock,
    private readonly config: MessageRewardConfig,
  ) {}

  async run(input: EarnFromMessageInput): Promise<number> {
    const now = this.clock.now();
    const cached = this.recentRewards.get(input.memberId);
    const cachedAt = cached === undefined ? null : new Date(cached);
    if (computeMessageReward(input.text, cachedAt, now, this.config) === 0) return 0;

    return this.uow.run(async (ctx) => {
      const wallet = await ctx.wallets.getOrCreateForUpdate(input.memberId);
      const amount = computeMessageReward(input.text, wallet.lastMessageRewardAt, now, this.config);
      if (amount === 0) {
        if (wallet.lastMessageRewardAt) this.recentRewards.set(input.memberId, wallet.lastMessageRewardAt.getTime());
        return 0;
      }
      await creditCoins(ctx, { memberId: input.memberId, amount, reason: "message", now });
      const updated = await ctx.wallets.getOrCreateForUpdate(input.memberId);
      await ctx.wallets.save({ ...updated, lastMessageRewardAt: now });
      this.recentRewards.set(input.memberId, now.getTime());
      return amount;
    });
  }
}
