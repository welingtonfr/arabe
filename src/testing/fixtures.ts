import type { Album, BoosterDefinition, Card, Rarity } from "../modules/album/index.js";
import type { Seed } from "./in-memory.js";

const rarityOf = (n: number): Rarity => (n === 16 ? "epic" : n >= 13 ? "rare" : "common");

export const album: Album = {
  id: "natal-26",
  name: "Fehgurinhas Natal 26",
  pages: [{ number: 1, kind: "cards", side: "right", backgroundPath: "bg.png" }],
  milestones: [{ id: "complete", percent: 100, reward: { kind: "none" } }],
};

export const cards: Card[] = Array.from({ length: 16 }, (_, i) => ({
  id: `card-${i + 1}`,
  albumId: album.id,
  number: i + 1,
  name: `Carta ${i + 1}`,
  rarity: rarityOf(i + 1),
  imagePath: `c${i + 1}.png`,
  pageNumber: 1,
  slotIndex: i,
  dropWeight: 1,
}));

export const booster: BoosterDefinition = {
  id: "booster-natal-26",
  albumId: album.id,
  name: "Booster Natal 26",
  cardsPerPack: 3,
  rarityWeights: { common: 80, rare: 15, epic: 5 },
};

export const seed: Seed = { albums: [album], cards, boosters: [booster] };
