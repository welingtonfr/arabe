import { DomainError, type Random } from "../../../shared/index.js";
import { RARITIES, type Card, type Rarity } from "./card.js";

export function pickWeighted<T>(items: readonly T[], weightOf: (item: T) => number, random: Random): T {
  const total = items.reduce((sum, item) => sum + weightOf(item), 0);
  if (items.length === 0 || total <= 0) throw new DomainError("EMPTY_DROP_TABLE");
  let roll = random.next() * total;
  for (const item of items) {
    roll -= weightOf(item);
    if (roll < 0) return item;
  }
  return items[items.length - 1] as T;
}

export function drawCards(
  cards: readonly Card[],
  rarityWeights: Readonly<Record<Rarity, number>>,
  count: number,
  random: Random,
): Card[] {
  const byRarity = new Map<Rarity, Card[]>();
  for (const card of cards) byRarity.set(card.rarity, [...(byRarity.get(card.rarity) ?? []), card]);
  const available = RARITIES.filter((r) => (byRarity.get(r)?.length ?? 0) > 0 && rarityWeights[r] > 0);

  return Array.from({ length: count }, () => {
    const rarity = pickWeighted(available, (r) => rarityWeights[r], random);
    return pickWeighted(byRarity.get(rarity) ?? [], (c) => c.dropWeight, random);
  });
}
