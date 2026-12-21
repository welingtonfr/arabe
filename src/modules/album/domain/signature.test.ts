import { describe, expect, it } from "vitest";
import { signatureCellInSpread } from "./page-layout.js";
import {
  MEMBER_SIGNATURE_CAPACITY,
  STAFF_SIGNATURE_CAPACITY,
  acceptSignature,
  assertCanDecline,
  assertCanRemove,
  requestMemberSignature,
  signAsStaff,
  type Signature,
  type SignatureRequest,
} from "./signature.js";

const now = new Date("2026-12-20T12:00:00Z");

const request = (signerId: string, overrides: Partial<SignatureRequest> = {}): SignatureRequest => ({
  id: `sig-${signerId}`,
  albumId: "a",
  memberId: "owner",
  signerId,
  signerName: `Nome ${signerId}`,
  signerRole: "Administrador",
  kind: "staff",
  now,
  ...overrides,
});

const existing = (signerId: string, overrides: Partial<Signature> = {}): Signature => ({
  ...request(signerId),
  status: "accepted",
  requestedAt: now,
  signedAt: now,
  ...overrides,
});

describe("assinatura da staff", () => {
  it("é aceita na hora e guarda o cargo", () => {
    expect(signAsStaff(request("s1"), [])).toMatchObject({ kind: "staff", status: "accepted", signerRole: "Administrador", signedAt: now });
  });

  it("recusa o próprio álbum, repetida e área cheia", () => {
    expect(() => signAsStaff(request("owner"), [])).toThrow("SIGN_OWN_ALBUM");
    expect(() => signAsStaff(request("s1"), [existing("s1")])).toThrow("ALREADY_SIGNED");
    const full = Array.from({ length: STAFF_SIGNATURE_CAPACITY }, (_, i) => existing(`x${i}`));
    expect(() => signAsStaff(request("s1"), full)).toThrow("SIGNATURE_AREA_FULL");
  });
});

describe("assinatura de membro", () => {
  const asMember = request("m1", { kind: "member", signerRole: null });

  it("nasce pendente e sem cargo", () => {
    expect(requestMemberSignature(asMember, [])).toMatchObject({ kind: "member", status: "pending", signerRole: null, signedAt: null });
  });

  it("não aceita pedido repetido nem de quem já assinou", () => {
    expect(() => requestMemberSignature(asMember, [existing("m1", { kind: "member", status: "pending", signedAt: null })])).toThrow("SIGNATURE_PENDING");
    expect(() => requestMemberSignature(asMember, [existing("m1", { kind: "member" })])).toThrow("ALREADY_SIGNED");
  });

  it("áreas têm capacidades separadas", () => {
    const staffFull = Array.from({ length: STAFF_SIGNATURE_CAPACITY }, (_, i) => existing(`s${i}`));
    expect(requestMemberSignature(asMember, staffFull).status).toBe("pending");
    const membersFull = Array.from({ length: MEMBER_SIGNATURE_CAPACITY }, (_, i) => existing(`m${i}x`, { kind: "member" }));
    expect(() => requestMemberSignature(asMember, membersFull)).toThrow("SIGNATURE_AREA_FULL");
  });

  it("só o dono aceita ou recusa, e só pedido pendente", () => {
    const pending = requestMemberSignature(asMember, []);
    expect(() => acceptSignature(pending, "intruso", now, [])).toThrow("NOT_ALBUM_OWNER");
    expect(() => assertCanDecline(pending, "intruso")).toThrow("NOT_ALBUM_OWNER");
    const accepted = acceptSignature(pending, "owner", now, []);
    expect(accepted).toMatchObject({ status: "accepted", signedAt: now });
    expect(() => acceptSignature(accepted, "owner", now, [])).toThrow("SIGNATURE_NOT_PENDING");
    expect(() => assertCanDecline(accepted, "owner")).toThrow("SIGNATURE_NOT_PENDING");
  });
});

describe("remoção", () => {
  it("dono ou staff podem remover; os demais não", () => {
    const signature = existing("s1");
    expect(() => assertCanRemove(signature, "owner", false)).not.toThrow();
    expect(() => assertCanRemove(signature, "outro", true)).not.toThrow();
    expect(() => assertCanRemove(signature, "outro", false)).toThrow("NOT_ALBUM_OWNER");
  });
});

describe("signatureCellInSpread", () => {
  it("monta as grades de staff e de membros por ordem", () => {
    expect(signatureCellInSpread("left", "staff", 0).rubric).toMatchObject({ x: 100, y: 230 });
    expect(signatureCellInSpread("left", "staff", 4).rubric).toMatchObject({ x: 440, y: 420 });
    expect(signatureCellInSpread("left", "member", 0).rubric).toMatchObject({ x: 100, y: 910 });
    expect(signatureCellInSpread("left", "member", 8).rubric).toMatchObject({ x: 780, y: 1190 });
    expect(signatureCellInSpread("right", "staff", 0).rubric.x).toBe(1300);
  });
});
