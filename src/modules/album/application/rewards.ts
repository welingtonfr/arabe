import type { Clock, MemberId, UnitOfWork } from "../../../shared/index.js";
import { creditCoins, type EconomyCtx } from "../../economy/index.js";
import type { AlbumMilestoneReached } from "../domain/events.js";
import type { RewardGrant } from "../domain/reward.js";

export interface RewardHandler<K extends RewardGrant["kind"] = RewardGrant["kind"]> {
  readonly kind: K;
  apply(memberId: MemberId, reward: Extract<RewardGrant, { kind: K }>, milestoneId: string): Promise<void>;
}

export class RewardRegistry {
  private readonly handlers = new Map<string, RewardHandler>();

  register<K extends RewardGrant["kind"]>(handler: RewardHandler<K>): this {
    this.handlers.set(handler.kind, handler as unknown as RewardHandler);
    return this;
  }

  async apply(event: AlbumMilestoneReached): Promise<void> {
    const reward = event.milestone.reward;
    const handler = this.handlers.get(reward.kind);
    if (!handler) {
      console.warn(`sem handler de recompensa para "${reward.kind}"`);
      return;
    }
    await handler.apply(event.memberId as MemberId, reward as never, event.milestone.id);
  }
}

export const noRewardHandler: RewardHandler<"none"> = {
  kind: "none",
  apply: async () => undefined,
};

export class CoinsRewardHandler implements RewardHandler<"coins"> {
  readonly kind = "coins" as const;

  constructor(
    private readonly uow: UnitOfWork<EconomyCtx>,
    private readonly clock: Clock,
  ) {}

  async apply(memberId: MemberId, reward: { kind: "coins"; amount: number }, milestoneId: string): Promise<void> {
    await this.uow.run((ctx) =>
      creditCoins(ctx, { memberId, amount: reward.amount, reason: "album-reward", ref: milestoneId, now: this.clock.now() }),
    );
  }
}
