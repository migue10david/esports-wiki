ALTER TABLE "organization" DROP CONSTRAINT "organization_region_id_region_id_fk";
--> statement-breakpoint
ALTER TABLE "player" DROP CONSTRAINT "player_region_id_region_id_fk";
--> statement-breakpoint
ALTER TABLE "organization" ADD CONSTRAINT "organization_region_id_region_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."region"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player" ADD CONSTRAINT "player_region_id_region_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."region"("id") ON DELETE set null ON UPDATE no action;