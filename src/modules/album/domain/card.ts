export const RARITIES = ["common", "rare", "epic"] as const;
export type Rarity = (typeof RARITIES)[number];

export interface Card {
  id: string;
  albumId: string;
  number: number;
  name: string;
  rarity: Rarity;
  imagePath: string;
  pageNumber: number;
  slotIndex: number;
  dropWeight: number;
}
