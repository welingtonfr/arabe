import { DomainError } from "../../../shared/index.js";
import type { AlbumProgress } from "./collection.js";

export type SignatureKind = "staff" | "member";
export type SignatureStatus = "pending" | "accepted";

export interface Signature {
  id: string;
  albumId: string;
  memberId: string;
  signerId: string;
  signerName: string;
  signerRole: string | null;
  kind: SignatureKind;
  status: SignatureStatus;
  requestedAt: Date;
  signedAt: Date | null;
}

export const STAFF_SIGNATURE_CAPACITY = 9;
export const MEMBER_SIGNATURE_CAPACITY = 9;

export const capacityOf = (kind: SignatureKind): number =>
  kind === "staff" ? STAFF_SIGNATURE_CAPACITY : MEMBER_SIGNATURE_CAPACITY;

export const rubricPathOf = (signerId: string): string => `assinaturas/${signerId}.png`;

export const acceptedOf = (signatures: readonly Signature[], kind: SignatureKind): Signature[] =>
  signatures.filter((s) => s.kind === kind && s.status === "accepted");

export interface SignatureRequest {
  id: string;
  albumId: string;
  memberId: string;
  signerId: string;
  signerName: string;
  signerRole: string | null;
  kind: SignatureKind;
  now: Date;
}

function assertSignerAllowed(request: SignatureRequest, existing: readonly Signature[]): void {
  if (request.signerId === request.memberId) throw new DomainError("SIGN_OWN_ALBUM");
  const previous = existing.find((s) => s.signerId === request.signerId);
  if (previous?.status === "accepted") throw new DomainError("ALREADY_SIGNED");
  if (previous?.status === "pending") throw new DomainError("SIGNATURE_PENDING");
}

function assertHasRoom(kind: SignatureKind, existing: readonly Signature[]): void {
  if (acceptedOf(existing, kind).length >= capacityOf(kind)) throw new DomainError("SIGNATURE_AREA_FULL");
}

export function signAsStaff(request: SignatureRequest, existing: readonly Signature[]): Signature {
  assertSignerAllowed(request, existing);
  assertHasRoom("staff", existing);
  return { ...request, kind: "staff", status: "accepted", requestedAt: request.now, signedAt: request.now };
}

export function requestMemberSignature(request: SignatureRequest, existing: readonly Signature[]): Signature {
  assertSignerAllowed(request, existing);
  assertHasRoom("member", existing);
  return { ...request, kind: "member", signerRole: null, status: "pending", requestedAt: request.now, signedAt: null };
}

export function acceptSignature(
  signature: Signature,
  ownerId: string,
  now: Date,
  existing: readonly Signature[],
): Signature {
  if (signature.memberId !== ownerId) throw new DomainError("NOT_ALBUM_OWNER");
  if (signature.status !== "pending") throw new DomainError("SIGNATURE_NOT_PENDING");
  assertHasRoom(signature.kind, existing);
  return { ...signature, status: "accepted", signedAt: now };
}

export function assertCanDecline(signature: Signature, ownerId: string): void {
  if (signature.memberId !== ownerId) throw new DomainError("NOT_ALBUM_OWNER");
  if (signature.status !== "pending") throw new DomainError("SIGNATURE_NOT_PENDING");
}

export function assertCanRemove(signature: Signature, actorId: string, actorIsStaff: boolean): void {
  if (signature.memberId !== actorId && !actorIsStaff) throw new DomainError("NOT_ALBUM_OWNER");
}

export function assertAlbumCompleted(progress: AlbumProgress): void {
  if (!progress.complete) throw new DomainError("ALBUM_NOT_COMPLETE");
}
