import { DomainError, type MemberId, type UnitOfWork } from "../shared/index.js";
import type { Album, BoosterDefinition, Card, Signature, Trade, TradeCtx } from "../modules/album/index.js";
import type { LedgerEntry, Wallet } from "../modules/economy/index.js";
import type { RoleGrantRecord, ShopCtx } from "../modules/shop/index.js";

interface State {
  wallets: Map<string, Wallet>;
  ledger: LedgerEntry[];
  collections: Map<string, Map<string, number>>;
  trades: Map<string, Trade>;
  milestones: Set<string>;
  roleGrants: Map<string, RoleGrantRecord>;
  signatures: Signature[];
}

export interface Seed {
  albums: Album[];
  cards: Card[];
  boosters: BoosterDefinition[];
}

export class InMemoryDb implements UnitOfWork<ShopCtx & TradeCtx> {
  state: State = {
    wallets: new Map(),
    ledger: [],
    collections: new Map(),
    trades: new Map(),
    milestones: new Set(),
    roleGrants: new Map(),
    signatures: [],
  };

  constructor(private readonly seed: Seed) {}

  async run<T>(fn: (ctx: ShopCtx & TradeCtx) => Promise<T>): Promise<T> {
    const snapshot = structuredClone(this.state);
    try {
      return await fn(this.ctx());
    } catch (error) {
      this.state = snapshot;
      throw error;
    }
  }

  giveCoins(memberId: string, amount: number): void {
    this.state.wallets.set(memberId, { memberId: memberId as MemberId, coinAmount: amount, lastMessageRewardAt: null });
  }

  giveCards(memberId: string, cardId: string, quantity: number): void {
    const col = this.state.collections.get(memberId) ?? new Map<string, number>();
    col.set(cardId, quantity);
    this.state.collections.set(memberId, col);
  }

  quantity(memberId: string, cardId: string): number {
    return this.state.collections.get(memberId)?.get(cardId) ?? 0;
  }

  balance(memberId: string): number {
    return this.state.wallets.get(memberId)?.coinAmount ?? 0;
  }

  private readonly ctx = (): ShopCtx & TradeCtx => {
    const walletOf = (memberId: MemberId): Wallet =>
      this.state.wallets.get(memberId) ?? { memberId, coinAmount: 0, lastMessageRewardAt: null };
    return {
      wallets: {
        getOrCreateForUpdate: async (id) => walletOf(id),
        get: async (id) => walletOf(id),
        save: async (w) => void this.state.wallets.set(w.memberId, w),
      },
      ledger: { append: async (e) => void this.state.ledger.push(e) },
      catalog: {
        listAlbums: async () => this.seed.albums,
        getAlbum: async (id) => this.seed.albums.find((a) => a.id === id) ?? null,
        listCards: async (albumId) => this.seed.cards.filter((c) => !albumId || c.albumId === albumId),
        getCards: async (ids) => this.seed.cards.filter((c) => ids.includes(c.id)),
        getBooster: async (id) => this.seed.boosters.find((b) => b.id === id) ?? null,
      },
      collections: {
        get: async (id) => new Map(this.state.collections.get(id) ?? []),
        getForUpdate: async (id) => new Map(this.state.collections.get(id) ?? []),
        adjust: async (id, cardId, delta) => {
          const col = this.state.collections.get(id) ?? new Map<string, number>();
          const next = (col.get(cardId) ?? 0) + delta;
          if (next < 0) throw new DomainError("NEGATIVE_QUANTITY");
          col.set(cardId, next);
          this.state.collections.set(id, col);
        },
      },
      milestones: {
        tryRecord: async (m, a, id) => {
          const key = `${m}|${a}|${id}`;
          if (this.state.milestones.has(key)) return false;
          this.state.milestones.add(key);
          return true;
        },
      },
      signatures: {
        insert: async (signature) => {
          const exists = this.state.signatures.some(
            (s) => s.albumId === signature.albumId && s.memberId === signature.memberId && s.signerId === signature.signerId,
          );
          if (!exists) this.state.signatures.push({ ...signature });
          return !exists;
        },
        getForUpdate: async (id) => this.state.signatures.find((s) => s.id === id) ?? null,
        save: async (signature) => {
          this.state.signatures = this.state.signatures.map((s) => (s.id === signature.id ? { ...signature } : s));
        },
        remove: async (id) => {
          this.state.signatures = this.state.signatures.filter((s) => s.id !== id);
        },
        findBySigner: async (albumId, memberId, signerId) =>
          this.state.signatures.find((s) => s.albumId === albumId && s.memberId === memberId && s.signerId === signerId) ?? null,
        list: async (memberId, albumId) =>
          this.state.signatures.filter((s) => s.memberId === memberId && s.albumId === albumId),
      },
      trades: {
        insert: async (t) => void this.state.trades.set(t.id, t),
        getForUpdate: async (id) => this.state.trades.get(id) ?? null,
        save: async (t) => void this.state.trades.set(t.id, t),
        listExpiredPending: async (now) =>
          [...this.state.trades.values()].filter((t) => t.status === "pending" && t.expiresAt <= now),
      },
      roleGrants: {
        extend: async (memberId, roleId, now, durationMs) => {
          const key = `${memberId}|${roleId}`;
          const current = this.state.roleGrants.get(key);
          const base = current && current.expiresAt > now ? current.expiresAt : now;
          const expiresAt = new Date(base.getTime() + durationMs);
          this.state.roleGrants.set(key, { memberId, roleId, expiresAt });
          return expiresAt;
        },
        listExpired: async (now) => [...this.state.roleGrants.values()].filter((g) => g.expiresAt <= now),
        listActive: async (now) => [...this.state.roleGrants.values()].filter((g) => g.expiresAt > now),
        remove: async (memberId, roleId) => void this.state.roleGrants.delete(`${memberId}|${roleId}`),
      },
    };
  }
}
