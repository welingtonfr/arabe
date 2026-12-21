import type { MemberId } from "../../../shared/index.js";
import type { EconomyCtx } from "../../economy/index.js";
import type { Album, BoosterDefinition } from "../domain/album.js";
import type { Card } from "../domain/card.js";
import type { Collection } from "../domain/collection.js";
import type { PageRenderModel } from "../domain/page-model.js";
import type { Signature } from "../domain/signature.js";
import type { Trade } from "../domain/trade.js";

export interface CatalogRepository {
  listAlbums(): Promise<Album[]>;
  getAlbum(albumId: string): Promise<Album | null>;
  listCards(albumId?: string): Promise<Card[]>;
  getCards(cardIds: readonly string[]): Promise<Card[]>;
  getBooster(boosterId: string): Promise<BoosterDefinition | null>;
}

export interface CollectionRepository {
  get(memberId: MemberId): Promise<Collection>;
  getForUpdate(memberId: MemberId): Promise<Collection>;
  adjust(memberId: MemberId, cardId: string, delta: number): Promise<void>;
}

export interface TradeRepository {
  insert(trade: Trade): Promise<void>;
  getForUpdate(tradeId: string): Promise<Trade | null>;
  save(trade: Trade): Promise<void>;
  listExpiredPending(now: Date): Promise<Trade[]>;
}

export interface MilestoneRepository {
  tryRecord(memberId: MemberId, albumId: string, milestoneId: string, now: Date): Promise<boolean>;
}

export interface SignatureRepository {
  insert(signature: Signature): Promise<boolean>;
  getForUpdate(signatureId: string): Promise<Signature | null>;
  save(signature: Signature): Promise<void>;
  remove(signatureId: string): Promise<void>;
  findBySigner(albumId: string, memberId: string, signerId: string): Promise<Signature | null>;
  list(memberId: string, albumId: string): Promise<Signature[]>;
}

export interface AlbumRenderer {
  render(model: PageRenderModel): Promise<Buffer>;
}

export interface AlbumCtx {
  catalog: CatalogRepository;
  collections: CollectionRepository;
  milestones: MilestoneRepository;
  signatures: SignatureRepository;
}

export interface TradeCtx extends AlbumCtx, EconomyCtx {
  trades: TradeRepository;
}
