import { expect, it } from "vitest";
import type { Album } from "./album.js";
import type { Card } from "./card.js";
import { progressOf, reachedMilestones } from "./collection.js";

const album: Album = {
  id: "a",
  name: "A",
  pages: [],
  milestones: [
    { id: "half", percent: 50, reward: { kind: "none" } },
    { id: "complete", percent: 100, reward: { kind: "none" } },
  ],
};
const cards = [1, 2, 3, 4].map((n): Card => ({
  id: `c${n}`, albumId: "a", number: n, name: `${n}`, rarity: "common", imagePath: "", pageNumber: 1, slotIndex: n - 1, dropWeight: 1,
}));

it("calcula progresso, repetidas e marcos", () => {
  const p = progressOf(album, cards, new Map([["c1", 3], ["c2", 1]]));
  expect(p).toMatchObject({ owned: 2, total: 4, percent: 50, complete: false, duplicates: 2 });
  expect(reachedMilestones(album, p).map((m) => m.id)).toEqual(["half"]);
  const full = progressOf(album, cards, new Map(cards.map((c) => [c.id, 1])));
  expect(reachedMilestones(album, full).map((m) => m.id)).toEqual(["half", "complete"]);
});
