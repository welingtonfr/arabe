import Image from "next/image";
import type { AlbumCard } from "@/lib/album-data";

const RARITY_LABEL = { common: "Comum", rare: "Rara", epic: "Épica" } as const;

const pad = (value: number) => String(value).padStart(2, "0");

export function CardCollection({ cards }: { cards: AlbumCard[] }) {
  return (
    <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-8">
      {cards.map((card) => {
        const owned = card.quantity > 0;
        return (
          <li key={card.id} className="flex flex-col gap-2">
            <div className="relative aspect-[13/15] overflow-hidden rounded-md">
              {owned ? (
                <Image
                  src={`/${card.imagePath}`}
                  alt={`Carta ${card.number}: ${card.name}`}
                  fill
                  sizes="(min-width: 1024px) 12vw, (min-width: 640px) 23vw, 31vw"
                  className="object-cover"
                />
              ) : (
                <div
                  className="flex h-full items-center justify-center bg-slot font-display text-2xl font-semibold text-snow"
                  role="img"
                  aria-label={`Carta ${card.number} ainda não obtida`}
                >
                  #{pad(card.number)}
                </div>
              )}
            </div>
            <p className={`text-sm leading-tight ${owned ? "" : "text-ink/60"}`}>
              <span className="font-semibold">{owned ? card.name : "Faltando"}</span>
              <span className="block text-ink/70">
                {RARITY_LABEL[card.rarity]}
                {card.quantity > 1 ? ` · ${card.quantity} cópias` : ""}
              </span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
