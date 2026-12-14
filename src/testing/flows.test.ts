import { beforeEach, describe, expect, it, vi } from "vitest";
import { AcceptTrade, ProposeTrade, ExpireTrades, DeclineTrade } from "../modules/album/index.js";
import { Purchase, ExpireRoles, type RoleGranter, type ShopItem } from "../modules/shop/index.js";
import { EarnFromMessage } from "../modules/economy/index.js";
import { InMemoryEventBus, MemberId, type DomainEvent, type Clock, type IdGenerator } from "../shared/index.js";
import { InMemoryDb } from "./in-memory.js";
import { seed, cards } from "./fixtures.js";

const A = MemberId("alice");
const B = MemberId("bob");

let nowMs = Date.parse("2026-12-14T12:00:00Z");
const clock: Clock = { now: () => new Date(nowMs) };
let counter = 0;
const ids: IdGenerator = { next: () => `t${++counter}` };
const cycle = { next: (() => { let i = 0; return () => ((i++ * 0.37) % 1); })() };

const items: ShopItem[] = [
  { id: "booster", kind: "booster", name: "Booster", price: 10, boosterId: "booster-natal-26" },
  { id: "xp", kind: "xp-role", name: "XP", price: 5, roleId: "role-1", durationMs: 3_600_000 },
];

let db: InMemoryDb;
let bus: InMemoryEventBus;
let published: DomainEvent[];
let roles: RoleGranter & { grant: ReturnType<typeof vi.fn>; revoke: ReturnType<typeof vi.fn> };

beforeEach(() => {
  nowMs = Date.parse("2026-12-14T12:00:00Z");
  db = new InMemoryDb(seed);
  bus = new InMemoryEventBus();
  published = [];
  bus.subscribe("album.milestone-reached", (e) => void published.push(e));
  roles = { grant: vi.fn(async () => undefined), revoke: vi.fn(async () => undefined) };
});

const purchase = () => new Purchase(db, clock, cycle, bus, roles, items);

describe("economia", () => {
  it("credita por mensagem e respeita cooldown", async () => {
    const earn = new EarnFromMessage(db, clock, { coinsPerValidWord: 1, maxCoinsPerMessage: 5, cooldownMs: 15_000, wordRules: { minLengthExclusive: 3 } });
    expect(await earn.run({ memberId: A, text: "casa carro bola" })).toBe(3);
    expect(await earn.run({ memberId: A, text: "casa carro bola" })).toBe(0);
    nowMs += 16_000;
    expect(await earn.run({ memberId: A, text: "kkkkk oi" })).toBe(0);
    expect(await earn.run({ memberId: A, text: "tchau" })).toBe(1);
    expect(db.balance(A)).toBe(4);
  });
});

describe("loja", () => {
  it("compra booster: debita e entrega 3 cartas", async () => {
    db.giveCoins(A, 10);
    const result = await purchase().run(A, "booster");
    expect(result.kind === "booster" && result.cards).toHaveLength(3);
    expect(db.balance(A)).toBe(0);
    const total = cards.reduce((s, c) => s + db.quantity(A, c.id), 0);
    expect(total).toBe(3);
  });

  it("sem saldo não entrega nada", async () => {
    db.giveCoins(A, 9);
    await expect(purchase().run(A, "booster")).rejects.toThrow("INSUFFICIENT_FUNDS");
    expect(cards.reduce((s, c) => s + db.quantity(A, c.id), 0)).toBe(0);
    expect(db.balance(A)).toBe(9);
  });

  it("cargo de XP concede, estende e expira", async () => {
    db.giveCoins(A, 10);
    const first = await purchase().run(A, "xp");
    const second = await purchase().run(A, "xp");
    expect(roles.grant).toHaveBeenCalledWith(A, "role-1");
    expect(second.kind === "xp-role" && first.kind === "xp-role" && second.expiresAt.getTime() - first.expiresAt.getTime()).toBe(3_600_000);
    nowMs += 3 * 3_600_000;
    expect(await new ExpireRoles(db, clock, roles).run()).toBe(1);
    expect(roles.revoke).toHaveBeenCalledWith(A, "role-1");
  });

  it("cargo sem id configurado fica indisponível", async () => {
    const unavailable = new Purchase(db, clock, cycle, bus, roles, [{ ...(items[1] as ShopItem), roleId: null } as ShopItem]);
    await expect(unavailable.run(A, "xp")).rejects.toThrow("ITEM_UNAVAILABLE");
  });

  it("completar o álbum dispara marco uma única vez", async () => {
    for (const c of cards.slice(0, 15)) db.giveCards(A, c.id, 1);
    db.giveCards(A, "card-16", 0);
    db.giveCoins(A, 1000);
    for (let i = 0; i < 200 && !published.length; i++) await purchase().run(A, "booster");
    expect(published).toHaveLength(1);
    for (let i = 0; i < 20; i++) await purchase().run(A, "booster");
    expect(published).toHaveLength(1);
  });
});

describe("troca", () => {
  const trades = () => ({
    propose: new ProposeTrade(db, clock, ids, { fee: 3, expiresInMs: 60_000 }),
    accept: new AcceptTrade(db, clock, bus),
    decline: new DeclineTrade(db),
    expire: new ExpireTrades(db, clock),
  });
  const setup = () => {
    db.giveCards(A, "card-1", 2);
    db.giveCards(B, "card-2", 2);
    db.giveCoins(A, 5);
  };

  it("aceite troca as cartas e cobra taxa do proponente", async () => {
    setup();
    const t = trades();
    const trade = await t.propose.run({ proposerId: A, targetId: B, offeredCardId: "card-1", requestedCardId: "card-2" });
    expect(db.balance(A)).toBe(5);
    await t.accept.run(trade.id, B);
    expect(db.quantity(A, "card-1")).toBe(1);
    expect(db.quantity(A, "card-2")).toBe(1);
    expect(db.quantity(B, "card-1")).toBe(1);
    expect(db.quantity(B, "card-2")).toBe(1);
    expect(db.balance(A)).toBe(2);
  });

  it("falha atomicamente se proponente não pode pagar a taxa", async () => {
    setup();
    db.giveCoins(A, 1);
    const t = trades();
    const trade = await t.propose.run({ proposerId: A, targetId: B, offeredCardId: "card-1", requestedCardId: "card-2" });
    await expect(t.accept.run(trade.id, B)).rejects.toThrow("INSUFFICIENT_FUNDS");
    expect(db.quantity(A, "card-1")).toBe(2);
    expect(db.quantity(B, "card-2")).toBe(2);
    expect(db.state.trades.get(trade.id)?.status).toBe("pending");
  });

  it("só o alvo aceita; recusa e expiração funcionam", async () => {
    setup();
    const t = trades();
    const trade = await t.propose.run({ proposerId: A, targetId: B, offeredCardId: "card-1", requestedCardId: "card-2" });
    await expect(t.accept.run(trade.id, A)).rejects.toThrow("NOT_TRADE_TARGET");
    nowMs += 61_000;
    await expect(t.accept.run(trade.id, B)).rejects.toThrow("TRADE_EXPIRED");
    expect(await t.expire.run()).toHaveLength(1);
    expect(db.state.trades.get(trade.id)?.status).toBe("expired");
  });

  it("recusar marca declined", async () => {
    setup();
    const t = trades();
    const trade = await t.propose.run({ proposerId: A, targetId: B, offeredCardId: "card-1", requestedCardId: "card-2" });
    expect((await t.decline.run(trade.id, B)).status).toBe("declined");
  });
});
