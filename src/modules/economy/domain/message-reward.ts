import { extractValidWords, type ValidWordRules } from "./valid-word.js";

export interface MessageRewardConfig {
  coinsPerValidWord: number;
  maxCoinsPerMessage: number;
  cooldownMs: number;
  wordRules: ValidWordRules;
}

export function computeMessageReward(
  text: string,
  lastRewardAt: Date | null,
  now: Date,
  cfg: MessageRewardConfig,
): number {
  if (lastRewardAt && now.getTime() - lastRewardAt.getTime() < cfg.cooldownMs) return 0;
  const words = extractValidWords(text, cfg.wordRules).length;
  return Math.min(words * cfg.coinsPerValidWord, cfg.maxCoinsPerMessage);
}
