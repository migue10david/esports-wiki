CREATE TABLE "team_tournament_result" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"team_division_id" uuid NOT NULL,
	"tournament_id" uuid NOT NULL,
	"placement" integer NOT NULL,
	"prize_won" numeric(14, 2),
	CONSTRAINT "team_tournament_result_team_division_tournament_unique" UNIQUE("team_division_id","tournament_id")
);
--> statement-breakpoint
ALTER TABLE "team_tournament_result" ADD CONSTRAINT "team_tournament_result_team_division_id_team_division_id_fk" FOREIGN KEY ("team_division_id") REFERENCES "public"."team_division"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_tournament_result" ADD CONSTRAINT "team_tournament_result_tournament_id_tournament_id_fk" FOREIGN KEY ("tournament_id") REFERENCES "public"."tournament"("id") ON DELETE no action ON UPDATE no action;