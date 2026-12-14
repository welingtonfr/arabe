import type { MemberId } from "../../../shared/index.js";
import { progressOf, reachedMilestones } from "../domain/collection.js";
import type { AlbumMilestoneReached } from "../domain/events.js";
import type { AlbumCtx } from "./ports.js";

export async function addCardsToCollection(
  ctx: AlbumCtx,
  memberId: MemberId,
  cardIds: readonly string[],
): Promise<void> {
  for (const cardId of cardIds) await ctx.collections.adjust(memberId, cardId, 1);
}

export async function evaluateMilestones(
  ctx: AlbumCtx,
  memberId: MemberId,
  gainedCardIds: readonly string[],
  now: Date,
): Promise<AlbumMilestoneReached[]> {
  const gainedCards = await ctx.catalog.getCards([...new Set(gainedCardIds)]);
  const albumIds = [...new Set(gainedCards.map((c) => c.albumId))];
  const collection = await ctx.collections.get(memberId);
  const events: AlbumMilestoneReached[] = [];

  for (const albumId of albumIds) {
    const album = await ctx.catalog.getAlbum(albumId);
    if (!album) continue;
    const progress = progressOf(album, await ctx.catalog.listCards(albumId), collection);
    for (const milestone of reachedMilestones(album, progress)) {
      const isNew = await ctx.milestones.tryRecord(memberId, albumId, milestone.id, now);
      if (!isNew) continue;
      events.push({
        type: "album.milestone-reached",
        memberId,
        albumId,
        albumName: album.name,
        milestone,
        completed: milestone.percent >= 100,
      });
    }
  }
  return events;
}
