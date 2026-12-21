import { and, asc, eq, inArray, lte, sql } from "drizzle-orm";
import { DomainError } from "../../../shared/index.js";
import type { DbExecutor } from "../../../infra/db/client.js";
import { albumMilestones, albumPages, signatures, albums, boosters, cards, memberCards, trades } from "../../../infra/db/schema.js";
import type { MemberId } from "../../../shared/index.js";
import type { Album, BoosterDefinition, Milestone } from "../domain/album.js";
import type { Card } from "../domain/card.js";
import type { Collection } from "../domain/collection.js";
import type { Signature } from "../domain/signature.js";
import type { Trade } from "../domain/trade.js";
import type {
  CatalogRepository,
  CollectionRepository,
  MilestoneRepository,
  SignatureRepository,
  TradeRepository,
} from "../application/ports.js";

export class DrizzleCatalogRepository implements CatalogRepository {
  constructor(private readonly db: DbExecutor) {}

  async listAlbums(): Promise<Album[]> {
    const rows = await this.db.select().from(albums).orderBy(asc(albums.id));
    return Promise.all(rows.map((row) => this.toAlbum(row)));
  }

  async getAlbum(albumId: string): Promise<Album | null> {
    const [row] = await this.db.select().from(albums).where(eq(albums.id, albumId));
    return row ? this.toAlbum(row) : null;
  }

  async listCards(albumId?: string): Promise<Card[]> {
    const query = this.db.select().from(cards);
    const rows = await (albumId ? query.where(eq(cards.albumId, albumId)) : query).orderBy(asc(cards.number));
    return rows;
  }

  async getCards(cardIds: readonly string[]): Promise<Card[]> {
    if (cardIds.length === 0) return [];
    return this.db.select().from(cards).where(inArray(cards.id, [...cardIds]));
  }

  async getBooster(boosterId: string): Promise<BoosterDefinition | null> {
    const [row] = await this.db.select().from(boosters).where(eq(boosters.id, boosterId));
    return row ?? null;
  }

  private async toAlbum(row: typeof albums.$inferSelect): Promise<Album> {
    const pages = await this.db
      .select()
      .from(albumPages)
      .where(eq(albumPages.albumId, row.id))
      .orderBy(asc(albumPages.number));
    return {
      id: row.id,
      name: row.name,
      pages: pages.map(({ number, kind, side, backgroundPath }) => ({ number, kind, side, backgroundPath })),
      milestones: row.milestones as Milestone[],
    };
  }
}

export class DrizzleCollectionRepository implements CollectionRepository {
  constructor(private readonly db: DbExecutor) {}

  async get(memberId: MemberId): Promise<Collection> {
    const rows = await this.db.select().from(memberCards).where(eq(memberCards.memberId, memberId));
    return new Map(rows.filter((r) => r.quantity > 0).map((r) => [r.cardId, r.quantity]));
  }

  async getForUpdate(memberId: MemberId): Promise<Collection> {
    const rows = await this.db.select().from(memberCards).where(eq(memberCards.memberId, memberId)).for("update");
    return new Map(rows.filter((r) => r.quantity > 0).map((r) => [r.cardId, r.quantity]));
  }

  async adjust(memberId: MemberId, cardId: string, delta: number): Promise<void> {
    if (delta > 0) {
      await this.db
        .insert(memberCards)
        .values({ memberId, cardId, quantity: delta })
        .onConflictDoUpdate({
          target: [memberCards.memberId, memberCards.cardId],
          set: { quantity: sql`${memberCards.quantity} + ${delta}` },
        });
      return;
    }
    const updated = await this.db
      .update(memberCards)
      .set({ quantity: sql`${memberCards.quantity} + ${delta}` })
      .where(and(eq(memberCards.memberId, memberId), eq(memberCards.cardId, cardId)))
      .returning({ quantity: memberCards.quantity });
    if (updated.length === 0) throw new DomainError("NEGATIVE_QUANTITY");
  }
}

export class DrizzleTradeRepository implements TradeRepository {
  constructor(private readonly db: DbExecutor) {}

  async insert(trade: Trade): Promise<void> {
    await this.db.insert(trades).values(trade);
  }

  async getForUpdate(tradeId: string): Promise<Trade | null> {
    const [row] = await this.db.select().from(trades).where(eq(trades.id, tradeId)).for("update");
    return row ?? null;
  }

  async save(trade: Trade): Promise<void> {
    await this.db.update(trades).set({ status: trade.status }).where(eq(trades.id, trade.id));
  }

  async listExpiredPending(now: Date): Promise<Trade[]> {
    return this.db
      .select()
      .from(trades)
      .where(and(eq(trades.status, "pending"), lte(trades.expiresAt, now)))
      .for("update");
  }
}

export class DrizzleMilestoneRepository implements MilestoneRepository {
  constructor(private readonly db: DbExecutor) {}

  async tryRecord(memberId: MemberId, albumId: string, milestoneId: string, now: Date): Promise<boolean> {
    const inserted = await this.db
      .insert(albumMilestones)
      .values({ memberId, albumId, milestoneId, reachedAt: now })
      .onConflictDoNothing()
      .returning({ id: albumMilestones.milestoneId });
    return inserted.length > 0;
  }
}

export class DrizzleSignatureRepository implements SignatureRepository {
  constructor(private readonly db: DbExecutor) {}

  async insert(signature: Signature): Promise<boolean> {
    const inserted = await this.db
      .insert(signatures)
      .values(signature)
      .onConflictDoNothing()
      .returning({ id: signatures.id });
    return inserted.length > 0;
  }

  async getForUpdate(signatureId: string): Promise<Signature | null> {
    const [row] = await this.db.select().from(signatures).where(eq(signatures.id, signatureId)).for("update");
    return row ?? null;
  }

  async save(signature: Signature): Promise<void> {
    await this.db
      .update(signatures)
      .set({ status: signature.status, signedAt: signature.signedAt })
      .where(eq(signatures.id, signature.id));
  }

  async remove(signatureId: string): Promise<void> {
    await this.db.delete(signatures).where(eq(signatures.id, signatureId));
  }

  async findBySigner(albumId: string, memberId: string, signerId: string): Promise<Signature | null> {
    const [row] = await this.db
      .select()
      .from(signatures)
      .where(and(eq(signatures.albumId, albumId), eq(signatures.memberId, memberId), eq(signatures.signerId, signerId)));
    return row ?? null;
  }

  async list(memberId: string, albumId: string): Promise<Signature[]> {
    return this.db
      .select()
      .from(signatures)
      .where(and(eq(signatures.memberId, memberId), eq(signatures.albumId, albumId)))
      .orderBy(asc(signatures.requestedAt));
  }
}
