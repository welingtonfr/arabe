import { DomainError } from "../../../shared/index.js";
import type { Album } from "./album.js";
import type { Card } from "./card.js";
import { quantityOf, type Collection } from "./collection.js";
import { signatureCellInSpread, slotRectInSpread, type SignatureCell, type SlotRect } from "./page-layout.js";
import {
  MEMBER_SIGNATURE_CAPACITY,
  STAFF_SIGNATURE_CAPACITY,
  acceptedOf,
  rubricPathOf,
  type Signature,
  type SignatureKind,
} from "./signature.js";

export interface PageRenderSlot {
  rect: SlotRect;
  cardImagePath: string | null;
}

export interface PageRenderSignature {
  kind: SignatureKind;
  cell: SignatureCell;
  rubricPath: string | null;
  name: string;
  role: string | null;
}

export interface PageRenderModel {
  albumName: string;
  pageNumber: number;
  backgroundPath: string;
  slots: PageRenderSlot[];
  signatures: PageRenderSignature[];
}

const orderedBySignedAt = (signatures: Signature[]): Signature[] =>
  [...signatures].sort((a, b) => (a.signedAt?.getTime() ?? 0) - (b.signedAt?.getTime() ?? 0));

function signatureModels(side: "left" | "right", signatures: readonly Signature[]): PageRenderSignature[] {
  const toModel = (kind: SignatureKind, limit: number) =>
    orderedBySignedAt(acceptedOf(signatures, kind))
      .slice(0, limit)
      .map((signature, index) => ({
        kind,
        cell: signatureCellInSpread(side, kind, index),
        rubricPath: kind === "staff" ? rubricPathOf(signature.signerId) : null,
        name: signature.signerName,
        role: signature.signerRole,
      }));
  return [...toModel("staff", STAFF_SIGNATURE_CAPACITY), ...toModel("member", MEMBER_SIGNATURE_CAPACITY)];
}

export function buildPageModel(
  album: Album,
  pageNumber: number,
  albumCards: readonly Card[],
  collection: Collection,
  signatures: readonly Signature[] = [],
): PageRenderModel {
  const page = album.pages.find((p) => p.number === pageNumber);
  if (!page) throw new DomainError("PAGE_NOT_FOUND");

  const slots =
    page.kind === "cards"
      ? albumCards
          .filter((c) => c.pageNumber === pageNumber)
          .map((card) => ({
            rect: slotRectInSpread(page.side, card.slotIndex),
            cardImagePath: quantityOf(collection, card.id) > 0 ? card.imagePath : null,
          }))
      : [];

  return {
    albumName: album.name,
    pageNumber,
    backgroundPath: page.backgroundPath,
    slots,
    signatures: page.kind === "signatures" ? signatureModels(page.side, signatures) : [],
  };
}
