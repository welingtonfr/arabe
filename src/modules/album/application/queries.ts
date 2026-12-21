import { DomainError, type MemberId, type UnitOfWork } from "../../../shared/index.js";
import type { Album } from "../domain/album.js";
import type { Card } from "../domain/card.js";
import { duplicatesOf, progressOf, quantityOf, type AlbumProgress } from "../domain/collection.js";
import { buildPageModel } from "../domain/page-model.js";
import type { AlbumCtx, AlbumRenderer } from "./ports.js";

export interface InventoryCard {
  card: Card;
  quantity: number;
  duplicates: number;
}

export interface InventoryAlbum {
  album: Album;
  progress: AlbumProgress;
  cards: InventoryCard[];
}

export class GetInventory {
  constructor(private readonly uow: UnitOfWork<AlbumCtx>) {}

  run(memberId: MemberId): Promise<InventoryAlbum[]> {
    return this.uow.run(async (ctx) => {
      const collection = await ctx.collections.get(memberId);
      const albums = await ctx.catalog.listAlbums();
      return Promise.all(
        albums.map(async (album) => {
          const cards = await ctx.catalog.listCards(album.id);
          return {
            album,
            progress: progressOf(album, cards, collection),
            cards: cards
              .map((card) => ({
                card,
                quantity: quantityOf(collection, card.id),
                duplicates: duplicatesOf(collection, card.id),
              }))
              .sort((a, b) => a.card.number - b.card.number),
          };
        }),
      );
    });
  }
}

export interface AlbumView {
  image: Buffer;
  progress: AlbumProgress;
  albumName: string;
  pageNumber: number;
  pageCount: number;
}

export class GetAlbumView {
  constructor(
    private readonly uow: UnitOfWork<AlbumCtx>,
    private readonly renderer: AlbumRenderer,
  ) {}

  async run(memberId: MemberId, albumId: string, pageNumber: number): Promise<AlbumView> {
    const data = await this.uow.run(async (ctx) => {
      const album = await ctx.catalog.getAlbum(albumId);
      if (!album) throw new DomainError("ALBUM_NOT_FOUND");
      const cards = await ctx.catalog.listCards(albumId);
      const collection = await ctx.collections.get(memberId);
      const signatures = await ctx.signatures.list(memberId, albumId);
      return { album, cards, collection, signatures };
    });
    const model = buildPageModel(data.album, pageNumber, data.cards, data.collection, data.signatures);
    return {
      image: await this.renderer.render(model),
      progress: progressOf(data.album, data.cards, data.collection),
      albumName: data.album.name,
      pageNumber,
      pageCount: data.album.pages.length,
    };
  }
}
