import { DomainError, MemberId, type Clock, type IdGenerator, type UnitOfWork } from "../../../shared/index.js";
import { progressOf } from "../domain/collection.js";
import {
  acceptSignature,
  assertAlbumCompleted,
  assertCanDecline,
  assertCanRemove,
  requestMemberSignature,
  signAsStaff,
  type Signature,
} from "../domain/signature.js";
import type { AlbumCtx } from "./ports.js";

export interface SignerInfo {
  albumId: string;
  memberId: string;
  signerId: string;
  signerName: string;
}

async function assertOwnerCompletedAlbum(ctx: AlbumCtx, albumId: string, memberId: string): Promise<void> {
  const album = await ctx.catalog.getAlbum(albumId);
  if (!album) throw new DomainError("ALBUM_NOT_FOUND");
  const [cards, collection] = await Promise.all([ctx.catalog.listCards(albumId), ctx.collections.get(MemberId(memberId))]);
  assertAlbumCompleted(progressOf(album, cards, collection));
}

export class SignAlbumAsStaff {
  constructor(
    private readonly uow: UnitOfWork<AlbumCtx>,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly hasRubric: (staffId: string) => boolean,
  ) {}

  async run(input: SignerInfo & { signerRole: string }): Promise<Signature> {
    if (!this.hasRubric(input.signerId)) throw new DomainError("RUBRIC_MISSING");
    return this.uow.run(async (ctx) => {
      await assertOwnerCompletedAlbum(ctx, input.albumId, input.memberId);
      const existing = await ctx.signatures.list(input.memberId, input.albumId);
      const signature = signAsStaff({ ...input, id: this.ids.next(), kind: "staff", now: this.clock.now() }, existing);
      if (!(await ctx.signatures.insert(signature))) throw new DomainError("ALREADY_SIGNED");
      return signature;
    });
  }
}

export class RequestMemberSignature {
  constructor(
    private readonly uow: UnitOfWork<AlbumCtx>,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  run(input: SignerInfo): Promise<Signature> {
    return this.uow.run(async (ctx) => {
      await assertOwnerCompletedAlbum(ctx, input.albumId, input.memberId);
      const existing = await ctx.signatures.list(input.memberId, input.albumId);
      const signature = requestMemberSignature(
        { ...input, id: this.ids.next(), signerRole: null, kind: "member", now: this.clock.now() },
        existing,
      );
      if (!(await ctx.signatures.insert(signature))) throw new DomainError("SIGNATURE_PENDING");
      return signature;
    });
  }
}

export class AnswerSignatureRequest {
  constructor(
    private readonly uow: UnitOfWork<AlbumCtx>,
    private readonly clock: Clock,
  ) {}

  accept(signatureId: string, ownerId: string): Promise<Signature> {
    return this.uow.run(async (ctx) => {
      const signature = await ctx.signatures.getForUpdate(signatureId);
      if (!signature) throw new DomainError("SIGNATURE_NOT_FOUND");
      const existing = await ctx.signatures.list(signature.memberId, signature.albumId);
      const accepted = acceptSignature(signature, ownerId, this.clock.now(), existing);
      await ctx.signatures.save(accepted);
      return accepted;
    });
  }

  decline(signatureId: string, ownerId: string): Promise<Signature> {
    return this.uow.run(async (ctx) => {
      const signature = await ctx.signatures.getForUpdate(signatureId);
      if (!signature) throw new DomainError("SIGNATURE_NOT_FOUND");
      assertCanDecline(signature, ownerId);
      await ctx.signatures.remove(signature.id);
      return signature;
    });
  }
}

export class RemoveSignature {
  constructor(private readonly uow: UnitOfWork<AlbumCtx>) {}

  run(input: { albumId: string; memberId: string; signerId: string; actorId: string; actorIsStaff: boolean }): Promise<Signature> {
    return this.uow.run(async (ctx) => {
      const signature = await ctx.signatures.findBySigner(input.albumId, input.memberId, input.signerId);
      if (!signature) throw new DomainError("SIGNATURE_NOT_FOUND");
      assertCanRemove(signature, input.actorId, input.actorIsStaff);
      await ctx.signatures.remove(signature.id);
      return signature;
    });
  }
}
