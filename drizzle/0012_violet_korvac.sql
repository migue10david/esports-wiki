CREATE TYPE "public"."player_history_status" AS ENUM('ACTIVE', 'LOAN', 'INACTIVE');--> statement-breakpoint
ALTER TABLE "player_history" ADD COLUMN "status" "player_history_status" DEFAULT 'ACTIVE' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "player_history_current_player_status_unique" ON "player_history" USING btree ("player_id","status") WHERE "player_history"."is_active" = true;