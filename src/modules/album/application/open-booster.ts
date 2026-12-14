import { DomainError, type MemberId, type Random } from "../../../shared/index.js";
import type { Card } from "../domain/card.js";
import { drawCards } from "../domain/drop.js";
import type { AlbumMilestoneReached } from "../domain/events.js";
import { addCardsToCollection, evaluateMilestones } from "./give-cards.js";
import type { AlbumCtx } from "./ports.js";

export interface BoosterResult {
  cards: Card[];
  events: AlbumMilestoneReached[];
}

export async function openBoosterInTransaction(
  ctx: AlbumCtx,
  memberId: MemberId,
  boosterId: string,
  random: Random,
  now: Date,
): Promise<BoosterResult> {
  const booster = await ctx.catalog.getBooster(boosterId);
  if (!booster) throw new DomainError("BOOSTER_NOT_FOUND");
  const albumCards = await ctx.catalog.listCards(booster.albumId);
  const cards = drawCards(albumCards, booster.rarityWeights, booster.cardsPerPack, random);
  await addCardsToCollection(ctx, memberId, cards.map((c) => c.id));
  const events = await evaluateMilestones(ctx, memberId, cards.map((c) => c.id), now);
  return { cards, events };
}
