import type { AcceptTrade, Card, Collection, DeclineTrade, GetAlbumView, GetInventory, ProposeTrade } from "../../modules/album/index.js";
import type { EarnFromMessage, GetBalance, GrantCoins } from "../../modules/economy/index.js";
import type { Purchase } from "../../modules/shop/index.js";

export interface DiscordDeps {
  assetsRoot: string;
  earn: EarnFromMessage;
  balance: GetBalance;
  grantCoins: GrantCoins;
  inventory: GetInventory;
  albumView: GetAlbumView;
  purchase: Purchase;
  propose: ProposeTrade;
  accept: AcceptTrade;
  decline: DeclineTrade;
  listCards(): Promise<Card[]>;
  getCollection(memberId: string): Promise<Collection>;
  defaultAlbumId(): Promise<string>;
}
