CREATE TABLE "tournament" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"game_id" uuid NOT NULL,
	"series_id" uuid,
	"tier" text,
	"start_date" date,
	"end_date" date,
	"prize_pool" numeric(14, 2),
	"currency" text,
	"location" text,
	"format" text,
	"status" text,
	"extra_data" jsonb DEFAULT '{}'::jsonb,
	CONSTRAINT "tournament_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "tournament" ADD CONSTRAINT "tournament_game_id_game_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."game"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tournament" ADD CONSTRAINT "tournament_series_id_tournament_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."tournament_series"("id") ON DELETE no action ON UPDATE no action;