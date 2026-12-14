import { DomainError } from "../../../shared/index.js";
import type { Album } from "./album.js";
import type { Card } from "./card.js";
import { quantityOf, type Collection } from "./collection.js";
import { slotRectInSpread, type SlotRect } from "./page-layout.js";

export interface PageRenderSlot {
  rect: SlotRect;
  cardImagePath: string | null;
}

export interface PageRenderModel {
  albumName: string;
  pageNumber: number;
  backgroundPath: string;
  slots: PageRenderSlot[];
}

export function buildPageModel(
  album: Album,
  pageNumber: number,
  albumCards: readonly Card[],
  collection: Collection,
): PageRenderModel {
  const page = album.pages.find((p) => p.number === pageNumber);
  if (!page) throw new DomainError("PAGE_NOT_FOUND");
  const slots = albumCards
    .filter((c) => c.pageNumber === pageNumber)
    .map((card) => ({
      rect: slotRectInSpread(page.side, card.slotIndex),
      cardImagePath: quantityOf(collection, card.id) > 0 ? card.imagePath : null,
    }));
  return { albumName: album.name, pageNumber, backgroundPath: page.backgroundPath, slots };
}
