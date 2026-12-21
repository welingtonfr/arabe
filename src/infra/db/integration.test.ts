import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AcceptTrade, AnswerSignatureRequest, ProposeTrade, RemoveSignature, RequestMemberSignature, SignAlbumAsStaff } from "../../modules/album/index.js";
import { Purchase, type ShopItem } from "../../modules/shop/index.js";
import { InMemoryEventBus, MemberId, mathRandom, systemClock, uuidGenerator } from "../../shared/index.js";
import { connect, type DatabaseHandle } from "./client.js";
import { buildAlbumCtx, buildShopCtx, buildTradeCtx } from "./contexts.js";
import { memberCards, wallets, ledgerEntries, signatures, temporaryRoleGrants, trades } from "./schema.js";
import { DrizzleUnitOfWork } from "./unit-of-work.js";
import { inArray, eq } from "drizzle-orm";

const url = process.env.DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("postgres", () => {
  let handle: DatabaseHandle;
  const buyer = MemberId(`it-buyer-${Date.now()}`);
  const other = MemberId(`it-other-${Date.now()}`);
  const members = [buyer, other];

  const items: ShopItem[] = [
    { id: "booster", kind: "booster", name: "Booster", price: 10, boosterId: "booster-natal-26" },
    { id: "xp", kind: "xp-role", name: "XP", price: 1, roleId: "role-it", durationMs: 3_600_000 },
  ];
  const roles = { grant: async () => undefined, revoke: async () => undefined };

  beforeAll(() => {
    handle = connect(url as string);
  });

  afterAll(async () => {
    await handle.db.delete(trades).where(inArray(trades.proposerId, members));
    await handle.db.delete(signatures).where(inArray(signatures.memberId, members));
    await handle.db.delete(memberCards).where(inArray(memberCards.memberId, members));
    await handle.db.delete(temporaryRoleGrants).where(inArray(temporaryRoleGrants.memberId, members));
    await handle.db.delete(ledgerEntries).where(inArray(ledgerEntries.memberId, members));
    await handle.db.delete(wallets).where(inArray(wallets.memberId, members));
    await handle.close();
  });

  const purchase = () =>
    new Purchase(new DrizzleUnitOfWork(handle.db, buildShopCtx), systemClock, mathRandom, new InMemoryEventBus(), roles, items);

  const cardTotal = async (member: string) => {
    const rows = await handle.db.select().from(memberCards).where(eq(memberCards.memberId, member));
    return rows.reduce((sum, r) => sum + r.quantity, 0);
  };

  it("duas compras simultâneas com saldo para uma: só uma passa", async () => {
    await handle.db.insert(wallets).values({ memberId: buyer, coinAmount: 10 });
    const results = await Promise.allSettled([purchase().run(buyer, "booster"), purchase().run(buyer, "booster")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
    const [wallet] = await handle.db.select().from(wallets).where(eq(wallets.memberId, buyer));
    expect(wallet?.coinAmount).toBe(0);
    expect(await cardTotal(buyer)).toBe(3);
  });

  it("cargo temporário estende o prazo", async () => {
    await handle.db.update(wallets).set({ coinAmount: 5 }).where(eq(wallets.memberId, buyer));
    const first = await purchase().run(buyer, "xp");
    const second = await purchase().run(buyer, "xp");
    if (first.kind !== "xp-role" || second.kind !== "xp-role") throw new Error("esperado xp-role");
    expect(second.expiresAt.getTime() - first.expiresAt.getTime()).toBe(3_600_000);
  });

  it("troca atômica de cartas repetidas", async () => {
    await handle.db.delete(memberCards).where(inArray(memberCards.memberId, members));
    await handle.db.insert(memberCards).values([
      { memberId: buyer, cardId: "natal-26-01", quantity: 2 },
      { memberId: other, cardId: "natal-26-02", quantity: 2 },
    ]);
    await handle.db.insert(wallets).values({ memberId: other, coinAmount: 0 }).onConflictDoNothing();
    const uow = new DrizzleUnitOfWork(handle.db, buildTradeCtx);
    const trade = await new ProposeTrade(uow, systemClock, uuidGenerator, { fee: 0, expiresInMs: 60_000 }).run({
      proposerId: buyer,
      targetId: other,
      offeredCardId: "natal-26-01",
      requestedCardId: "natal-26-02",
    });
    await new AcceptTrade(uow, systemClock, new InMemoryEventBus()).run(trade.id, other);
    const qty = async (member: string, cardId: string) =>
      (await handle.db.select().from(memberCards).where(eq(memberCards.memberId, member))).find((r) => r.cardId === cardId)?.quantity ?? 0;
    expect(await qty(buyer, "natal-26-01")).toBe(1);
    expect(await qty(buyer, "natal-26-02")).toBe(1);
    expect(await qty(other, "natal-26-01")).toBe(1);
    expect(await qty(other, "natal-26-02")).toBe(1);
  });

  it("assinaturas: staff direta, membro com aprovação e remoção", async () => {
    const uow = new DrizzleUnitOfWork(handle.db, buildAlbumCtx);
    const album = "natal-26";
    await handle.db.delete(memberCards).where(eq(memberCards.memberId, buyer));
    const allCards = Array.from({ length: 16 }, (_, i) => ({ memberId: buyer, cardId: `natal-26-${String(i + 1).padStart(2, "0")}`, quantity: 1 }));
    await handle.db.insert(memberCards).values(allCards.slice(0, 15));
    await expect(
      new RequestMemberSignature(uow, systemClock, uuidGenerator).run({ albumId: album, memberId: buyer, signerId: "it-friend", signerName: "Amigo" }),
    ).rejects.toThrow("ALBUM_NOT_COMPLETE");
    await handle.db.insert(memberCards).values(allCards.slice(15));
    const staff = await new SignAlbumAsStaff(uow, systemClock, uuidGenerator, () => true).run({
      albumId: album, memberId: buyer, signerId: other, signerName: "Staff", signerRole: "Moderador",
    });
    expect(staff.status).toBe("accepted");
    const pending = await new RequestMemberSignature(uow, systemClock, uuidGenerator).run({
      albumId: album, memberId: buyer, signerId: "it-friend", signerName: "Amigo",
    });
    expect(pending.status).toBe("pending");
    await expect(
      new RequestMemberSignature(uow, systemClock, uuidGenerator).run({ albumId: album, memberId: buyer, signerId: "it-friend", signerName: "Amigo" }),
    ).rejects.toThrow("SIGNATURE_PENDING");
    await new AnswerSignatureRequest(uow, systemClock).accept(pending.id, buyer);
    const listed = await uow.run((ctx) => ctx.signatures.list(buyer, album));
    expect(listed.map((s) => [s.signerId, s.status])).toEqual([[other, "accepted"], ["it-friend", "accepted"]]);
    await new RemoveSignature(uow).run({ albumId: album, memberId: buyer, signerId: "it-friend", actorId: buyer, actorIsStaff: false });
    expect(await uow.run((ctx) => ctx.signatures.list(buyer, album))).toHaveLength(1);
  });
});
