import type { MemberId } from "../../../shared/index.js";
import type { LedgerEntry } from "../domain/ledger.js";
import type { Wallet } from "../domain/wallet.js";

export interface WalletRepository {
  getOrCreateForUpdate(memberId: MemberId): Promise<Wallet>;
  get(memberId: MemberId): Promise<Wallet>;
  save(wallet: Wallet): Promise<void>;
}

export interface LedgerRepository {
  append(entry: LedgerEntry): Promise<void>;
}

export interface EconomyCtx {
  wallets: WalletRepository;
  ledger: LedgerRepository;
}
