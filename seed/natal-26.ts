import { connect } from "../src/infra/db/client.js";
import { albumPages, albums, boosters, cards } from "../src/infra/db/schema.js";
import { gameConfig } from "../src/config/game-config.js";

const ALBUM_ID = "natal-26";

const cardNames = [
  "Freuu", "Polar", "Hideen", "Blind", "Html", "Kiwiki", "Bolas", "Dores",
  "Ihtia", "Rii", "Ryan Gamer", "Mimin", "Arabe", "Fred", "Floquinhos", "Fehdubs",
];

const rarityOf = (number: number): "common" | "rare" | "epic" => {
  if (number === 16) return "epic";
  if (number >= 13) return "rare";
  return "common";
};

const pad = (n: number) => String(n).padStart(2, "0");

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error("DATABASE_URL não definida");
const { db, close } = connect(DATABASE_URL);

await db.transaction(async (tx) => {
  await tx
    .insert(albums)
    .values({
      id: ALBUM_ID,
      name: "Fehgurinhas Natal 26",
      milestones: [{ id: "complete", percent: 100, reward: { kind: "none" } }],
    })
    .onConflictDoNothing();

  await tx
    .insert(albumPages)
    .values([
      { albumId: ALBUM_ID, number: 1, kind: "cards", side: "right", backgroundPath: "natal-26/paginas/01.png" },
      { albumId: ALBUM_ID, number: 2, kind: "signatures", side: "left", backgroundPath: "natal-26/paginas/02.png" },
    ])
    .onConflictDoNothing();

  await tx
    .insert(cards)
    .values(
      cardNames.map((name, index) => ({
        id: `${ALBUM_ID}-${pad(index + 1)}`,
        albumId: ALBUM_ID,
        number: index + 1,
        name,
        rarity: rarityOf(index + 1),
        imagePath: `natal-26/cartas/${pad(index + 1)}.png`,
        pageNumber: 1,
        slotIndex: index,
        dropWeight: 1,
      })),
    )
    .onConflictDoNothing();

  await tx
    .insert(boosters)
    .values({
      id: "booster-natal-26",
      albumId: ALBUM_ID,
      name: "Booster Fehgurinhas Natal 26",
      cardsPerPack: gameConfig.booster.cardsPerPack,
      rarityWeights: { ...gameConfig.booster.rarityWeights },
    })
    .onConflictDoNothing();
});

await close();
console.log("seed natal-26 ok");
