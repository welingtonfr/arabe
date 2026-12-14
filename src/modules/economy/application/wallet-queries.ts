import type { Clock, MemberId, UnitOfWork } from "../../../shared/index.js";
import type { EconomyCtx } from "./ports.js";
import { creditCoins } from "./transfers.js";

export class GetBalance {
  constructor(private readonly uow: UnitOfWork<EconomyCtx>) {}

  run(memberId: MemberId): Promise<number> {
    return this.uow.run(async (ctx) => (await ctx.wallets.get(memberId)).coinAmount);
  }
}

export class GrantCoins {
  constructor(
    private readonly uow: UnitOfWork<EconomyCtx>,
    private readonly clock: Clock,
  ) {}

  run(memberId: MemberId, amount: number, grantedBy: string): Promise<number> {
    return this.uow.run((ctx) =>
      creditCoins(ctx, { memberId, amount, reason: "staff-grant", ref: grantedBy, now: this.clock.now() }),
    );
  }
}
