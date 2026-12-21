CREATE TABLE IF NOT EXISTS "member_profiles" (
	"member_id" text PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"display_name" text NOT NULL,
	"avatar_url" text,
	"updated_at" timestamp with time zone NOT NULL
);
