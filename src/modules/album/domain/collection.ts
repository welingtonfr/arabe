import { DomainError } from "../../../shared/index.js";
import type { Album, Milestone } from "./album.js";
import type { Card } from "./card.js";

export type Collection = ReadonlyMap<string, number>;

export const quantityOf = (collection: Collection, cardId: string): number => collection.get(cardId) ?? 0;

export const duplicatesOf = (collection: Collection, cardId: string): number =>
  Math.max(0, quantityOf(collection, cardId) - 1);

export function assertHasDuplicate(collection: Collection, cardId: string, code: string): void {
  if (duplicatesOf(collection, cardId) < 1) throw new DomainError(code);
}

export interface AlbumProgress {
  albumId: string;
  owned: number;
  total: number;
  percent: number;
  complete: boolean;
  duplicates: number;
}

export function progressOf(album: Album, albumCards: readonly Card[], collection: Collection): AlbumProgress {
  const owned = albumCards.filter((c) => quantityOf(collection, c.id) > 0).length;
  const duplicates = albumCards.reduce((sum, c) => sum + duplicatesOf(collection, c.id), 0);
  const total = albumCards.length;
  const percent = total === 0 ? 0 : Math.floor((owned / total) * 100);
  return { albumId: album.id, owned, total, percent, complete: total > 0 && owned === total, duplicates };
}

export function reachedMilestones(album: Album, progress: AlbumProgress): Milestone[] {
  return album.milestones.filter((m) => (m.percent >= 100 ? progress.complete : progress.percent >= m.percent));
}
