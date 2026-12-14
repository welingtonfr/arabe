import { describe, expect, it } from "vitest";
import { assertAcceptable, proposeTrade, withStatus } from "./trade.js";

const now = new Date("2026-12-14T12:00:00Z");
const base = { id: "t1", proposerId: "a", targetId: "b", offeredCardId: "c1", requestedCardId: "c2", fee: 0, now, expiresInMs: 60_000 };

describe("trade", () => {
  it("só aceita propor com repetidas dos dois lados", () => {
    expect(() => proposeTrade(base, new Map([["c1", 1]]), new Map([["c2", 2]]))).toThrow("PROPOSER_LACKS_DUPLICATE");
    expect(() => proposeTrade(base, new Map([["c1", 2]]), new Map([["c2", 1]]))).toThrow("TARGET_LACKS_DUPLICATE");
    expect(proposeTrade(base, new Map([["c1", 2]]), new Map([["c2", 2]])).status).toBe("pending");
  });

  it("não troca consigo nem a mesma carta", () => {
    const c = new Map([["c1", 2], ["c2", 2]]);
    expect(() => proposeTrade({ ...base, targetId: "a" }, c, c)).toThrow("TRADE_WITH_SELF");
    expect(() => proposeTrade({ ...base, requestedCardId: "c1" }, c, c)).toThrow("TRADE_SAME_CARD");
  });

  it("aceite revalida alvo, expiração e quantidades", () => {
    const col = new Map([["c1", 2], ["c2", 2]]);
    const trade = proposeTrade(base, col, col);
    expect(() => assertAcceptable(trade, "x", now, col, col)).toThrow("NOT_TRADE_TARGET");
    expect(() => assertAcceptable(trade, "b", new Date(now.getTime() + 61_000), col, col)).toThrow("TRADE_EXPIRED");
    expect(() => assertAcceptable(trade, "b", now, new Map([["c1", 1]]), col)).toThrow("PROPOSER_LACKS_DUPLICATE");
    expect(() => assertAcceptable(trade, "b", now, col, col)).not.toThrow();
  });

  it("não muda status de trade já finalizada", () => {
    const col = new Map([["c1", 2], ["c2", 2]]);
    const done = withStatus(proposeTrade(base, col, col), "accepted");
    expect(() => withStatus(done, "declined")).toThrow("TRADE_NOT_PENDING");
  });
});
