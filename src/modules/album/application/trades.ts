import { DomainError, type Clock, type EventPublisher, type IdGenerator, type MemberId, type UnitOfWork } from "../../../shared/index.js";
import { spendCoins } from "../../economy/index.js";
import type { AlbumMilestoneReached, TradeCompleted } from "../domain/events.js";
import { assertAcceptable, proposeTrade, withStatus, type Trade } from "../domain/trade.js";
import { evaluateMilestones } from "./give-cards.js";
import type { TradeCtx } from "./ports.js";

export interface TradeSettings {
  fee: number;
  expiresInMs: number;
}

export interface ProposeTradeInput {
  proposerId: MemberId;
  targetId: MemberId;
  offeredCardId: string;
  requestedCardId: string;
}

export class ProposeTrade {
  constructor(
    private readonly uow: UnitOfWork<TradeCtx>,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly settings: TradeSettings,
  ) {}

  run(input: ProposeTradeInput): Promise<Trade> {
    return this.uow.run(async (ctx) => {
      const [proposerCollection, targetCollection] = await Promise.all([
        ctx.collections.get(input.proposerId),
        ctx.collections.get(input.targetId),
      ]);
      const trade = proposeTrade(
        { ...input, id: this.ids.next(), fee: this.settings.fee, now: this.clock.now(), expiresInMs: this.settings.expiresInMs },
        proposerCollection,
        targetCollection,
      );
      await ctx.trades.insert(trade);
      return trade;
    });
  }
}

export class AcceptTrade {
  constructor(
    private readonly uow: UnitOfWork<TradeCtx>,
    private readonly clock: Clock,
    private readonly publisher: EventPublisher,
  ) {}

  async run(tradeId: string, acceptorId: MemberId): Promise<Trade> {
    const now = this.clock.now();
    const { trade, events } = await this.uow.run(async (ctx) => {
      const found = await ctx.trades.getForUpdate(tradeId);
      if (!found) throw new DomainError("TRADE_NOT_FOUND");
      const proposerId = found.proposerId as MemberId;
      const targetId = found.targetId as MemberId;

      const [firstId, secondId] = [proposerId, targetId].sort();
      await ctx.collections.getForUpdate(firstId as MemberId);
      await ctx.collections.getForUpdate(secondId as MemberId);
      const proposerCollection = await ctx.collections.get(proposerId);
      const targetCollection = await ctx.collections.get(targetId);

      assertAcceptable(found, acceptorId, now, proposerCollection, targetCollection);

      if (found.fee > 0) {
        await spendCoins(ctx, { memberId: proposerId, amount: found.fee, reason: "trade-fee", ref: found.id, now });
      }
      await ctx.collections.adjust(proposerId, found.offeredCardId, -1);
      await ctx.collections.adjust(targetId, found.requestedCardId, -1);
      await ctx.collections.adjust(proposerId, found.requestedCardId, 1);
      await ctx.collections.adjust(targetId, found.offeredCardId, 1);

      const accepted = withStatus(found, "accepted");
      await ctx.trades.save(accepted);

      const gained: AlbumMilestoneReached[] = [
        ...(await evaluateMilestones(ctx, proposerId, [found.requestedCardId], now)),
        ...(await evaluateMilestones(ctx, targetId, [found.offeredCardId], now)),
      ];
      return { trade: accepted, events: gained };
    });

    const completed: TradeCompleted = {
      type: "album.trade-completed",
      tradeId: trade.id,
      proposerId: trade.proposerId,
      targetId: trade.targetId,
    };
    await this.publisher.publish([completed, ...events]);
    return trade;
  }
}

export class DeclineTrade {
  constructor(private readonly uow: UnitOfWork<TradeCtx>) {}

  run(tradeId: string, memberId: MemberId): Promise<Trade> {
    return this.uow.run(async (ctx) => {
      const trade = await ctx.trades.getForUpdate(tradeId);
      if (!trade) throw new DomainError("TRADE_NOT_FOUND");
      if (memberId !== trade.targetId && memberId !== trade.proposerId) throw new DomainError("NOT_TRADE_PARTICIPANT");
      const next = withStatus(trade, memberId === trade.targetId ? "declined" : "cancelled");
      await ctx.trades.save(next);
      return next;
    });
  }
}

export class ExpireTrades {
  constructor(
    private readonly uow: UnitOfWork<TradeCtx>,
    private readonly clock: Clock,
  ) {}

  run(): Promise<Trade[]> {
    return this.uow.run(async (ctx) => {
      const expired = await ctx.trades.listExpiredPending(this.clock.now());
      const updated = expired.map((t) => withStatus(t, "expired"));
      for (const trade of updated) await ctx.trades.save(trade);
      return updated;
    });
  }
}
