CREATE TABLE "player" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nickname" text NOT NULL,
	"realname" text,
	"game_id" uuid NOT NULL,
	"region_id" uuid,
	"birthday" date,
	"is_active" boolean DEFAULT true NOT NULL,
	"role" text,
	"extra_data" jsonb DEFAULT '{}'::jsonb,
	CONSTRAINT "player_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "player" ADD CONSTRAINT "player_game_id_game_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."game"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player" ADD CONSTRAINT "player_region_id_region_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."region"("id") ON DELETE no action ON UPDATE no action;