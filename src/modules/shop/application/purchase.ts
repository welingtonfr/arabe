import { DomainError, type Clock, type EventPublisher, type MemberId, type Random, type UnitOfWork } from "../../../shared/index.js";
import { openBoosterInTransaction, type Card } from "../../album/index.js";
import { spendCoins } from "../../economy/index.js";
import type { ShopItem } from "../domain/shop-item.js";
import type { RoleGranter, ShopCtx } from "./ports.js";

export type PurchaseResult =
  | { kind: "booster"; item: ShopItem; cards: Card[] }
  | { kind: "xp-role"; item: ShopItem; expiresAt: Date };

export class Purchase {
  constructor(
    private readonly uow: UnitOfWork<ShopCtx>,
    private readonly clock: Clock,
    private readonly random: Random,
    private readonly publisher: EventPublisher,
    private readonly roles: RoleGranter,
    private readonly items: readonly ShopItem[],
  ) {}

  listItems(): readonly ShopItem[] {
    return this.items;
  }

  async run(memberId: MemberId, itemId: string): Promise<PurchaseResult> {
    const item = this.items.find((i) => i.id === itemId);
    if (!item) throw new DomainError("ITEM_NOT_FOUND");
    if (item.kind === "xp-role" && !item.roleId) throw new DomainError("ITEM_UNAVAILABLE");
    const now = this.clock.now();

    const { result, events } = await this.uow.run(async (ctx) => {
      await spendCoins(ctx, { memberId, amount: item.price, reason: "shop-purchase", ref: item.id, now });
      if (item.kind === "booster") {
        const opened = await openBoosterInTransaction(ctx, memberId, item.boosterId, this.random, now);
        const booster: PurchaseResult = { kind: "booster", item, cards: opened.cards };
        return { result: booster, events: opened.events };
      }
      const expiresAt = await ctx.roleGrants.extend(memberId, item.roleId as string, now, item.durationMs);
      const role: PurchaseResult = { kind: "xp-role", item, expiresAt };
      return { result: role, events: [] };
    });

    await this.publisher.publish(events);
    if (item.kind === "xp-role" && item.roleId) {
      await this.roles
        .grant(memberId, item.roleId)
        .catch((error) => console.error("falha ao conceder cargo; reconcile corrige", error));
    }
    return result;
  }
}
