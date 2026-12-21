import type { AcceptTrade, Card, Collection, DeclineTrade, GetAlbumView, GetInventory, ProposeTrade, RequestMemberSignature, SignAlbumAsStaff, AnswerSignatureRequest, RemoveSignature } from "../../modules/album/index.js";
import type { EarnFromMessage, GetBalance, GrantCoins } from "../../modules/economy/index.js";
import type { Purchase } from "../../modules/shop/index.js";
import type { MemberProfile } from "../../infra/db/member-profiles.js";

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
  signAsStaff: SignAlbumAsStaff;
  requestSignature: RequestMemberSignature;
  answerSignature: AnswerSignatureRequest;
  removeSignature: RemoveSignature;
  listCards(): Promise<Card[]>;
  getCollection(memberId: string): Promise<Collection>;
  defaultAlbumId(): Promise<string>;
  saveProfile(profile: MemberProfile): Promise<void>;
  webBaseUrl: string;
}
