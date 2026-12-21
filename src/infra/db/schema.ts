import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const wallets = pgTable(
  "wallets",
  {
    memberId: text("member_id").primaryKey(),
    coinAmount: bigint("coin_amount", { mode: "number" }).notNull().default(0),
    lastMessageRewardAt: timestamp("last_message_reward_at", { withTimezone: true }),
  },
  (t) => [check("wallets_coin_amount_non_negative", sql`${t.coinAmount} >= 0`)],
);

export const ledgerEntries = pgTable(
  "ledger_entries",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    memberId: text("member_id").notNull(),
    delta: bigint("delta", { mode: "number" }).notNull(),
    reason: text("reason").notNull(),
    ref: text("ref"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("ledger_member_idx").on(t.memberId, t.createdAt)],
);

export const albums = pgTable("albums", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  milestones: jsonb("milestones").notNull().$type<{ id: string; percent: number; reward: unknown }[]>(),
});

export const albumPages = pgTable(
  "album_pages",
  {
    albumId: text("album_id").notNull().references(() => albums.id),
    number: integer("number").notNull(),
    kind: text("kind").notNull().$type<"cards" | "signatures">().default("cards"),
    side: text("side").notNull().$type<"left" | "right">(),
    backgroundPath: text("background_path").notNull(),
  },
  (t) => [primaryKey({ columns: [t.albumId, t.number] })],
);

export const cards = pgTable(
  "cards",
  {
    id: text("id").primaryKey(),
    albumId: text("album_id").notNull().references(() => albums.id),
    number: integer("number").notNull(),
    name: text("name").notNull(),
    rarity: text("rarity").notNull().$type<"common" | "rare" | "epic">(),
    imagePath: text("image_path").notNull(),
    pageNumber: integer("page_number").notNull(),
    slotIndex: integer("slot_index").notNull(),
    dropWeight: integer("drop_weight").notNull().default(1),
  },
  (t) => [
    uniqueIndex("cards_album_number_idx").on(t.albumId, t.number),
    uniqueIndex("cards_album_slot_idx").on(t.albumId, t.pageNumber, t.slotIndex),
  ],
);

export const boosters = pgTable("boosters", {
  id: text("id").primaryKey(),
  albumId: text("album_id").notNull().references(() => albums.id),
  name: text("name").notNull(),
  cardsPerPack: integer("cards_per_pack").notNull(),
  rarityWeights: jsonb("rarity_weights").notNull().$type<{ common: number; rare: number; epic: number }>(),
});

export const memberCards = pgTable(
  "member_cards",
  {
    memberId: text("member_id").notNull(),
    cardId: text("card_id").notNull().references(() => cards.id),
    quantity: integer("quantity").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.memberId, t.cardId] }),
    check("member_cards_quantity_non_negative", sql`${t.quantity} >= 0`),
  ],
);

export const trades = pgTable(
  "trades",
  {
    id: text("id").primaryKey(),
    proposerId: text("proposer_id").notNull(),
    targetId: text("target_id").notNull(),
    offeredCardId: text("offered_card_id").notNull().references(() => cards.id),
    requestedCardId: text("requested_card_id").notNull().references(() => cards.id),
    fee: bigint("fee", { mode: "number" }).notNull(),
    status: text("status").notNull().$type<"pending" | "accepted" | "declined" | "expired" | "cancelled">(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("trades_status_expires_idx").on(t.status, t.expiresAt)],
);

export const albumMilestones = pgTable(
  "album_milestones",
  {
    memberId: text("member_id").notNull(),
    albumId: text("album_id").notNull().references(() => albums.id),
    milestoneId: text("milestone_id").notNull(),
    reachedAt: timestamp("reached_at", { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.memberId, t.albumId, t.milestoneId] })],
);

export const temporaryRoleGrants = pgTable(
  "temporary_role_grants",
  {
    memberId: text("member_id").notNull(),
    roleId: text("role_id").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.memberId, t.roleId] }), index("role_grants_expires_idx").on(t.expiresAt)],
);

export const memberProfiles = pgTable("member_profiles", {
  memberId: text("member_id").primaryKey(),
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});

export const signatures = pgTable(
  "signatures",
  {
    id: text("id").primaryKey(),
    albumId: text("album_id").notNull().references(() => albums.id),
    memberId: text("member_id").notNull(),
    signerId: text("signer_id").notNull(),
    signerName: text("signer_name").notNull(),
    signerRole: text("signer_role"),
    kind: text("kind").notNull().$type<"staff" | "member">(),
    status: text("status").notNull().$type<"pending" | "accepted">(),
    requestedAt: timestamp("requested_at", { withTimezone: true }).notNull(),
    signedAt: timestamp("signed_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("signatures_album_member_signer_idx").on(t.albumId, t.memberId, t.signerId)],
);
