CREATE TABLE "player_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"team_division_id" uuid NOT NULL,
	"player_id" uuid NOT NULL,
	"join_date" date NOT NULL,
	"leave_date" date,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
ALTER TABLE "player_history" ADD CONSTRAINT "player_history_team_division_id_team_division_id_fk" FOREIGN KEY ("team_division_id") REFERENCES "public"."team_division"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_history" ADD CONSTRAINT "player_history_player_id_player_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."player"("id") ON DELETE no action ON UPDATE no action;