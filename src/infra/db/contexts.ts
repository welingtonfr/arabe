import type { AlbumCtx, TradeCtx } from "../../modules/album/index.js";
import {
  DrizzleCatalogRepository,
  DrizzleCollectionRepository,
  DrizzleMilestoneRepository,
  DrizzleSignatureRepository,
  DrizzleTradeRepository,
} from "../../modules/album/infra/drizzle-album.js";
import type { EconomyCtx } from "../../modules/economy/index.js";
import { DrizzleLedgerRepository, DrizzleWalletRepository } from "../../modules/economy/infra/drizzle-economy.js";
import type { ShopCtx } from "../../modules/shop/index.js";
import { DrizzleTemporaryRoleRepository } from "../../modules/shop/infra/drizzle-shop.js";
import type { DbExecutor } from "./client.js";

export const buildEconomyCtx = (db: DbExecutor): EconomyCtx => ({
  wallets: new DrizzleWalletRepository(db),
  ledger: new DrizzleLedgerRepository(db),
});

export const buildAlbumCtx = (db: DbExecutor): AlbumCtx => ({
  catalog: new DrizzleCatalogRepository(db),
  collections: new DrizzleCollectionRepository(db),
  milestones: new DrizzleMilestoneRepository(db),
  signatures: new DrizzleSignatureRepository(db),
});

export const buildTradeCtx = (db: DbExecutor): TradeCtx => ({
  ...buildAlbumCtx(db),
  ...buildEconomyCtx(db),
  trades: new DrizzleTradeRepository(db),
});

export const buildShopCtx = (db: DbExecutor): ShopCtx => ({
  ...buildAlbumCtx(db),
  ...buildEconomyCtx(db),
  roleGrants: new DrizzleTemporaryRoleRepository(db),
});
