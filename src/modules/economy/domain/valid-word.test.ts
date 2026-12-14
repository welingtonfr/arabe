import { describe, expect, it } from "vitest";
import { collapseRepeats, extractValidWords } from "./valid-word.js";
import { computeMessageReward } from "./message-reward.js";

const cfg = { coinsPerValidWord: 1, maxCoinsPerMessage: 5, cooldownMs: 30_000, wordRules: { minLengthExclusive: 3 } };

describe("valid words", () => {
  it("colapsa repetições", () => {
    expect(collapseRepeats("oiiii")).toBe("oi");
    expect(collapseRepeats("kkkkk")).toBe("k");
  });
  it("rejeita curtas e repetidas, aceita > 3", () => {
    expect(extractValidWords("kkkkkk oiiiii aaaa")).toEqual([]);
    expect(extractValidWords("casa")).toEqual(["casa"]);
    expect(extractValidWords("tchau")).toEqual(["tchau"]);
  });
  it("ignora menções, urls e emojis e dedup", () => {
    expect(extractValidWords("<@123> https://x.com <:a:1> casa casa")).toEqual(["casa"]);
  });
});

describe("message reward", () => {
  const now = new Date("2026-12-14T12:00:00Z");
  it("proporcional com teto", () => {
    expect(computeMessageReward("casa carro bola", null, now, cfg)).toBe(3);
    expect(computeMessageReward("um dois tres quatro cinco seis sete oito nove", null, now, cfg)).toBeLessThanOrEqual(5);
  });
  it("respeita cooldown", () => {
    expect(computeMessageReward("casa", new Date(now.getTime() - 1000), now, cfg)).toBe(0);
    expect(computeMessageReward("casa", new Date(now.getTime() - 31_000), now, cfg)).toBe(1);
  });
});
