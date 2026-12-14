CREATE TABLE IF NOT EXISTS "album_milestones" (
	"member_id" text NOT NULL,
	"album_id" text NOT NULL,
	"milestone_id" text NOT NULL,
	"reached_at" timestamp with time zone NOT NULL,
	CONSTRAINT "album_milestones_member_id_album_id_milestone_id_pk" PRIMARY KEY("member_id","album_id","milestone_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "album_pages" (
	"album_id" text NOT NULL,
	"number" integer NOT NULL,
	"side" text NOT NULL,
	"background_path" text NOT NULL,
	CONSTRAINT "album_pages_album_id_number_pk" PRIMARY KEY("album_id","number")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "albums" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"milestones" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "boosters" (
	"id" text PRIMARY KEY NOT NULL,
	"album_id" text NOT NULL,
	"name" text NOT NULL,
	"cards_per_pack" integer NOT NULL,
	"rarity_weights" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "cards" (
	"id" text PRIMARY KEY NOT NULL,
	"album_id" text NOT NULL,
	"number" integer NOT NULL,
	"name" text NOT NULL,
	"rarity" text NOT NULL,
	"image_path" text NOT NULL,
	"page_number" integer NOT NULL,
	"slot_index" integer NOT NULL,
	"drop_weight" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ledger_entries" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "ledger_entries_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"member_id" text NOT NULL,
	"delta" bigint NOT NULL,
	"reason" text NOT NULL,
	"ref" text,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "member_cards" (
	"member_id" text NOT NULL,
	"card_id" text NOT NULL,
	"quantity" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "member_cards_member_id_card_id_pk" PRIMARY KEY("member_id","card_id"),
	CONSTRAINT "member_cards_quantity_non_negative" CHECK ("member_cards"."quantity" >= 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "temporary_role_grants" (
	"member_id" text NOT NULL,
	"role_id" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "temporary_role_grants_member_id_role_id_pk" PRIMARY KEY("member_id","role_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "trades" (
	"id" text PRIMARY KEY NOT NULL,
	"proposer_id" text NOT NULL,
	"target_id" text NOT NULL,
	"offered_card_id" text NOT NULL,
	"requested_card_id" text NOT NULL,
	"fee" bigint NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "wallets" (
	"member_id" text PRIMARY KEY NOT NULL,
	"coin_amount" bigint DEFAULT 0 NOT NULL,
	"last_message_reward_at" timestamp with time zone,
	CONSTRAINT "wallets_coin_amount_non_negative" CHECK ("wallets"."coin_amount" >= 0)
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "album_milestones" ADD CONSTRAINT "album_milestones_album_id_albums_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."albums"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "album_pages" ADD CONSTRAINT "album_pages_album_id_albums_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."albums"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "boosters" ADD CONSTRAINT "boosters_album_id_albums_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."albums"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "cards" ADD CONSTRAINT "cards_album_id_albums_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."albums"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "member_cards" ADD CONSTRAINT "member_cards_card_id_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."cards"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "trades" ADD CONSTRAINT "trades_offered_card_id_cards_id_fk" FOREIGN KEY ("offered_card_id") REFERENCES "public"."cards"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "trades" ADD CONSTRAINT "trades_requested_card_id_cards_id_fk" FOREIGN KEY ("requested_card_id") REFERENCES "public"."cards"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "cards_album_number_idx" ON "cards" USING btree ("album_id","number");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "cards_album_slot_idx" ON "cards" USING btree ("album_id","page_number","slot_index");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ledger_member_idx" ON "ledger_entries" USING btree ("member_id","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "role_grants_expires_idx" ON "temporary_role_grants" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "trades_status_expires_idx" ON "trades" USING btree ("status","expires_at");