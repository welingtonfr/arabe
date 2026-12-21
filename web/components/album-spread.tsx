import Image from "next/image";
import type { AlbumCard, AlbumPage, AlbumSignature } from "@/lib/album-data";
import { signatureBox, slotBox } from "@/lib/layout";

interface AlbumSpreadProps {
  page: AlbumPage;
  cards: AlbumCard[];
  signatures: AlbumSignature[];
}

const NAME_SIZE = "1.25cqw";
const ROLE_SIZE = "0.92cqw";

function CardLayers({ page, cards }: { page: AlbumPage; cards: AlbumCard[] }) {
  return cards
    .filter((card) => card.pageNumber === page.number && card.quantity > 0)
    .map((card) => (
      <Image
        key={card.id}
        src={`/${card.imagePath}`}
        alt={`Carta ${card.number}: ${card.name}`}
        width={260}
        height={300}
        sizes="(min-width: 1024px) 140px, 40vw"
        className="absolute"
        style={slotBox(page.side, card.slotIndex)}
      />
    ));
}

const HAND_SIZE = "2.7cqw";

function SignatureLayers({ page, signatures }: { page: AlbumPage; signatures: AlbumSignature[] }) {
  const indexByKind = { staff: 0, member: 0 };
  return signatures.map((signature) => {
    const box = signatureBox(page.side, signature.kind, indexByKind[signature.kind]++);
    if (!box) return null;

    if (signature.kind === "member") {
      return (
        <p
          key={signature.signerId}
          className="absolute flex items-end justify-center overflow-hidden text-center font-hand leading-none text-ink"
          style={{ ...box.rubric, fontSize: HAND_SIZE }}
        >
          {signature.signerName}
        </p>
      );
    }

    return (
      <div key={signature.signerId}>
        <Image
          src={`/assinaturas/${signature.signerId}.png`}
          alt={`Rubrica de ${signature.signerName}`}
          width={320}
          height={112}
          sizes="(min-width: 1024px) 140px, 40vw"
          className="absolute object-contain"
          style={box.rubric}
        />
        <p className="absolute text-center leading-tight text-ink" style={box.label}>
          <span className="block font-display font-medium" style={{ fontSize: NAME_SIZE }}>
            {signature.signerName}
          </span>
          <span className="block text-ink/75" style={{ fontSize: ROLE_SIZE }}>
            {signature.signerRole}
          </span>
        </p>
      </div>
    );
  });
}

export function AlbumSpread({ page, cards, signatures }: AlbumSpreadProps) {
  const innerPosition = page.side === "right" ? "-left-full md:left-0" : "left-0";

  return (
    <div className="relative aspect-[12/14] w-full overflow-hidden rounded-xl bg-snow shadow-sm ring-1 ring-ink/15 md:aspect-[24/14]">
      <div className={`absolute top-0 h-full w-[200%] [container-type:inline-size] md:w-full ${innerPosition}`}>
        <Image
          src={`/${page.backgroundPath}`}
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 1100px, 200vw"
          className="object-cover"
        />
        {page.kind === "cards" ? (
          <CardLayers page={page} cards={cards} />
        ) : (
          <SignatureLayers page={page} signatures={signatures} />
        )}
      </div>
    </div>
  );
}
