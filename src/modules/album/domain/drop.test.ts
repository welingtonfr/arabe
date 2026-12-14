import { describe, expect, it } from "vitest";
import type { Random } from "../../../shared/index.js";
import type { Card, Rarity } from "./card.js";
import { drawCards } from "./drop.js";

const card = (n: number, rarity: Rarity): Card => ({
  id: `c${n}`,
  albumId: "a",
  number: n,
  name: `Carta ${n}`,
  rarity,
  imagePath: "",
  pageNumber: 1,
  slotIndex: n - 1,
  dropWeight: 1,
});

const cards = [
  ...Array.from({ length: 12 }, (_, i) => card(i + 1, "common")),
  card(13, "rare"),
  card(14, "rare"),
  card(15, "rare"),
  card(16, "epic"),
];
const weights = { common: 80, rare: 15, epic: 5 };

const seeded = (seed: number): Random => {
  let s = seed;
  return {
    next: () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    },
  };
};

describe("drawCards", () => {
  it("sorteia a quantidade pedida", () => {
    expect(drawCards(cards, weights, 3, seeded(1))).toHaveLength(3);
  });

  it("segue 80/15/5 em amostra grande", () => {
    const drawn = drawCards(cards, weights, 100_000, seeded(42));
    const share = (r: Rarity) => drawn.filter((c) => c.rarity === r).length / drawn.length;
    expect(share("common")).toBeCloseTo(0.8, 1);
    expect(share("rare")).toBeCloseTo(0.15, 1);
    expect(share("epic")).toBeCloseTo(0.05, 1);
  });

  it("raridade sem cartas é ignorada", () => {
    const onlyCommon = cards.filter((c) => c.rarity === "common");
    const drawn = drawCards(onlyCommon, weights, 50, seeded(7));
    expect(drawn.every((c) => c.rarity === "common")).toBe(true);
  });
});
