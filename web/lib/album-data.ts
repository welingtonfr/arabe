import { getPool } from "./db";
import type { PageSide } from "./layout";

export interface Profile {
  memberId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface AlbumPage {
  number: number;
  kind: "cards" | "signatures";
  side: PageSide;
  backgroundPath: string;
}

export interface AlbumCard {
  id: string;
  number: number;
  name: string;
  rarity: "common" | "rare" | "epic";
  imagePath: string;
  pageNumber: number;
  slotIndex: number;
  quantity: number;
}

export interface AlbumSignature {
  signerId: string;
  signerName: string;
  signerRole: string | null;
  kind: "staff" | "member";
}

export interface MemberAlbum {
  profile: Profile;
  albumName: string;
  pages: AlbumPage[];
  cards: AlbumCard[];
  signatures: AlbumSignature[];
  owned: number;
  total: number;
  percent: number;
  duplicates: number;
}

export async function loadMemberAlbum(memberId: string): Promise<MemberAlbum | null> {
  if (!/^\d{5,25}$/.test(memberId)) return null;
  const pool = getPool();

  const profileResult = await pool.query(
    "select member_id, username, display_name, avatar_url from member_profiles where member_id = $1",
    [memberId],
  );
  const profileRow = profileResult.rows[0];
  if (!profileRow) return null;

  const albumResult = await pool.query("select id, name from albums order by id limit 1");
  const album = albumResult.rows[0];
  if (!album) return null;

  const [pagesResult, cardsResult, signaturesResult] = await Promise.all([
    pool.query("select number, kind, side, background_path from album_pages where album_id = $1 order by number", [album.id]),
    pool.query(
      `select c.id, c.number, c.name, c.rarity, c.image_path, c.page_number, c.slot_index,
              coalesce(mc.quantity, 0)::int as quantity
         from cards c
         left join member_cards mc on mc.card_id = c.id and mc.member_id = $1
        where c.album_id = $2
        order by c.number`,
      [memberId, album.id],
    ),
    pool.query(
      "select signer_id, signer_name, signer_role, kind from signatures where member_id = $1 and album_id = $2 and status = 'accepted' order by signed_at",
      [memberId, album.id],
    ),
  ]);

  const cards: AlbumCard[] = cardsResult.rows.map((row) => ({
    id: row.id,
    number: row.number,
    name: row.name,
    rarity: row.rarity,
    imagePath: row.image_path,
    pageNumber: row.page_number,
    slotIndex: row.slot_index,
    quantity: row.quantity,
  }));
  const owned = cards.filter((card) => card.quantity > 0).length;

  return {
    profile: {
      memberId: profileRow.member_id,
      username: profileRow.username,
      displayName: profileRow.display_name,
      avatarUrl: profileRow.avatar_url,
    },
    albumName: album.name,
    pages: pagesResult.rows.map((row) => ({
      number: row.number,
      kind: row.kind,
      side: row.side,
      backgroundPath: row.background_path,
    })),
    cards,
    signatures: signaturesResult.rows.map((row) => ({
      signerId: row.signer_id,
      signerName: row.signer_name,
      signerRole: row.signer_role,
      kind: row.kind,
    })),
    owned,
    total: cards.length,
    percent: cards.length === 0 ? 0 : Math.floor((owned / cards.length) * 100),
    duplicates: cards.reduce((sum, card) => sum + Math.max(0, card.quantity - 1), 0),
  };
}
