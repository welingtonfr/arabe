export const gameConfig = {
  currency: { name: "Floquinho", emoji: "<:009floquinho:1577078145385758802>" },
  economy: {
    coinsPerValidWord: 1,
    maxCoinsPerMessage: 5,
    cooldownMs: 15_000,
    wordRules: { minLengthExclusive: 3 },
  },
  shop: {
    boosterPrice: 50,
    xpRolePrice: 100,
    xpRoleDurationMs: 24 * 60 * 60 * 1000,
  },
  trade: { fee: 0, expiresInMs: 5 * 60 * 1000 },
  booster: { cardsPerPack: 3, rarityWeights: { common: 80, rare: 15, epic: 5 } },
} as const;
