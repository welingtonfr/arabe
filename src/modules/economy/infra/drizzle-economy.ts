import { eq } from "drizzle-orm";
import type { DbExecutor } from "../../../infra/db/client.js";
import { ledgerEntries, wallets } from "../../../infra/db/schema.js";
import type { MemberId } from "../../../shared/index.js";
import type { LedgerRepository, WalletRepository } from "../application/ports.js";
import type { Wallet } from "../domain/wallet.js";

const toWallet = (row: typeof wallets.$inferSelect): Wallet => ({
  memberId: row.memberId as MemberId,
  coinAmount: row.coinAmount,
  lastMessageRewardAt: row.lastMessageRewardAt,
});

export class DrizzleWalletRepository implements WalletRepository {
  constructor(private readonly db: DbExecutor) {}

  async getOrCreateForUpdate(memberId: MemberId): Promise<Wallet> {
    await this.db.insert(wallets).values({ memberId }).onConflictDoNothing();
    const [row] = await this.db.select().from(wallets).where(eq(wallets.memberId, memberId)).for("update");
    return toWallet(row as typeof wallets.$inferSelect);
  }

  async get(memberId: MemberId): Promise<Wallet> {
    const [row] = await this.db.select().from(wallets).where(eq(wallets.memberId, memberId));
    return row ? toWallet(row) : { memberId, coinAmount: 0, lastMessageRewardAt: null };
  }

  async save(wallet: Wallet): Promise<void> {
    await this.db
      .update(wallets)
      .set({ coinAmount: wallet.coinAmount, lastMessageRewardAt: wallet.lastMessageRewardAt })
      .where(eq(wallets.memberId, wallet.memberId));
  }
}

export class DrizzleLedgerRepository implements LedgerRepository {
  constructor(private readonly db: DbExecutor) {}

  async append(entry: Parameters<LedgerRepository["append"]>[0]): Promise<void> {
    await this.db.insert(ledgerEntries).values(entry);
  }
}
