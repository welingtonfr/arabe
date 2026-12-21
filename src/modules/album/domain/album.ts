import type { PageSide } from "./page-layout.js";
import type { RewardGrant } from "./reward.js";

export type PageKind = "cards" | "signatures";

export interface AlbumPage {
  number: number;
  kind: PageKind;
  side: PageSide;
  backgroundPath: string;
}

export interface Milestone {
  id: string;
  percent: number;
  reward: RewardGrant;
}

export interface Album {
  id: string;
  name: string;
  pages: readonly AlbumPage[];
  milestones: readonly Milestone[];
}

export interface BoosterDefinition {
  id: string;
  albumId: string;
  name: string;
  cardsPerPack: number;
  rarityWeights: Readonly<Record<"common" | "rare" | "epic", number>>;
}
