CREATE TABLE IF NOT EXISTS "album_signatures" (
	"album_id" text NOT NULL,
	"member_id" text NOT NULL,
	"staff_id" text NOT NULL,
	"staff_name" text NOT NULL,
	"staff_role" text NOT NULL,
	"signed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "album_signatures_album_id_member_id_staff_id_pk" PRIMARY KEY("album_id","member_id","staff_id")
);
--> statement-breakpoint
ALTER TABLE "album_pages" ADD COLUMN "kind" text DEFAULT 'cards' NOT NULL;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "album_signatures" ADD CONSTRAINT "album_signatures_album_id_albums_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."albums"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
